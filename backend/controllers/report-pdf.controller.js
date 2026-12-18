
const PDFDocument = require("pdfkit");

const {
    getInspectionReportsModel
} = require("../models/report.model");

const generateInspectionPDF = (req, res) => {
    const { inspection_id } = req.params;

    if (!/^\d+$/.test(inspection_id || "")) {
        return res.status(400).json({
            success: false,
            message: "Valid inspection ID is required"
        });
    }

    // Fetch report information for the requested inspection.
    getInspectionReportsModel(
        {},
        (err, rows) => {
            if (err) {
                console.error("PDF report query failed:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to fetch report information"
                });
            }

            // Keep only rows belonging to the requested inspection.
            const reportRows = rows.filter(
                row => String(row.inspection_id) === String(inspection_id)
            );

            if (reportRows.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No inspection report found"
                });
            }

            const report = reportRows[0];

            res.setHeader("Content-Type", "application/pdf");
            res.setHeader(
                "Content-Disposition",
                `attachment; filename=RailSentry-Inspection-${inspection_id}.pdf`
            );

            const doc = new PDFDocument({
                size: "A4",
                margin: 50
            });

            doc.pipe(res);

            doc.fontSize(22)
                .fillColor("#14532d")
                .text("RailSentry", { align: "center" });

            doc.moveDown(0.3);

            doc.fontSize(15)
                .fillColor("#222222")
                .text("Railway Track Fitting Inspection Report", {
                    align: "center"
                });

            doc.moveDown();
            doc.moveTo(50, doc.y)
                .lineTo(545, doc.y)
                .strokeColor("#16a34a")
                .stroke();

            doc.moveDown();

            doc.fontSize(13).fillColor("#14532d")
                .text("Asset Details");

            doc.moveDown(0.5);

            doc.fontSize(10).fillColor("#222222");
            doc.text(`Asset ID: ${report.AssetID ?? "N/A"}`);
            doc.text(`Fitting Type: ${report.FittingType ?? "N/A"}`);
            doc.text(`Track Number: ${report.TrackNumber ?? "N/A"}`);
            doc.text(`Location: ${report.Location ?? "N/A"}`);
            doc.text(`Asset Status: ${report.asset_status ?? "N/A"}`);
            doc.text(`Current Health: ${
                report.CurrentHealth == null
                    ? "N/A"
                    : report.CurrentHealth + "%"
            }`);

            doc.moveDown();

            doc.fontSize(13).fillColor("#14532d")
                .text("Inspection Details");

            doc.moveDown(0.5);

            doc.fontSize(10).fillColor("#222222");
            doc.text(`Inspection ID: ${report.inspection_id}`);
            doc.text(
                `Inspection Date: ${
                    report.inspection_date
                        ? new Date(report.inspection_date).toLocaleDateString("en-IN")
                        : "N/A"
                }`
            );
            doc.text(`Remarks: ${report.remarks ?? "None"}`);

            doc.moveDown();

            doc.fontSize(13).fillColor("#14532d")
                .text("AI Detections (YOLOv8)");

            doc.moveDown(0.5);

            doc.fontSize(10).fillColor("#222222");
            const detectionsWithClass = reportRows.filter(r => r.class_name);
            if (detectionsWithClass.length > 0) {
                detectionsWithClass.forEach((det, i) => {
                    const conf = det.confidence != null ? `${(Number(det.confidence) * 100).toFixed(1)}%` : "N/A";
                    doc.text(`• Detection ${i + 1}: ${det.class_name} (Confidence: ${conf})`);
                });
            } else {
                doc.text("No specific fitting defects detected.");
            }

            doc.moveDown();

            doc.fontSize(13).fillColor("#14532d")
                .text("Health Assessment");

            doc.moveDown(0.5);

            doc.fontSize(10).fillColor("#222222");
            doc.text(
                `Health Score: ${
                    report.health_score == null
                        ? "N/A"
                        : report.health_score + "%"
                }`
            );
            doc.text(`Health Status: ${report.health_status ?? "N/A"}`);
            doc.text(
                `Recommendation: ${report.health_recommendation ?? "None recorded"}`
            );

            doc.moveDown();

            doc.fontSize(13).fillColor("#14532d")
                .text("Maintenance");

            doc.moveDown(0.5);

            doc.fontSize(10).fillColor("#222222");
            doc.text(
                `Recommendation: ${
                    report.maintenance_recommendation ?? "None recorded"
                }`
            );
            doc.text(
                `Priority: ${report.maintenance_priority ?? "N/A"}`
            );
            doc.text(
                `Status: ${report.maintenance_status ?? "N/A"}`
            );

            doc.moveDown(2);

            doc.fontSize(8).fillColor("#666666")
                .text(
                    "Generated by RailSentry. This report supports inspection workflows and is not a certified railway safety clearance.",
                    { align: "center" }
                );

            doc.end();
        }
    );
};

module.exports = {
    generateInspectionPDF
};
