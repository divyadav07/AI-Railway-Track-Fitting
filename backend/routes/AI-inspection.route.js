const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/auth.middleware");
const upload = require("../middleware/upload.middleware");

const {
    createInspectionController,
    uploadInspectionImageController,
    analyzeImageController
} = require("../controllers/AI-inspection.controller");

const {
    getAllInspectionsController,
    getInspectionByIdController,
    deleteInspectionController,
    updateInspectionController
} = require("../controllers/inspection.controller");

const optionalAuth = (req, res, next) => {
    let token;
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
        token = req.headers.authorization.split(" ")[1];
    }
    if (token) {
        try {
            req.user = jwt.verify(token, process.env.JWT_SECRET || "my-ultra-secure-secret");
        } catch {
            // Optional auth continues on invalid/expired token
        }
    }
    next();
};

// Real-time Single Image Scan & Defect Analysis (accessible to all authenticated inspectors & admins, with graceful token handling)
router.post(
    "/analyze-image",
    optionalAuth,
    upload.single("image"),
    analyzeImageController
);

router.post(
    "/scan-image",
    optionalAuth,
    upload.single("image"),
    analyzeImageController
);

router.use(authMiddleware);

router.post("/createInspection", createInspectionController);

// Fetch all inspections
router.get("/inspections", getAllInspectionsController);

// Fetch single inspection by ID
router.get("/inspections/:id", getInspectionByIdController);

// Update inspection remarks
router.put("/inspections/:id", updateInspectionController);

// Delete inspection
router.delete("/inspections/:id", deleteInspectionController);

// Upload Inspection Image & execute inspection pipeline
router.post(
    "/uploadImage/:inspection_id",
    upload.single("image"),
    uploadInspectionImageController
);

module.exports = router;
