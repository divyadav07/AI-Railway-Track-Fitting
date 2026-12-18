const {
    getInspectionDetectionsModel,
    saveHealthAssessmentModel
} = require("../models/health-assessment.model");

const {
    generateMaintenanceRecommendation
} = require("./maintenanceAI.service");

const { createMaintenanceModel } =
    require("../models/maintenance.model");

const { createAlertModel } =
    require("../models/alerts.model");

function getDetections(inspectionId) {
    return new Promise((resolve, reject) => {
        getInspectionDetectionsModel(inspectionId, (err, rows) => {
            if (err) return reject(err);
            resolve(rows || []);
        });
    });
}

function saveAssessment(inspectionId, score, status, recommendation) {
    return new Promise((resolve, reject) => {
        saveHealthAssessmentModel(
            inspectionId,
            score,
            status,
            recommendation,
            err => err ? reject(err) : resolve()
        );
    });
}

function saveMaintenance(inspectionId, recommendation, priority) {
    return new Promise((resolve, reject) => {
        createMaintenanceModel(
            inspectionId,
            recommendation,
            priority,
            (err, result) => err ? reject(err) : resolve(result)
        );
    });
}

function saveAlert(alert) {
    return new Promise((resolve, reject) => {
        createAlertModel(alert, (err, result) =>
            err ? reject(err) : resolve(result)
        );
    });
}

async function assessInspection(inspectionId) {
    const detections = await getDetections(inspectionId);

    const detectedClasses = detections
        .map(item => item.class_name)
        .filter(Boolean);

    if (detectedClasses.length === 0) {
        throw new Error("NO_DETECTIONS");
    }

    const defectiveJoints = detectedClasses.filter(
        name => name === "Defective Joint"
    ).length;

    const missingFasteners = detectedClasses.filter(
        name => name === "Missing Fastener"
    ).length;

    const missingDogscrews = detectedClasses.filter(
        name => name === "Missing Dogscrew"
    ).length;

    const penalty =
        Math.min(defectiveJoints * 30, 60) +
        Math.min(missingFasteners * 20, 60) +
        Math.min(missingDogscrews * 20, 60);

    const healthScore = Math.max(0, 100 - penalty);

    let healthStatus;
    let assessmentRecommendation;

    if (healthScore >= 80) {
        healthStatus = "Healthy";
        assessmentRecommendation =
            "No major issues were identified by the prototype model. Continue scheduled inspections and verify the fitting visually.";
    } else if (healthScore >= 50) {
        healthStatus = "Warning";
        assessmentRecommendation =
            "Review detected defects and arrange a qualified inspection.";
    } else {
        healthStatus = "Critical";
        assessmentRecommendation =
            "Prompt review by qualified railway maintenance personnel is required.";
    }

    await saveAssessment(
        inspectionId,
        healthScore,
        healthStatus,
        assessmentRecommendation
    );

    const aiResult = await generateMaintenanceRecommendation({
        detectedClasses,
        healthScore,
        healthStatus
    });

    const maintenanceResult = await saveMaintenance(
        inspectionId,
        aiResult.recommendation,
        aiResult.priority
    );

    const alertResult = await saveAlert({
        inspection_id: Number(inspectionId),
        alert_type: aiResult.alert_type || "Maintenance Recommendation",
        message: aiResult.alert_message,
        priority: aiResult.priority
    });

    return {
        inspection_id: Number(inspectionId),
        health_score: healthScore,
        health_status: healthStatus,
        assessment_recommendation: assessmentRecommendation,
        detected_classes: [...new Set(detectedClasses)],
        maintenance_recommendation: aiResult.recommendation,
        priority: aiResult.priority,
        alert_message: aiResult.alert_message,
        recommendation_id: maintenanceResult.insertId,
        alert_id: alertResult.insertId
    };
}

module.exports = { assessInspection };