
const db = require("../config/database");

const createMaintenanceModel = (
    inspectionId,
    recommendation,
    priority,
    callback
) => {
    const sql = `
        INSERT INTO maintenance_recommendations
            (inspection_id, recommendation, priority)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [inspectionId, recommendation, priority],
        (err, result) => {
            if (err) return callback(err, null);
            callback(null, result);
        }
    );
};

const getMaintenanceModel = (callback) => {
    const sql = `
        SELECT
            mr.recommendation_id,
            mr.inspection_id,
            mr.recommendation,
            mr.priority,
            mr.status,
            mr.created_at,
            i.asset_id,
            a.FittingType AS fitting_type,
            a.TrackNumber AS track_number,
            a.Location AS location,
            COALESCE(ha.health_score, a.CurrentHealth, 90) AS health_score,
            COALESCE(ha.health_status, a.Status, 'Healthy') AS health_status
        FROM maintenance_recommendations mr
        LEFT JOIN inspections i ON i.inspection_id = mr.inspection_id
        LEFT JOIN asset a ON a.AssetID = i.asset_id
        LEFT JOIN health_assessments ha ON mr.inspection_id = ha.inspection_id
        ORDER BY mr.created_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) return callback(err, null);
        callback(null, results);
    });
};

const updateMaintenanceStatusModel = (recommendationId, status, callback) => {
    const sql = `
        UPDATE maintenance_recommendations
        SET status = ?
        WHERE recommendation_id = ?
    `;

    db.query(sql, [status, recommendationId], (err, result) => {
        if (err) return callback(err, null);
        callback(null, result);
    });
};

module.exports = {
    createMaintenanceModel,
    getMaintenanceModel,
    updateMaintenanceStatusModel
};
