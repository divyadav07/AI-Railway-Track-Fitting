
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");

const {
    getInspectionReports,
} = require("../controllers/report.controller");

const {
    generateInspectionPDF
} = require("../controllers/report-pdf.controller");

router.use(authMiddleware);

router.get(["/", "/reports"], getInspectionReports);

router.get(
    ["/:inspection_id/pdf", "/reports/:inspection_id/pdf"],
    generateInspectionPDF
);

module.exports = router;
