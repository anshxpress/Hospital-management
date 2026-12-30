const express = require("express");
const router = express.Router();
const db = require("../config/db");


// POST  http://localhost:4000/profile/create-profile
router.post("/create-profile", async (req, res) => {
    try {

        const {
            user_id,
            gender,
            date_of_birth,
            address,
            city_id,
            institution_name,
            qualification,
            passing_year,
            profile_pic
        } = req.body;

        if (!user_id) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "user_id is required"
            });
        }

        const [existing] = await db.promise().query(
            "SELECT profile_id FROM userdetails WHERE user_id = ?",
            [user_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                status: 409,
                message: "Profile already exists"
            });
        }

        const [result] = await db.promise().query(
            `INSERT INTO userdetails 
            (user_id, gender, date_of_birth, address, city_id, institution_name, qualification, passing_year, profile_pic, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
            [
                user_id,
                gender || null,
                date_of_birth || null,
                address || null,
                city_id || null,
                institution_name || null,
                qualification || null,
                passing_year || null,
                profile_pic || null
            ]
        );

        return res.status(200).json({
            success: true,
            status: 200,
            message: "Profile created successfully",
            profile_id: result.insertId
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            status: 500,
            message: "Error creating profile",
            error: err
        });
    }
});



// PATCH  http://localhost:4000/profile/update-profile/:user_id
router.patch("/update-profile/:user_id", async (req, res) => {
    try {
        const { user_id } = req.params;

        const {
            gender,
            date_of_birth,
            address,
            city_id,
            institution_name,
            qualification,
            passing_year,
            profile_pic
        } = req.body;

        const [result] = await db.promise().query(
            `UPDATE userdetails 
       SET gender = ?, 
           date_of_birth = ?, 
           address = ?, 
           city_id = ?, 
           institution_name = ?, 
           qualification = ?, 
           passing_year = ?, 
           profile_pic = ?, 
           updated_at = NOW()
       WHERE user_id = ?`,
            [
                gender || null,
                date_of_birth || null,
                address || null,
                city_id || null,
                institution_name || null,
                qualification || null,
                passing_year || null,
                profile_pic || null,
                user_id
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        return res.status(200).json({
            success: true,
            status: 200,
            message: "Profile updated successfully"
        });

    } catch (err) {
        console.error(err);
        return res.status(500).json({
            success: false,
            status: 500,
            message: "Error updating profile",
            error: err
        });
    }
});


// GET http://localhost:4000/profile/getprofile/:user_id
router.get("/getprofile/:user_id", async (req, res) => {
  try {
    const { user_id } = req.params;

    const [rows] = await db.promise().query(
      `SELECT 
         user_id,
         gender,
         date_of_birth,
         address,
         city_id,
         institution_name,
         qualification,
         passing_year,
         profile_pic
       FROM userdetails
       WHERE user_id = ?`,
      [user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Profile not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully",
      data: rows[0]
    });

  } catch (err) {
    console.error(err);
    return res.status(500).json({
      success: false,
      message: "Error fetching profile",
      error: err
    });
  }
});




module.exports = router;
