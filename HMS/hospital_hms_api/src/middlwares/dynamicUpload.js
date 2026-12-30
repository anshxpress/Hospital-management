const multer = require("multer");
const fs = require("fs");
const path = require("path");

/**
 * Dynamic file upload middleware
 */
const dynamicUpload = ({
        basePath = "uploads",
        fieldName = "file",
        maxSizeMB = 10,
        preserveOriginalName = true, // <-- NEW
} = {}) => {
        const storage = multer.diskStorage({
                destination: (req, file, cb) => {
                        /**
                         * Folder priority:
                         * 1. req.body.folder
                         * 2. req.query.folder
                         * 3. basePath
                         */
                        const subFolder = req.body.folder || req.query.folder || "";
                        const uploadPath = path.join(basePath, subFolder);

                        // Create folder if not exists
                        fs.mkdirSync(uploadPath, { recursive: true });

                        cb(null, uploadPath);
                },

                filename: (req, file, cb) => {
                        // Sanitize original file name
                        const safeOriginalName = file.originalname
                                .replace(/\s+/g, "_")
                                .replace(/[^a-zA-Z0-9._-]/g, "");

                        if (preserveOriginalName) {
                                cb(null, safeOriginalName);
                        } else {
                                const uniqueName =
                                        Date.now() +
                                        "-" +
                                        Math.round(Math.random() * 1e9) +
                                        path.extname(file.originalname);
                                cb(null, uniqueName);
                        }
                },
        });

        return multer({
                storage,
                limits: {
                        fileSize: maxSizeMB * 1024 * 1024,
                },
                fileFilter: (req, file, cb) => {
                        // Accept all file types
                        cb(null, true);
                },
        }).single(fieldName);
};

module.exports = dynamicUpload;
