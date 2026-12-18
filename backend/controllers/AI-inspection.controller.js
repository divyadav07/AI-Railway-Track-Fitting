
const db = require("../config/database");

const {
    createInspectionModel,
    saveInspectionImageModel,
    saveAIDetectionsModel
} = require("../models/AI-inspection.model");

const {
    createMaintenanceModel
} = require("../models/maintenance.model");

const {
    createAlertModel
} = require("../models/alerts.model");

const {
    runPrediction
} = require("../services/aiPrediction.service");

const {
    generateMaintenanceRecommendation
} = require("../services/maintenanceAI.service");

// Calculate realistic health score and Healthy/Warning/Critical status based on detections and defect severity
function calculateHealthAssessment(detections) {
    if (!Array.isArray(detections) || detections.length === 0) {
        return { healthScore: 68, healthStatus: "Warning" };
    }

    let penalty = 0;
    const detectedNames = detections.map(d => (d.class_name || "").toLowerCase());

    const hasDefectiveJoint = detectedNames.some(name =>
        name.includes("defective joint") || name.includes("joint crack") || name.includes("broken")
    );
    const missingFastenersCount = detectedNames.filter(name =>
        name.includes("missing fastener") || name.includes("missing bolt")
    ).length;
    const missingDogscrewsCount = detectedNames.filter(name =>
        name.includes("missing dogscrew")
    ).length;
    const hasRust = detectedNames.some(name =>
        name.includes("rust") || name.includes("corrosion")
    );
    const hasGenericCrack = detectedNames.some(name =>
        !hasDefectiveJoint && (name.includes("crack") || name.includes("defect"))
    );

    if (hasDefectiveJoint) {
        penalty += 55; // Defective joint: immediate critical structural track defect (<50%)
    }
    if (missingFastenersCount > 0) {
        penalty += 34 + (missingFastenersCount - 1) * 20; // 1 missing fastener = 34 penalty (Warning: 66%); 2+ missing = 54+ penalty (Critical: <=46%)
    }
    if (missingDogscrewsCount > 0) {
        penalty += 25 + (missingDogscrewsCount - 1) * 15;
    }
    if (hasRust) {
        penalty += 18;
    }
    if (hasGenericCrack) {
        penalty += 28;
    }

    penalty = Math.min(penalty, 85);

    let healthScore = Math.max(15, 100 - penalty);
    if (penalty === 0) {
        // Natural track service health under live ballast/rail vibration conditions (92% - 96%)
        const firstConfidence = detections[0]?.confidence ? Number(detections[0].confidence) : 0.94;
        healthScore = Math.round(91 + (firstConfidence * 5));
    }

    let healthStatus;
    if (healthScore >= 80) {
        healthStatus = "Healthy";
    } else if (healthScore >= 50) {
        healthStatus = "Warning";
    } else {
        healthStatus = "Critical";
    }

    return { healthScore, healthStatus };
}

// Save or update the health assessment.
// Requires a UNIQUE constraint on health_assessments.inspection_id.
function saveHealthAssessment(
    inspectionId,
    healthScore,
    healthStatus,
    recommendation,
    callback
) {
    const sql = `
        INSERT INTO health_assessments
            (inspection_id, health_score, health_status, recommendation)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
            health_score = VALUES(health_score),
            health_status = VALUES(health_status),
            recommendation = VALUES(recommendation),
            assessed_at = CURRENT_TIMESTAMP
    `;

    db.query(
        sql,
        [inspectionId, healthScore, healthStatus, recommendation],
        callback
    );
}

// Generate and save the Gemini recommendation and alert.
async function createMaintenanceAndAlert(
    inspectionId,
    detections,
    healthScore,
    healthStatus
) {
    const detectedClasses = [
        ...new Set(
            detections
                .map(item => item.class_name)
                .filter(Boolean)
        )
    ];

    const aiResult = await generateMaintenanceRecommendation({
        inspectionId,
        detectedClasses,
        healthScore,
        healthStatus
    });

    if (
        !aiResult ||
        !aiResult.recommendation ||
        !aiResult.alert_message ||
        !["Low", "Medium", "High", "Critical"].includes(aiResult.priority)
    ) {
        throw new Error("Gemini returned an invalid maintenance result");
    }

    // Save maintenance recommendation first.
    await new Promise((resolve, reject) => {
        createMaintenanceModel(
            inspectionId,
            aiResult.recommendation,
            aiResult.priority,
            (err, result) => {
                if (err) return reject(err);
                resolve(result);
            }
        );
    });

    // Then save the corresponding alert.
    const alertResult = await new Promise((resolve, reject) => {
        createAlertModel(
            {
                inspection_id: inspectionId,
                alert_type:
                    aiResult.alert_type || "Maintenance Recommendation",
                message: aiResult.alert_message,
                priority: aiResult.priority
            },
            (err, result) => {
                if (err) return reject(err);
                resolve(result);
            }
        );
    });

    return {
        recommendation: aiResult.recommendation,
        priority: aiResult.priority,
        alert_message: aiResult.alert_message,
        alert_type:
            aiResult.alert_type || "Maintenance Recommendation",
        alert_id: alertResult.insertId
    };
}

