const path = require("path");
const express = require("express");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
const db = require("./config/database");

const app = express();

// Enable CORS for frontend clients & direct cross-origin browser access
app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");
    if (req.method === "OPTIONS") {
        return res.sendStatus(200);
    }
    next();
});

app.use(express.json());

// Base route health check
app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok", message: "RailSentry API is online" });
});

// Serve uploaded inspection images statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Authentication & Users
const userRouter = require("./routes/user.route");
app.use("/api", userRouter);

const loginRouter = require("./routes/login.route");
app.use("/api", loginRouter);

const registerRouter = require("./routes/register.route");
app.use("/api", registerRouter);

// Assets
const assetRouter = require("./routes/asset.route");
app.use("/api", assetRouter);

// Dashboard
const dashboardRouter = require("./routes/dashboard.route");
app.use("/api", dashboardRouter);

// QR Codes
const qrRouter = require("./routes/qr.route");
app.use("/api", qrRouter);

// AI Inspections (Create, list, detail, upload image, YOLO defect detection)
const inspectionRouter = require("./routes/AI-inspection.route");
app.use("/api", inspectionRouter);

// Alerts (Live alerts, priority, status update)
const alertsRouter = require("./routes/alerts.route");
app.use("/api", alertsRouter);

// Health Assessment
const healthAssessmentRouter = require("./routes/health-assessment.route");
app.use("/api", healthAssessmentRouter);

// Maintenance Recommendations (AI suggestions & status management)
const maintenanceRouter = require("./routes/maintenance.route");
app.use("/api", maintenanceRouter);

// Inspection Reports (Search & PDF report generation)
const reportRouter = require("./routes/report.route");
app.use("/api/reports", reportRouter);
app.use("/api", reportRouter);

const PORT = process.env.PORT || 3000;
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`server is running on port ${PORT}`);
    });
}

module.exports = app;
