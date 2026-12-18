
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");

const {
    createMaintenanceController,
    getMaintenanceController,
    updateMaintenanceStatusController
} = require("../controllers/maintenance.controller");

router.get(
    "/maintenance",
    authMiddleware,
    getMaintenanceController
);

router.post(
    "/maintenance/:inspection_id",
    authMiddleware,
    createMaintenanceController
);

router.patch(
    "/maintenance/:id",
    authMiddleware,
    updateMaintenanceStatusController
);

router.patch(
    "/maintenance/:id/status",
    authMiddleware,
    updateMaintenanceStatusController
);

module.exports = router;
