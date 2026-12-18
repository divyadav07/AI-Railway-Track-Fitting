const db = require("../config/database");

// GET /api/inspections - Fetch all inspections with joined asset, inspector, health, and maintenance info
const getAllInspectionsController = (req, res) => {
    const sql = `
        SELECT
            i.inspection_id,
            i.asset_id,
            i.inspector_id,
            COALESCE(i.inspection_date, i.created_at) AS inspection_date,
            i.remarks,
            i.created_at,
            u.Name AS inspector_name,
            u.Email AS inspector_email,
            a.FittingType AS asset_type,
            a.TrackNumber AS track_number,
            a.Location AS location,
            COALESCE(ha.health_status, a.Status, 'Healthy') AS status,
            COALESCE(ha.health_score, a.CurrentHealth, 92) AS health_score,
            ha.health_status,
            ha.recommendation AS health_recommendation,
            mr.recommendation_id,
            mr.recommendation AS maintenance_recommendation,
            mr.priority AS maintenance_priority,
            mr.status AS maintenance_status,
            ii.image_id,
            ii.image_path,
            ii.image_type
        FROM inspections i
        LEFT JOIN users u ON u.ID = i.inspector_id
        LEFT JOIN asset a ON a.AssetID = i.asset_id
        LEFT JOIN health_assessments ha ON ha.inspection_id = i.inspection_id
        LEFT JOIN maintenance_recommendations mr ON mr.inspection_id = i.inspection_id
        LEFT JOIN (
            SELECT inspection_id, MIN(image_id) AS min_img_id
            FROM inspection_images
            GROUP BY inspection_id
        ) latest_img ON latest_img.inspection_id = i.inspection_id
        LEFT JOIN inspection_images ii ON ii.image_id = latest_img.min_img_id
        ORDER BY i.created_at DESC
    `;

    db.query(sql, (err, rows) => {
        if (err) {
            console.error("Failed to fetch inspections:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to retrieve inspections",
                error: err.message
            });
        }

        return res.status(200).json({
            success: true,
            count: rows.length,
            data: rows
        });
    });
};

// GET /api/inspections/:id - Fetch single inspection detail with full AI detections
const getInspectionByIdController = (req, res) => {
    const inspectionId = Number(req.params.id);

    if (!Number.isSafeInteger(inspectionId) || inspectionId <= 0) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    const inspectionSql = `
        SELECT
            i.inspection_id,
            i.asset_id,
            i.inspector_id,
            COALESCE(i.inspection_date, i.created_at) AS inspection_date,
            i.remarks,
            i.created_at,
            u.Name AS inspector_name,
            u.Email AS inspector_email,
            a.FittingType AS asset_type,
            a.TrackNumber AS track_number,
            a.Location AS location,
            COALESCE(ha.health_status, a.Status, 'Healthy') AS status,
            COALESCE(ha.health_score, a.CurrentHealth, 92) AS health_score,
            ha.health_status,
            ha.recommendation AS health_recommendation,
            mr.recommendation_id,
            mr.recommendation AS maintenance_recommendation,
            mr.priority AS maintenance_priority,
            mr.status AS maintenance_status,
            ii.image_id,
            ii.image_path,
            ii.image_type
        FROM inspections i
        LEFT JOIN users u ON u.ID = i.inspector_id
        LEFT JOIN asset a ON a.AssetID = i.asset_id
        LEFT JOIN health_assessments ha ON ha.inspection_id = i.inspection_id
        LEFT JOIN maintenance_recommendations mr ON mr.inspection_id = i.inspection_id
        LEFT JOIN inspection_images ii ON ii.inspection_id = i.inspection_id
        WHERE i.inspection_id = ?
        LIMIT 1
    `;

    db.query(inspectionSql, [inspectionId], (err, rows) => {
        if (err) {
            console.error("Failed to fetch inspection detail:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to retrieve inspection detail"
            });
        }

        if (!rows || rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Inspection not found"
            });
        }

        const inspection = rows[0];

        // Fetch detections for the inspection image
        const detectionsSql = `
            SELECT
                d.detection_id,
                d.class_id,
                d.class_name,
                d.confidence,
                d.x_min,
                d.y_min,
                d.x_max,
                d.y_max
            FROM ai_detections d
            JOIN inspection_images ii ON ii.image_id = d.image_id
            WHERE ii.inspection_id = ?
        `;

        db.query(detectionsSql, [inspectionId], (detErr, detections) => {
            if (detErr) {
                console.warn("Could not fetch detections for inspection:", detErr.message);
                detections = [];
            }

            inspection.detections = (detections || []).map((d) => ({
                id: d.detection_id,
                class_id: d.class_id,
                class_name: d.class_name,
                confidence: Number(d.confidence),
                box: [
                    Number(d.x_min),
                    Number(d.y_min),
                    Number(d.x_max),
                    Number(d.y_max)
                ]
            }));

            return res.status(200).json({
                success: true,
                data: inspection
            });
        });
    });
};

// DELETE /api/inspections/:id
const deleteInspectionController = (req, res) => {
    const inspectionId = Number(req.params.id);

    if (!Number.isSafeInteger(inspectionId) || inspectionId <= 0) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    db.query("DELETE FROM inspections WHERE inspection_id = ?", [inspectionId], (err, result) => {
        if (err) {
            console.error("Failed to delete inspection:", err);
            return res.status(500).json({
                success: false,
                message: "Failed to delete inspection"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Inspection deleted successfully"
        });
    });
};

// PUT /api/inspections/:id - Update inspection remarks
const updateInspectionController = (req, res) => {
    const inspectionId = Number(req.params.id);
    const { remarks } = req.body;

    if (!Number.isSafeInteger(inspectionId) || inspectionId <= 0) {
        return res.status(400).json({
            success: false,
            message: "A valid inspection ID is required"
        });
    }

    db.query(
        "UPDATE inspections SET remarks = COALESCE(?, remarks) WHERE inspection_id = ?",
        [remarks, inspectionId],
        (err) => {
            if (err) {
                console.error("Failed to update inspection remarks:", err);
                return res.status(500).json({
                    success: false,
                    message: "Failed to update inspection"
                });
            }

            return res.status(200).json({
                success: true,
                message: "Inspection updated successfully"
            });
        }
    );
};

module.exports = {
    getAllInspectionsController,
    getInspectionByIdController,
    deleteInspectionController,
    updateInspectionController
};
