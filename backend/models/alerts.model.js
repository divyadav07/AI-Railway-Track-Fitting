const db = require("../config/database");

const getAlertsModel = (userId, callback) => {
    if (typeof userId === "function") {
        callback = userId;
        userId = null;
    }

    if (userId) {
        // Query alerts joined with the user's independent read/status record
        const sql = `
            SELECT
                a.alert_id,
                a.inspection_id,
                a.alert_type,
                a.message,
                a.priority,
                COALESCE(uas.status, CASE WHEN a.status = 'Resolved' THEN 'Resolved' ELSE 'Unread' END) AS status,
                a.created_at,
                i.asset_id,
                ast.FittingType AS fitting_type,
                ast.TrackNumber AS track_number,
                ast.Location AS location
            FROM alerts a
            LEFT JOIN user_alert_status uas ON uas.alert_id = a.alert_id AND uas.user_id = ?
            LEFT JOIN inspections i ON i.inspection_id = a.inspection_id
            LEFT JOIN asset ast ON ast.AssetID = i.asset_id
            ORDER BY
                FIELD(COALESCE(uas.status, CASE WHEN a.status = 'Resolved' THEN 'Resolved' ELSE 'Unread' END), 'Unread', 'Read', 'Resolved'),
                FIELD(a.priority, 'Critical', 'High', 'Medium', 'Low'),
                a.created_at DESC
        `;

        db.query(sql, [userId], (err, results) => {
            if (err) return callback(err, null);
            callback(null, results);
        });
    } else {
        const sql = `
            SELECT
                a.alert_id,
                a.inspection_id,
                a.alert_type,
                a.message,
                a.priority,
                a.status,
                a.created_at,
                i.asset_id,
                ast.FittingType AS fitting_type,
                ast.TrackNumber AS track_number,
                ast.Location AS location
            FROM alerts a
            LEFT JOIN inspections i ON i.inspection_id = a.inspection_id
            LEFT JOIN asset ast ON ast.AssetID = i.asset_id
            ORDER BY
                FIELD(a.status, 'Unread', 'Read', 'Resolved'),
                FIELD(a.priority, 'Critical', 'High', 'Medium', 'Low'),
                a.created_at DESC
        `;

        db.query(sql, (err, results) => {
            if (err) return callback(err, null);
            callback(null, results);
        });
    }
};

const createAlertModel = (alert, callback) => {
    const sql = `
        INSERT INTO alerts
            (inspection_id, alert_type, message, priority, status)
        VALUES (?, ?, ?, ?, 'Unread')
    `;

    db.query(
        sql,
        [
            alert.inspection_id,
            alert.alert_type,
            alert.message,
            alert.priority
        ],
        (err, result) => {
            if (err) return callback(err, null);
            callback(null, result);
        }
    );
};

// Update alert status independently per-user
const updateAlertStatusModel = (alertId, userId, status, callback) => {
    if (typeof status === "function") {
        callback = status;
        status = userId;
        userId = null;
    }

    if (userId) {
        // Record read/unread state specifically for this user
        const userSql = `
            INSERT INTO user_alert_status (user_id, alert_id, status)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE status = VALUES(status), updated_at = CURRENT_TIMESTAMP
        `;

        db.query(userSql, [userId, alertId, status], (err, result) => {
            if (err) return callback(err, null);

            // If an alert is marked as 'Resolved' (track issue fixed), also update global status
            if (status === "Resolved") {
                db.query("UPDATE alerts SET status = 'Resolved' WHERE alert_id = ?", [alertId], () => {});
            }

            callback(null, result);
        });
    } else {
        const sql = `
            UPDATE alerts
            SET status = ?
            WHERE alert_id = ?
        `;

        db.query(sql, [status, alertId], (err, result) => {
            if (err) return callback(err, null);
            callback(null, result);
        });
    }
};

module.exports = {
    getAlertsModel,
    createAlertModel,
    updateAlertStatusModel
};
