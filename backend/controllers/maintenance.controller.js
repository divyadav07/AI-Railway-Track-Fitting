
const {
    createMaintenanceModel,
    getMaintenanceModel
} = require("../models/maintenance.model");

const {
    createAlertModel
} = require("../models/alerts.model");

const {
    generateMaintenanceRecommendation
} = require("../services/maintenanceAI.service");

// GET: Fetch all maintenance recommendations
const getMaintenanceController = (req, res) => {
    getMaintenanceModel((err, results) => {
        if (err) {
            console.error("Failed to fetch maintenance:", err);

            return res.status(500).json({
                success: false,
                message: "Failed to retrieve maintenance recommendations"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Maintenance recommendations fetched successfully",
            data: results
        });
    });
};

// POST: Generate and save an AI maintenance recommendation
const createMaintenanceController = async (req, res) => {
    const { inspection_id } = req.params;

    if (!inspection_id || !/^\d+$/.test(inspection_id)) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    try {
        // Get the saved health assessment for this inspection
        const db = require("../config/database");

        const sql = `
            SELECT
                ha.health_score,
                ha.health_status,
                ad.class_name
            FROM health_assessments ha
            LEFT JOIN inspections i
                ON i.inspection_id = ha.inspection_id
            LEFT JOIN inspection_images ii
                ON ii.inspection_id = i.inspection_id
            LEFT JOIN ai_detections ad
                ON ad.image_id = ii.image_id
            WHERE ha.inspection_id = ?
        `;

        db.query(sql, [inspection_id], async (err, rows) => {
            if (err) {
                console.error("Failed to fetch assessment:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to retrieve inspection assessment"
                });
            }

            if (!rows || rows.length === 0 || rows[0].health_score == null) {
                return res.status(404).json({
                    success: false,
                    message: "Health assessment not found. Assess the inspection first."
                });
            }

            const healthScore = rows[0].health_score;
            const healthStatus = rows[0].health_status;

            const detectedClasses = [
                ...new Set(
                    rows
                        .map(row => row.class_name)
                        .filter(Boolean)
                )
            ];

            let aiResult;

            try {
                aiResult = await generateMaintenanceRecommendation({
                    detectedClasses,
                    healthScore,
                    healthStatus
                });
            } catch (aiError) {
                console.error("Gemini AI error:", aiError);

                return res.status(502).json({
                    success: false,
                    message: "Could not generate an AI recommendation. Check your Gemini API configuration and try again."
                });
            }

            // Save the maintenance recommendation
            createMaintenanceModel(
                Number(inspection_id),
                aiResult.recommendation,
                aiResult.priority,
                (saveError, maintenanceResult) => {
                    if (saveError) {
                        console.error("Maintenance save error:", saveError);

                        return res.status(500).json({
                            success: false,
                            message: "Failed to save maintenance recommendation"
                        });
                    }

                    // Create an alert for the same inspection
                    createAlertModel(
                        {
                            inspection_id: Number(inspection_id),
                            alert_type: "Maintenance Recommendation",
                            message: aiResult.alert_message,
                            priority: aiResult.priority
                        },
                        (alertError, alertResult) => {
                            if (alertError) {
                                console.error("Alert save error:", alertError);

                                return res.status(500).json({
                                    success: false,
                                    message: "Maintenance recommendation saved, but alert creation failed",
                                    data: {
                                        recommendation_id:
                                            maintenanceResult.insertId
                                    }
                                });
                            }

                            return res.status(201).json({
                                success: true,
                                message: "AI maintenance recommendation and alert created successfully",
                                data: {
                                    inspection_id: Number(inspection_id),
                                    health_score: healthScore,
                                    health_status: healthStatus,
                                    detected_classes: detectedClasses,
                                    recommendation_id:
                                        maintenanceResult.insertId,
                                    recommendation:
                                        aiResult.recommendation,
                                    priority: aiResult.priority,
                                    alert_id: alertResult.insertId,
                                    alert_message: aiResult.alert_message
                                }
                            });
                        }
                    );
                }
            );
        });
    } catch (error) {
        console.error("Maintenance controller error:", error);

        return res.status(500).json({
            success: false,
            message: "An unexpected error occurred while creating maintenance"
        });
    }
};

// PATCH: Update maintenance recommendation status (Pending, In Progress, Completed)
const updateMaintenanceStatusController = (req, res) => {
    const recommendationId = Number(req.params.id);
    const { status } = req.body;

    const allowedStatuses = ["Pending", "In Progress", "Completed", "Cancelled"];

    if (!Number.isSafeInteger(recommendationId) || recommendationId <= 0) {
        return res.status(400).json({
            success: false,
            message: "A valid recommendation ID is required"
        });
    }

    if (!status || !allowedStatuses.some(s => s.toLowerCase() === String(status).toLowerCase())) {
        return res.status(400).json({
            success: false,
            message: "Status must be Pending, In Progress, Completed, or Cancelled"
        });
    }

    // Standardize casing
    const matchedStatus = allowedStatuses.find(s => s.toLowerCase() === String(status).toLowerCase());

    const { updateMaintenanceStatusModel } = require("../models/maintenance.model");
    updateMaintenanceStatusModel(recommendationId, matchedStatus, (err, result) => {
        if (err) {
            console.error("Failed to update maintenance status:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to update maintenance status"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Maintenance recommendation not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Maintenance status updated successfully",
            data: {
                recommendation_id: recommendationId,
                status: matchedStatus
            }
        });
    });
};

module.exports = {
    createMaintenanceController,
    getMaintenanceController,
    updateMaintenanceStatusController
};