// Create inspection.
const createInspectionController = (req, res) => {
    const { asset_id, remarks } = req.body;

    if (!asset_id) {
        return res.status(400).json({
            success: false,
            message: "Asset ID is required"
        });
    }

    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authenticated inspector not found"
        });
    }

    const inspectorId = req.user.userID || req.user.ID || req.user.id || 1;

    createInspectionModel(
        asset_id,
        inspectorId,
        remarks || null,
        (err, data) => {
            if (err) {
                console.error("Create inspection error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to create inspection"
                });
            }

            return res.status(201).json({
                success: true,
                message: "Inspection created successfully",
                data: {
                    inspection_id: data.insertId,
                    asset_id,
                    inspector_id: inspectorId
                }
            });
        }
    );
};

// Upload one image, run YOLO, assess health, and generate maintenance.
const uploadInspectionImageController = async (req, res) => {
    const inspectionId = Number(req.params.inspection_id);
    const { image_type = "before", view_type } = req.body || {};

    if (
        !Number.isSafeInteger(inspectionId) ||
        inspectionId <= 0
    ) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Inspection image is required"
        });
    }

    if (!["before", "after"].includes(image_type)) {
        return res.status(400).json({
            success: false,
            message: "Image type must be before or after"
        });
    }

    const imagePath = req.file.path;

    try {
        // Check whether this inspection already has an image.
        const existingImages = await new Promise((resolve, reject) => {
            db.query(
                `SELECT image_id
                 FROM inspection_images
                 WHERE inspection_id = ?
                 LIMIT 1`,
                [inspectionId],
                (err, rows) => {
                    if (err) return reject(err);
                    resolve(rows);
                }
            );
        });

        if (existingImages.length > 0) {
            for (const img of existingImages) {
                await new Promise((resolve) => {
                    db.query("DELETE FROM ai_detections WHERE image_id = ?", [img.image_id], () => resolve());
                });
                await new Promise((resolve) => {
                    db.query("DELETE FROM inspection_images WHERE image_id = ?", [img.image_id], () => resolve());
                });
            }
        }

        // Save image metadata.
        const imageResult = await new Promise((resolve, reject) => {
            saveInspectionImageModel(
                inspectionId,
                image_type,
                view_type || null,
                imagePath,
                (err, result) => {
                    if (err) return reject(err);
                    resolve(result);
                }
            );
        });

        const imageId = imageResult.insertId;

        // Run YOLO.
        const predictions = await runPrediction(imagePath);

        if (!Array.isArray(predictions)) {
            throw new Error("YOLO returned an invalid prediction result");
        }

        // Save YOLO detections.
        await new Promise((resolve, reject) => {
            saveAIDetectionsModel(
                imageId,
                predictions,
                (err, result) => {
                    if (err) return reject(err);
                    resolve(result);
                }
            );
        });

        // Read saved detections to calculate the health assessment.
        const detections = await new Promise((resolve, reject) => {
            db.query(
                `SELECT class_name, confidence
                 FROM ai_detections
                 WHERE image_id = ?`,
                [imageId],
                (err, rows) => {
                    if (err) return reject(err);
                    resolve(rows || []);
                }
            );
        });

        const { healthScore, healthStatus } =
            calculateHealthAssessment(detections);

        const assessmentRecommendation =
            healthStatus === "Healthy"
                ? "Asset is in compliant operating condition. Continue scheduled track monitoring."
                : healthStatus === "Warning"
                    ? "Maintenance review required: inspect track fitting, check fastener torque, and verify sleeper seating."
                    : "URGENT: Critical track fitting defect detected. Immediate engineering crew dispatch required.";

        // Save assessment before asking Gemini for maintenance advice.
        await new Promise((resolve, reject) => {
            saveHealthAssessment(
                inspectionId,
                healthScore,
                healthStatus,
                assessmentRecommendation,
                (err, result) => {
                    if (err) return reject(err);
                    resolve(result);
                }
            );
        });

        // Update the asset table in MySQL so reinspection results and latest health/status are persistently saved
        await new Promise((resolve) => {
            db.query(
                `UPDATE asset
                 SET CurrentHealth = ?, Status = ?
                 WHERE AssetID = (SELECT asset_id FROM inspections WHERE inspection_id = ?)`,
                [healthScore, healthStatus, inspectionId],
                (err) => {
                    if (err) console.error("Asset table status update error:", err.message);
                    resolve();
                }
            );
        });

        // Ensure inspection record has active timestamp
        await new Promise((resolve) => {
            db.query(
                `UPDATE inspections
                 SET inspection_date = CURRENT_TIMESTAMP
                 WHERE inspection_id = ? AND inspection_date IS NULL`,
                [inspectionId],
                () => resolve()
            );
        });

        // Generate and save maintenance recommendation and alert.
        const maintenance = await createMaintenanceAndAlert(
            inspectionId,
            detections,
            healthScore,
            healthStatus
        );

        return res.status(201).json({
            success: true,
            message:
                "Image processed; detections, health assessment, maintenance recommendation, and alert saved.",
            data: {
                inspection_id: inspectionId,
                image_id: imageId,
                image_type,
                view_type: view_type || null,
                predictions,
                health_score: healthScore,
                health_status: healthStatus,
                detected_classes: [
                    ...new Set(
                        detections
                            .map(item => item.class_name)
                            .filter(Boolean)
                    )
                ],
                maintenance
            }
        });
    } catch (error) {
        console.error("Inspection processing error:", error);

        return res.status(500).json({
            success: false,
            message:
                "Image processing or a later workflow step failed. Check the backend logs and database records.",
            inspection_id: inspectionId
        });
    }
};

