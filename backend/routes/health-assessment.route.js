
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");

const {
    assessHealthController
} = require("../controllers/health-assessment.controller");

router.post(
    "/health-assessment/:inspection_id",
    authMiddleware,
    assessHealthController
);

module.exports = router;
