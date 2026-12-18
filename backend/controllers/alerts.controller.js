const {
    getAlertsModel,
    createAlertModel,
    updateAlertStatusModel
} = require("../models/alerts.model");

// GET: Fetch all alerts with independent per-user read tracking
const getAlertsController = (req, res) => {
    const userId = req.user?.ID || req.user?.userID || req.user?.id || null;

    getAlertsModel(userId, (err, results) => {
        if (err) {
            console.error("Failed to fetch alerts:", err);

            return res.status(500).json({
                success: false,
                message: "Failed to fetch alerts"
            });
        }

        const alertsList = results || [];
        const unreadCount = alertsList.filter(r => (r.status || "").toLowerCase() === "unread").length;

        return res.status(200).json({
            success: true,
            count: alertsList.length,
            unreadCount: unreadCount,
            data: alertsList
        });
    });
};

// POST: Create a manual alert
const createAlertController = (req, res) => {
    const { inspection_id } = req.params;
    const { alert_type, message, priority } = req.body;

    const allowedPriorities = [
        "Low",
        "Medium",
        "High",
        "Critical"
    ];

    if (!inspection_id || !/^\d+$/.test(inspection_id)) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    if (
        typeof alert_type !== "string" ||
        !alert_type.trim() ||
        typeof message !== "string" ||
        !message.trim()
    ) {
        return res.status(400).json({
            success: false,
            message: "Alert type and message are required"
        });
    }

    if (!allowedPriorities.includes(priority)) {
        return res.status(400).json({
            success: false,
            message: "Priority must be Low, Medium, High, or Critical"
        });
    }

    createAlertModel(
        {
            inspection_id: Number(inspection_id),
            alert_type: alert_type.trim(),
            message: message.trim(),
            priority
        },
        (err, result) => {
            if (err) {
                console.error("Failed to create alert:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to create alert"
                });
            }

            return res.status(201).json({
                success: true,
                message: "Alert created successfully",
                data: {
                    alert_id: result.insertId,
                    inspection_id: Number(inspection_id),
                    alert_type: alert_type.trim(),
                    message: message.trim(),
                    priority,
                    status: "Unread"
                }
            });
        }
    );
};

// PATCH: Update alert status independently for the logged-in user
const updateAlertStatusController = (req, res) => {
    const { alert_id } = req.params;
    const { status, alert_ids } = req.body || {};
    const userId = req.user?.ID || req.user?.userID || req.user?.id || null;

    const allowedStatuses = [
        "Unread",
        "Read",
        "Resolved"
    ];

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Status must be Unread, Read, or Resolved"
        });
    }

    // Support bulk mark as read: /api/alerts/all or alert_ids array
    if (alert_id === "all" || Array.isArray(alert_ids)) {
        getAlertsModel(userId, (err, alerts) => {
            if (err) {
                return res.status(500).json({ success: false, message: "Failed to fetch alerts" });
            }

            const targetIds = Array.isArray(alert_ids) && alert_ids.length > 0
                ? alert_ids
                : (alerts || []).map(a => a.alert_id);

            const promises = targetIds.map(id => {
                return new Promise((resolve) => {
                    updateAlertStatusModel(Number(id), userId, status, () => resolve());
                });
            });

            Promise.all(promises).then(() => {
                return res.status(200).json({
                    success: true,
                    message: `All alerts updated to ${status} for user`,
                    count: targetIds.length
                });
            });
        });
        return;
    }

    if (!alert_id || !/^\d+$/.test(alert_id)) {
        return res.status(400).json({
            success: false,
            message: "A valid alert ID is required"
        });
    }

    updateAlertStatusModel(
        Number(alert_id),
        userId,
        status,
        (err, result) => {
            if (err) {
                console.error("Failed to update alert:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to update alert status"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Alert status updated successfully",
                data: {
                    alert_id: Number(alert_id),
                    user_id: userId,
                    status
                }
            });
        }
    );
};

module.exports = {
    getAlertsController,
    createAlertController,
    updateAlertStatusController
};
