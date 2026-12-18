const db = require("../config/database");

const createTableSql = `
CREATE TABLE IF NOT EXISTS user_alert_status (
    user_id INT NOT NULL,
    alert_id INT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Read',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, alert_id),
    CONSTRAINT fk_user_alert_user FOREIGN KEY (user_id) REFERENCES users(ID) ON DELETE CASCADE,
    CONSTRAINT fk_user_alert_alert FOREIGN KEY (alert_id) REFERENCES alerts(alert_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
`;

db.query(createTableSql, (err, result) => {
    if (err) {
        console.error("Failed to create user_alert_status table:", err);
        process.exit(1);
    }
    console.log("user_alert_status table ready successfully");

    // Also reset old global status='Read' to 'Unread' so all users get clean independent unread status
    db.query("UPDATE alerts SET status = 'Unread' WHERE status = 'Read'", (err2, res2) => {
        if (err2) console.warn("Notice resetting alert status:", err2.message);
        else console.log("Reset old global read alerts to Unread:", res2.affectedRows);

        db.query("SELECT status, count(*) AS count FROM alerts GROUP BY status", (err3, counts) => {
            console.log("Current alert counts:", counts);
            process.exit(0);
        });
    });
});

