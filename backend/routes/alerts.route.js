const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");

const authMiddleware = require("../middleware/auth.middleware");

const {
    getAlertsController,
    createAlertController,
    updateAlertStatusController
} = require("../controllers/alerts.controller");

const optionalAuth = (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }
    if (token) {
        try {
            req.user = jwt.verify(token, process.env.JWT_SECRET || "my-ultra-secure-secret");
        } catch {
            // graceful continuation on expired/invalid token in optional auth
        }
    }
    next();
};

// GET all alerts (dynamic real-time alerts query with independent per-user read tracking)
router.get("/alerts", optionalAuth, getAlertsController);

// Bulk update alert status (e.g. Mark all as read)
router.patch("/alerts/bulk/status", optionalAuth, updateAlertStatusController);
router.post("/alerts/bulk/status", optionalAuth, updateAlertStatusController);

router.post(
    "/alerts/:inspection_id",
    optionalAuth,
    createAlertController
);

router.patch(
    "/alerts/:alert_id/status",
    optionalAuth,
    updateAlertStatusController
);

router.patch(
    "/alerts/:alert_id",
    optionalAuth,
    updateAlertStatusController
);

module.exports = router;
