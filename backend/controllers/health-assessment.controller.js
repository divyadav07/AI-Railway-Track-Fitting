const {
    assessInspection
} = require("../services/inspectionAssessment.service");

const assessHealthController = async (req, res) => {
    const { inspection_id } = req.params;

    if (!inspection_id || !/^\d+$/.test(inspection_id)) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    try {
        const result = await assessInspection(Number(inspection_id));

        return res.status(200).json({
            success: true,
            message:
                "Health assessment, maintenance recommendation and alert created successfully",
            data: result
        });
    } catch (error) {
        console.error("Inspection assessment failed:", error);

        if (error.message === "NO_DETECTIONS") {
            return res.status(422).json({
                success: false,
                message: "No AI detections are available for assessment."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Failed to complete inspection assessment"
        });
    }
};

module.exports = { assessHealthController };