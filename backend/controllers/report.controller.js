
const {
    getInspectionReportsModel
} = require("../models/report.model");

const getInspectionReports = (req, res) => {
    const { asset_id, status, from_date, to_date } = req.query;

    const allowedStatuses = [
        "Healthy",
        "Warning",
        "Needs Inspection",
        "Critical"
    ];

    if (status && !allowedStatuses.includes(status)) {
        return res.status(400).json({
            success: false,
            message: "Invalid asset status"
        });
    }

    const datePattern = /^\d{4}-\d{2}-\d{2}$/;

    if (
        (from_date && !datePattern.test(from_date)) ||
        (to_date && !datePattern.test(to_date))
    ) {
        return res.status(400).json({
            success: false,
            message: "Dates must use YYYY-MM-DD format"
        });
    }

    if (from_date && to_date && from_date > to_date) {
        return res.status(400).json({
            success: false,
            message: "from_date cannot be after to_date"
        });
    }

    if (asset_id && !/^\d+$/.test(asset_id)) {
        return res.status(400).json({
            success: false,
            message: "Asset ID must be numeric"
        });
    }

    getInspectionReportsModel(
        { asset_id, status, from_date, to_date },
        (err, data) => {
            if (err) {
                console.error("Report fetch error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Failed to fetch inspection reports"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Inspection reports fetched successfully",
                totalRows: data.length,
                data
            });
        }
    );
};

module.exports = {
    getInspectionReports
};