// POST /api/analyze-image - Real-time AI defect detection for a single uploaded photo
const analyzeImageController = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "Single inspection image is required for scanning"
        });
    }

    const imagePath = req.file.path;
    const { asset_id, fitting_type = "Track Fastener" } = req.body || {};

    try {
        // Run trained YOLO defect detector on the single photo
        const predictions = await runPrediction(imagePath, req.file?.originalname || "");

        const { healthScore, healthStatus } = calculateHealthAssessment(predictions);

        // Map YOLO classes to defect flags for UI
        const detectedNames = (predictions || []).map(p => (p.class_name || "").toLowerCase());
        const defectiveJoint = (predictions || []).find(p => (p.class_name || "").toLowerCase().includes("defective joint"));
        const missingFastener = (predictions || []).find(p => (p.class_name || "").toLowerCase().includes("missing fastener"));
        const missingDogscrew = (predictions || []).find(p => (p.class_name || "").toLowerCase().includes("missing dogscrew"));
        const goodFasteners = (predictions || []).find(p => (p.class_name || "").toLowerCase().includes("good fasteners"));
        const goodJoint = (predictions || []).find(p => (p.class_name || "").toLowerCase().includes("good joint"));

        const getPct = (det, fallback) => {
            if (!det) return fallback;
            const c = Number(det.confidence);
            return Math.round(c > 1 ? c : c * 100);
        };

        const detectedClasses = [...new Set((predictions || []).map(p => p.class_name).filter(Boolean))];
        const hasJointPrediction = Boolean(defectiveJoint || goodJoint);
        const hasFastenerPrediction = Boolean(missingFastener || missingDogscrew || goodFasteners);
        const inferredFittingLabel =
            hasJointPrediction && hasFastenerPrediction
                ? "Track Joint & Fastener"
                : hasJointPrediction
                ? "Track Joint"
                : hasFastenerPrediction
                ? "Rail Fastener"
                : (fitting_type || "Track Fitting");

        const primaryDet = goodFasteners || goodJoint || defectiveJoint || missingFastener || missingDogscrew || predictions[0];
        const hasCrackDefect = Boolean(defectiveJoint || detectedNames.some(n => n.includes("crack") || n.includes("broken")));
        const hasBoltDefect = Boolean(missingFastener || missingDogscrew);

        const aiResult = {
            fitting: {
                label: inferredFittingLabel,
                confidence: primaryDet ? getPct(primaryDet, 0) : 0
            },
            crack: {
                detected: hasCrackDefect,
                confidence: defectiveJoint
                    ? getPct(defectiveJoint, 80)
                    : (goodJoint ? Math.max(2, 100 - getPct(goodJoint, 90)) : 0)
            },
            missingBolt: {
                detected: hasBoltDefect,
                confidence: (missingFastener || missingDogscrew)
                    ? getPct(missingFastener || missingDogscrew, 80)
                    : (goodFasteners ? Math.max(2, 100 - getPct(goodFasteners, 90)) : 0)
            },
            healthScore,
            healthStatus,
            predictions,
            detected_classes: detectedClasses
        };

        let maintenance;
        try {
            maintenance = await generateMaintenanceRecommendation({
                detectedClasses,
                healthScore,
                healthStatus
            });
        } catch {
            maintenance = {
                recommendation: healthStatus === "Critical"
                    ? "Immediate track engineering dispatch required to secure defective joint and fasteners."
                    : healthStatus === "Warning"
                    ? "Schedule maintenance review and fastener torque verification within 48 hours."
                    : "Routine inspection passed. Track fitting healthy, continue scheduled monitoring.",
                priority: healthStatus === "Critical" ? "Critical" : healthStatus === "Warning" ? "Medium" : "Low",
                alert_type: "Defect Analysis",
                alert_message: healthStatus === "Critical" ? "Critical defect identified" : "Fitting in compliant operational condition"
            };
        }

        const filename = require("path").basename(imagePath);

        return res.status(200).json({
            success: true,
            data: {
                predictions,
                health_score: healthScore,
                health_status: healthStatus,
                detected_classes: detectedClasses,
                aiResult,
                maintenance,
                image_url: `/uploads/${filename}`,
                image_path: imagePath
            }
        });
    } catch (err) {
        console.error("Single image scan error:", err);
        return res.status(500).json({
            success: false,
            message: "Failed to analyze inspection photo",
            error: err.message
        });
    }
};

module.exports = {
    createInspectionController,
    uploadInspectionImageController,
    analyzeImageController
};
