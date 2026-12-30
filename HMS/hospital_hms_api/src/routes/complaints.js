const express = require('express');
const router = express.Router();
const db = require("./../config/db");

// POST http://localhost:4000/complaints/create-complaint
router.post("/create-complaint", async (req, res) => {
    try {
        const {
            user_id,
            client_id,
            subject,
            description,
            attachment
        } = req.body;

        if (!user_id || !subject || !description) {
            return res.status(400).json({
                success: false,
                status: 400,
                message: "Missing required fields"
            });
        }

        const status = 'OPEN';

        const [result] = await db.promise().query(
            `INSERT INTO complaints(
                user_id, 
                client_id, 
                subject, 
                description, 
                status, 
                attachment, 
                created_at
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)`,

            [
                user_id,
                client_id || null,
                subject,
                description,
                status,
                attachment || null,
                new Date()
            ]
        );

        return res.status(200).json({
            success: true,
            status: 200,
            message: "Complaint created successfully",
            complaint_id: result.insertId
        });
    }
    catch(err) { 
        console.error(err);
        return res.status(400).json({
            success: false,
            status: 400,
            message: "Error creating complaint",
            error: err
        });
    }
});

/// GET http://localhost:4000/complaints/getcomplaints?page=1&limit=10&search=abc
router.get("/getcomplaints", async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const search = req.query.search ? req.query.search.trim() : "";

    // search filter
    const searchQuery = `%${search}%`;

    // count with search
    const [countResult] = await db.promise().query(
      `SELECT COUNT(*) AS total 
       FROM complaints
       WHERE subject LIKE ? OR description LIKE ?`,
      [searchQuery, searchQuery]
    );

    const total = Number(countResult[0].total);
    const totalPages = Math.ceil(total / limit);

    // data with search + pagination
    const [complaints] = await db.promise().query(
      `SELECT 
         complaint_id,
         user_id,
         client_id,
         subject,
         description,
         status,
         assigned_to,
         attachment,
         resolution_note,
         created_at,
         updated_at,
         closed_at
       FROM complaints
       WHERE subject LIKE ? OR description LIKE ?
       ORDER BY complaint_id DESC
       LIMIT ? OFFSET ?`,
      [searchQuery, searchQuery, limit, offset]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaints fetched successfully",
      data: complaints,
      pagination: {
        currentPage: page,
        totalPages,
        totalComplaints: total,
        complaintsPerPage: limit,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error fetching complaints",
      error: err,
    });
  }
});

// GET http://localhost:4000/complaints/getcomplaint/:complaint_id
router.get("/getcomplaint/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;

    if (!complaint_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID is required"
      });
    }

    const [rows] = await db.promise().query(
      `SELECT
         complaint_id,
         user_id,
         client_id,
         subject,
         description,
         status,
         assigned_to,
         attachment,
         resolution_note,
         created_at,
         updated_at,
         closed_at
       FROM complaints
       WHERE complaint_id = ?
       LIMIT 1`,
      [complaint_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaint fetched successfully",
      data: rows[0]
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error fetching complaint",
      error: err
    });
  }
});

// PATCH http://localhost:4000/complaints/update-complaint/:complaint_id
router.patch("/update-complaint/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;
    const { subject, description, attachment } = req.body;

    if (!complaint_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID is required"
      });
    }

    if (!subject && !description && !attachment) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Nothing to update"
      });
    }

    const [existing] = await db.promise().query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    await db.promise().query(
      `UPDATE complaints
       SET subject = COALESCE(?, subject),
           description = COALESCE(?, description),
           attachment = COALESCE(?, attachment),
           updated_at = ?
       WHERE complaint_id = ?`,
      [
        subject || null,
        description || null,
        attachment || null,
        new Date(),
        complaint_id
      ]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaint updated successfully"
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error updating complaint",
      error: err
    });
  }
});

// PATCH http://localhost:4000/complaints/update-status/:complaint_id
router.patch("/update-status/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;
    const { status } = req.body;

    if (!complaint_id || !status) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID and status are required"
      });
    }

    const allowedStatuses = ["OPEN", "IN_PROGRESS", "CLOSED","RESOLVED","REJECTED"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Invalid status value"
      });
    }

    const [existing] = await db.promise().query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    let closedAt = null;
    if (status === "CLOSED") {
      closedAt = new Date();
    }

    await db.promise().query(
      `UPDATE complaints
       SET status = ?, closed_at = ?, updated_at = ?
       WHERE complaint_id = ?`,
      [status, closedAt, new Date(), complaint_id]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaint status updated successfully"
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error updating complaint status",
      error: err
    });
  }
});

// PATCH http://localhost:4000/complaints/update-resolution_note/:complaint_id
router.patch("/update-resolution_note/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;
    const { resolution_note } = req.body;

    if (!complaint_id || !resolution_note) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID and resolution note are required"
      });
    }

    const [existing] = await db.promise().query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    await db.promise().query(
      `UPDATE complaints
       SET resolution_note = ?, updated_at = ?
       WHERE complaint_id = ?`,
      [resolution_note, new Date(), complaint_id]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Resolution note updated successfully"
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error updating resolution note",
      error: err
    });
  }
});

// PATCH http://localhost:4000/complaints/assigned_to/:complaint_id
router.patch("/assigned_to/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;
    const { assigned_to } = req.body;

    if (!complaint_id || !assigned_to) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID and assigned_to are required"
      });
    }

    const [existing] = await db.promise().query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    await db.promise().query(
      `UPDATE complaints
       SET assigned_to = ?, updated_at = ?
       WHERE complaint_id = ?`,
      [assigned_to, new Date(), complaint_id]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaint assigned successfully"
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error assigning complaint",
      error: err
    });
  }
});

// DELETE http://localhost:4000/complaints/delete-complaints/:complaint_id
router.delete("/delete-complaints/:complaint_id", async (req, res) => {
  try {
    const { complaint_id } = req.params;

    if (!complaint_id) {
      return res.status(400).json({
        success: false,
        status: 400,
        message: "Complaint ID is required"
      });
    }

    const [existing] = await db.promise().query(
      "SELECT complaint_id FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        status: 404,
        message: "Complaint not found"
      });
    }

    await db.promise().query(
      "DELETE FROM complaints WHERE complaint_id = ?",
      [complaint_id]
    );

    return res.status(200).json({
      success: true,
      status: 200,
      message: "Complaint deleted successfully"
    });

  } 
  catch (err) {
    console.error(err);
    return res.status(400).json({
      success: false,
      status: 400,
      message: "Error deleting complaint",
      error: err
    });
  }
});





module.exports = router;