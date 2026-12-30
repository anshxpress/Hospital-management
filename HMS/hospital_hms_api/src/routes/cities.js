const express = require("express");
const router = express.Router();
const db = require("./../config/db");

/*
-------------------------------------------------
POST : cities/create-city
-------------------------------------------------
*/
// Utility function to generate city_id
function generateCityId(cityName) {
  return cityName.substring(0, 3).toUpperCase() + Math.floor(Math.random() * 10000000000);
}


router.post("/create-city", async (req, res, next) => 
 {
  try {
    const { city_name, state, country = "India", zipcode } = req.body;

     if (!city_name || typeof city_name !== "string" || city_name.trim() === "") {
      return next(new Error("City name must be a valid string"));
    }
    if (!state || state.trim() === "") {
      return res.status(400).json({ success: false, message: "State is required" });
    }

    const [existingCity] = await db.promise().query(
      "SELECT city_id FROM cities WHERE city_name = ? AND isactive = 1",
      [city_name]
    );

    if (existingCity.length > 0) {
      return res.status(409).json({ success: false, message: "City already exists" });
    }

    const safeZipcode = zipcode && zipcode.trim() !== "" ? zipcode : null;

    // Generate custom city_id
    const cityId = generateCityId(city_name);

    await db.promise().query(
      `INSERT INTO cities
       (city_id, city_name, state, country, zipcode, isactive, created_at)
       VALUES (?, ?, ?, ?, ?, 1, NOW())`,
      [cityId, city_name, state, country, safeZipcode]
    );

    res.status(200).json({
      success: true,
      message: "City created successfully",
      city_id: cityId,
    });
  } catch (err) {
  next(err);
}

});



/*
-------------------------------------------------
PATCH : cities/update-city/:city_id
(FIXED: updated_at + city hiding issue)
-------------------------------------------------
*/
router.patch("/update-city/:city_id", async (req, res, next) => 
{
  try {
    const { city_id } = req.params;
    const { city_name, state, country, zipcode } = req.body;

    if (!city_name) {
      return res.status(400).json({
        success: false,
        message: "City name is required",
      });
    }

    const [existingCity] = await db.promise().query(
      "SELECT city_id FROM cities WHERE city_id = ?",
      [city_id]
    );

    if (existingCity.length === 0) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    await db.promise().query(
      `UPDATE cities
       SET city_name = ?,
           state = ?,
           country = ?,
           zipcode = ?,
           updated_at = NOW()
       WHERE city_id = ?`,
      [city_name, state, country, zipcode, city_id]
    );

    res.status(200).json({
      success: true,
      message: "City updated successfully",
    });
  } catch (err) {
  next(err);
}

});

/*
-------------------------------------------------
PUT : cities/update-status/:city_id
-------------------------------------------------
*/
router.put("/update-status/:city_id", async (req, res, next) => {

  try {
    const { city_id } = req.params;
    const { isactive } = req.body;

    if (!city_id || isactive === undefined) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "City ID and isactive are required",
      });
    }

    const [result] = await db.promise().query(
      `UPDATE cities 
       SET isactive = ?, updated_at = NOW()
       WHERE city_id = ?`,
      [isactive, city_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "City not found",
      });
    }

    res.status(200).json({
      success: true,
      status: 200,
      message: "City status updated successfully",
    });
  } catch (err) {
  next(err);
}

});


/*
-------------------------------------------------
GET : cities/getcities?page=&limit=&q=
-------------------------------------------------
*/
router.get("/getcities", async (req, res, next) => {

  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // 🔍 Search term
    const q = req.query.q ? `%${req.query.q}%` : null;

    // 🔢 Count total records (with search)
    const [countResult] = await db.promise().query(
      `
      SELECT COUNT(*) AS total
      FROM cities
      WHERE isactive != 0
      ${
        q
          ? "AND (city_name LIKE ? OR state LIKE ? OR country LIKE ? OR zipcode LIKE ?)"
          : ""
      }
      `,
      q ? [q, q, q, q] : []
    );

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / limit);

    // 📄 Fetch paginated records (with search)
    const [cities] = await db.promise().query(
      `
      SELECT
        city_id,
        city_name,
        state,
        country,
        zipcode,
        isactive,
        created_at,
        updated_at
      FROM cities
      WHERE isactive != 0
      ${
        q
          ? "AND (city_name LIKE ? OR state LIKE ? OR country LIKE ? OR zipcode LIKE ?)"
          : ""
      }
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
      `,
      q ? [q, q, q, q, limit, offset] : [limit, offset]
    );

    res.status(200).json({
      success: true,
      status: 200,
      message: "Cities fetched successfully",
      data: cities,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords: total,
        recordPerPage: limit,
      },
    });
 } catch (err) {
  next(err);
}

});


/*
-------------------------------------------------
PATCH : cities/deactivatecity/:city_id
-------------------------------------------------
*/
router.patch("/deactivatecity/:city_id", async (req, res, next) => {

  try {
    const { city_id } = req.params;

    const [result] = await db.promise().query(
      `UPDATE cities
       SET isactive = 0,
           updated_at = NOW()
       WHERE city_id = ?`,
      [city_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "City deactivated successfully",
    });
} catch (err) {
  next(err);
}

});



/*
-------------------------------------------------
DELETE : cities/removecity/:city_id
-------------------------------------------------
*/
router.delete("/removecity/:city_id", async (req, res, next) => {

  try {
    const { city_id } = req.params;

    const [result] = await db.promise().query(
      "DELETE FROM cities WHERE city_id = ?",
      [city_id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "City not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "City deleted successfully",
    });
 } catch (err) {
  next(err);
}

});

module.exports = router;
