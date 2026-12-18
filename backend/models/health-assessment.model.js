
const db = require("../config/database");

const getInspectionDetectionsModel = (inspectionId, callback) => {
    const sql = `
        SELECT
            i.inspection_id,
            d.class_name,
            d.confidence
        FROM inspections i
        LEFT JOIN inspection_images img
            ON i.inspection_id = img.inspection_id
        LEFT JOIN ai_detections d
            ON img.image_id = d.image_id
        WHERE i.inspection_id = ?
    `;

    db.query(sql, [inspectionId], (err, results) => {
        if (err) {
            return callback(err, null);
        }

        if (results.length === 0) {
            return callback(
                new Error("Inspection not found"),
                null
            );
        }

        callback(null, results);
    });
};

const saveHealthAssessmentModel = (
    inspectionId,
    healthScore,
    healthStatus,
    recommendation,
    callback
) => {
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
        (err, result) => {
            if (err) {
                return callback(err, null);
            }

            callback(null, result);
        }
    );
};

module.exports = {
    getInspectionDetectionsModel,
    saveHealthAssessmentModel
};
