const fs = require("fs");
const csv = require("csv-parser");
const XLSX = require("xlsx");
const path = require("path");

module.exports = function readBulkUserFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();

        return new Promise((resolve, reject) => {
                if (ext === ".csv") {
                        const results = [];
                        fs.createReadStream(filePath)
                                .pipe(csv())
                                .on("data", (data) => results.push(data))
                                .on("end", () => resolve(results))
                                .on("error", reject);
                } else if (ext === ".xlsx") {
                        const workbook = XLSX.readFile(filePath);
                        const sheetName = workbook.SheetNames[0];
                        const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
                        resolve(data);
                } else {
                        reject(new Error("Unsupported file format"));
                }
        });
};
