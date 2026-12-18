
const db = require("../config/database");

const getInspectionReportsModel = (filters, callback) => {
    let sql = `
        SELECT
            a.AssetID,
            a.FittingType,
            a.TrackNumber,
            a.Location,
            a.Status AS asset_status,
            a.CurrentHealth,

            i.inspection_id,
            i.inspection_date,
            i.remarks,

            ia.image_id,
            ia.image_path,
            ia.image_type,

            d.class_name,
            d.confidence,

            h.health_score,
            h.health_status,
            h.recommendation AS health_recommendation,

            mr.recommendation AS maintenance_recommendation,
            mr.priority AS maintenance_priority,
            mr.status AS maintenance_status

        FROM asset a

        LEFT JOIN inspections i
            ON i.asset_id = a.AssetID

        LEFT JOIN inspection_images ia
            ON ia.inspection_id = i.inspection_id

        LEFT JOIN ai_detections d
            ON d.image_id = ia.image_id

        LEFT JOIN health_assessments h
            ON h.inspection_id = i.inspection_id

        LEFT JOIN maintenance_recommendations mr
            ON mr.inspection_id = i.inspection_id

        WHERE 1 = 1
    `;

    const params = [];

    if (filters.asset_id) {
        sql += " AND a.AssetID = ?";
        params.push(filters.asset_id);
    }

    if (filters.status) {
        sql += " AND a.Status = ?";
        params.push(filters.status);
    }

    if (filters.from_date) {
        sql += " AND i.inspection_date >= ?";
        params.push(filters.from_date);
    }

    if (filters.to_date) {
        sql += " AND i.inspection_date < DATE_ADD(?, INTERVAL 1 DAY)";
        params.push(filters.to_date);
    }

    sql += `
        ORDER BY i.inspection_date DESC, i.inspection_id DESC
    `;

    db.query(sql, params, (err, data) => {
        if (err) {
            return callback(err, null);
        }

        callback(null, data);
    });
};

module.exports = {
    getInspectionReportsModel
};
