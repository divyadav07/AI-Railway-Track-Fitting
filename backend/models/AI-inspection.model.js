const db = require("../config/database");

const createInspectionModel = (assetId, inspectorId, remarks, callback) => {
    const sql = `
        INSERT INTO inspections
        (asset_id, inspector_id, remarks)
        VALUES (?, ?, ?)
    `;

    db.query(
        sql,
        [assetId, inspectorId, remarks],
        (err, data) => {
            if (err) {
                callback(err, null);
            } else {
                callback(null, data);
            }
        }
    );
};

// Save Inspection Image
const saveInspectionImageModel = (
    inspectionId,
    imageType,
    viewType,
    imagePath,
    callback
) => {

    const sql = `
        INSERT INTO inspection_images
        (inspection_id, image_type, view_type, image_path)
        VALUES (?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            inspectionId,
            imageType,
            viewType || null,
            imagePath
        ],
        (err, result) => {

            if (err) {
                callback(err, null);
            } else {
                callback(null, result);
            }
        }
    );
};


const saveAIDetectionsModel = (imageId, predictions, callback) => {
    if (!predictions.length) {
        return callback(null, { affectedRows: 0 });
    }

    const sql = `
        INSERT INTO ai_detections
        (
            image_id,
            class_id,
            class_name,
            confidence,
            x_min,
            y_min,
            x_max,
            y_max
        )
        VALUES ?
    `;

    const values = predictions.map((prediction) => {
        const [x1, y1, x2, y2] = prediction.box;

        return [
            imageId,
            prediction.class_id,
            prediction.class_name,
            prediction.confidence,
            x1,
            y1,
            x2,
            y2
        ];
    });

    db.query(sql, [values], (err, result) => {
        if (err) {
            return callback(err, null);
        }

        callback(null, result);
    });
};



module.exports = {
    createInspectionModel,
    saveInspectionImageModel,
    saveAIDetectionsModel
};