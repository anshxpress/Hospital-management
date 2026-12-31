const db = require("../config/db");

function registration(value) {
    if (typeof value !== 'string') return null;
    const normalized = value.trim().toUpperCase();
    if (!/^[A-Z0-9][A-Z0-9./ -]{0,99}$/.test(normalized) ||
        !/\d/.test(normalized) || /^LIC-\d{13}-\d+$/.test(normalized)) return null;
    return normalized;
}

// Get all doctors
const getAllDoctors = async (req, res) => {
    try {
        const [doctors] = await db.promise().query(`
            SELECT d.*, dept.department_name,
              (SELECT ROUND(AVG(r.rating),1) FROM visit_reviews r JOIN appointments v USING(appointment_id)
                 WHERE v.doctor_id=d.doctor_id) AS average_rating,
              (SELECT COUNT(DISTINCT a.patient_id) FROM appointments a WHERE a.doctor_id=d.doctor_id AND a.status='Completed') AS patient_count
            FROM doctors d 
            LEFT JOIN departments dept ON d.department_id = dept.department_id 
            WHERE d.is_deleted = 0
        `);
        const [awards] = await db.promise().query("SELECT * FROM doctor_awards");
        const [certifications] = await db.promise().query("SELECT * FROM doctor_certifications");
        
        const formattedDoctors = doctors.map(doc => {
            const docAwards = awards.filter(a => a.doctor_id === doc.doctor_id).map(a => ({ title: a.award_title, year: a.award_year || 'Unknown' }));
            const docCerts = certifications.filter(c => c.doctor_id === doc.doctor_id).map(c => c.certificate_name);
            
            return {
                id: `DOC-${String(doc.doctor_id).padStart(3, '0')}`,
                name: doc.full_name,
                specialization: doc.specialization,
                department: doc.department_name || doc.department_id?.toString() || 'General',
                avatar: doc.profile_image || 'default-doctor.jpg',
                rating: Number(doc.average_rating || 0),
                totalPatients: doc.patient_count,
                available: doc.isactive === 1 && doc.is_opd_available === 1,
                email: doc.email,
                phone: doc.phone_number,
                experience: doc.experience_years,
                licenseNumber: registration(doc.license_number),
                degree: doc.qualification,
                certifications: docCerts,
                awards: docAwards
            };
        });

        res.status(200).json({
            success: true,
            status: 200,
            message: "Doctors retrieved successfully",
            data: formattedDoctors
        });
    } catch (err) {
        console.error("Error fetching doctors:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch doctors",
            error: err.message
        });
    }
};

// Get doctor by ID
const getDoctorById = async (req, res) => {
    try {
        const { id } = req.params;
        const dbId = parseInt(id.replace(/^DOC-0*/i, ''), 10) || parseInt(id, 10) || id;

        const [rows] = await db.promise().query(`
            SELECT d.*, dept.department_name,
              (SELECT ROUND(AVG(r.rating),1) FROM visit_reviews r JOIN appointments v USING(appointment_id)
                 WHERE v.doctor_id=d.doctor_id) AS average_rating,
              (SELECT COUNT(DISTINCT a.patient_id) FROM appointments a WHERE a.doctor_id=d.doctor_id AND a.status='Completed') AS patient_count
            FROM doctors d 
            LEFT JOIN departments dept ON d.department_id = dept.department_id 
            WHERE d.doctor_id = ? AND d.is_deleted = 0
        `, [dbId]);

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Doctor not found"
            });
        }

        const [awards] = await db.promise().query("SELECT award_title, award_year FROM doctor_awards WHERE doctor_id = ?", [dbId]);
        const [certs] = await db.promise().query("SELECT certificate_name FROM doctor_certifications WHERE doctor_id = ?", [dbId]);

        const doc = rows[0];
        const formattedDoctor = {
            id: `DOC-${String(doc.doctor_id).padStart(3, '0')}`,
            name: doc.full_name,
            specialization: doc.specialization,
            department: doc.department_name || doc.department_id?.toString() || 'General',
            avatar: doc.profile_image || 'default-doctor.jpg',
            rating: Number(doc.average_rating || 0),
            totalPatients: doc.patient_count,
            available: doc.isactive === 1 && doc.is_opd_available === 1,
            email: doc.email,
            phone: doc.phone_number,
            experience: doc.experience_years,
            licenseNumber: registration(doc.license_number),
            degree: doc.qualification,
            certifications: certs.map(c => c.certificate_name),
            awards: awards.map(a => ({ title: a.award_title, year: a.award_year || 'Unknown' }))
        };

        res.status(200).json({
            success: true,
            status: 200,
            message: "Doctor retrieved successfully",
            data: formattedDoctor
        });
    } catch (err) {
        console.error("Error fetching doctor:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to fetch doctor",
            error: err.message
        });
    }
};

// Create a new doctor
const createDoctor = async (req, res) => {
    const licenseNumber = registration(req.body.licenseNumber);
    if (!licenseNumber) return res.status(400).json({ message: 'Enter the registration number issued to the doctor, including its digits.' });
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const doctorData = req.body;

        let departmentId = null;
        if (doctorData.department) {
            const [deptRows] = await connection.query("SELECT department_id FROM departments WHERE department_name = ?", [doctorData.department]);
            if (!deptRows.length) {
                await connection.rollback();
                return res.status(400).json({ message: 'Unknown department' });
            }
            if (deptRows.length > 0) {
                departmentId = deptRows[0].department_id;
            }
        }

        const dbData = {
            full_name: doctorData.name,
            specialization: doctorData.specialization,
            email: doctorData.email,
            phone_number: doctorData.phone,
            experience_years: doctorData.experience || 0,
            qualification: doctorData.degree || null,
            profile_image: doctorData.avatar || null,
            department_id: departmentId,
            is_opd_available: doctorData.available === false ? 0 : 1,
            license_number: licenseNumber
        };

        const keys = Object.keys(dbData);
        const values = Object.values(dbData);
        const placeholders = keys.map(() => "?").join(", ");
        const query = `INSERT INTO doctors (${keys.join(", ")}) VALUES (${placeholders})`;

        const [result] = await connection.query(query, values);
        const newDbId = result.insertId;

        // Insert Awards
        if (doctorData.awards && doctorData.awards.length > 0) {
            const awardValues = doctorData.awards.map(a => [newDbId, a.title, a.year || null]);
            await connection.query("INSERT INTO doctor_awards (doctor_id, award_title, award_year) VALUES ?", [awardValues]);
        }
        
        // Insert Certifications
        if (doctorData.certifications && doctorData.certifications.length > 0) {
            const certValues = doctorData.certifications.map(c => [newDbId, c]);
            await connection.query("INSERT INTO doctor_certifications (doctor_id, certificate_name) VALUES ?", [certValues]);
        }

        await connection.commit();
        res.status(201).json({
            success: true,
            status: 201,
            message: "Doctor created successfully",
            data: { id: `DOC-${String(newDbId).padStart(3, '0')}`, ...doctorData, licenseNumber }
        });
    } catch (err) {
        await connection.rollback();
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Doctor registration number already in use' });
        console.error("Error creating doctor:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to create doctor",
            error: err.message
        });
    } finally {
        connection.release();
    }
};

// Update a doctor
const updateDoctor = async (req, res) => {
    const connection = await db.promise().getConnection();
    try {
        await connection.beginTransaction();
        const { id } = req.params;
        const dbId = parseInt(id.replace(/^DOC-0*/i, ''), 10) || parseInt(id, 10) || id;
        const updateData = req.body;

        const dbData = {};
        if (updateData.licenseNumber !== undefined) {
            dbData.license_number = registration(updateData.licenseNumber);
            if (!dbData.license_number) {
                await connection.rollback();
                return res.status(400).json({ message: 'Enter a valid registration number including its digits.' });
            }
        }
        if (updateData.name) dbData.full_name = updateData.name;
        if (updateData.specialization) dbData.specialization = updateData.specialization;
        if (updateData.email) dbData.email = updateData.email;
        if (updateData.phone) dbData.phone_number = updateData.phone;
        if (updateData.experience) dbData.experience_years = updateData.experience;
        if (updateData.degree) dbData.qualification = updateData.degree;
        if (updateData.avatar) dbData.profile_image = updateData.avatar;
        if (updateData.available !== undefined) dbData.is_opd_available = updateData.available ? 1 : 0;

        if (updateData.department) {
            const [deptRows] = await connection.query("SELECT department_id FROM departments WHERE department_name = ?", [updateData.department]);
            if (deptRows.length > 0) {
                dbData.department_id = deptRows[0].department_id;
            }
        }

        const keys = Object.keys(dbData);
        const values = Object.values(dbData);
        
        if (keys.length > 0) {
            const setClause = keys.map(key => `${key} = ?`).join(", ");
            const query = `UPDATE doctors SET ${setClause} WHERE doctor_id = ?`;
            await connection.query(query, [...values, dbId]);
        }

        // Handle Awards (Replace all)
        if (updateData.awards) {
            await connection.query("DELETE FROM doctor_awards WHERE doctor_id = ?", [dbId]);
            if (updateData.awards.length > 0) {
                const awardValues = updateData.awards.map(a => [dbId, a.title, a.year || null]);
                await connection.query("INSERT INTO doctor_awards (doctor_id, award_title, award_year) VALUES ?", [awardValues]);
            }
        }
        
        // Handle Certifications (Replace all)
        if (updateData.certifications) {
            await connection.query("DELETE FROM doctor_certifications WHERE doctor_id = ?", [dbId]);
            if (updateData.certifications.length > 0) {
                const certValues = updateData.certifications.map(c => [dbId, typeof c === 'string' ? c : c.name || 'Cert']);
                await connection.query("INSERT INTO doctor_certifications (doctor_id, certificate_name) VALUES ?", [certValues]);
            }
        }

        await connection.commit();
        res.status(200).json({
            success: true,
            status: 200,
            message: "Doctor updated successfully"
        });
    } catch (err) {
        await connection.rollback();
        if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ message: 'Doctor registration number already in use' });
        console.error("Error updating doctor:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to update doctor",
            error: err.message
        });
    } finally {
        connection.release();
    }
};

// Delete a doctor (Soft delete)
const deleteDoctor = async (req, res) => {
    try {
        const { id } = req.params;
        const dbId = parseInt(id.replace(/^DOC-0*/i, ''), 10) || parseInt(id, 10) || id;
        
        const [result] = await db.promise().query("UPDATE doctors SET is_deleted = 1, deleted_at = CURRENT_TIMESTAMP WHERE doctor_id = ?", [dbId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                status: 404,
                message: "Doctor not found"
            });
        }

        res.status(200).json({
            success: true,
            status: 200,
            message: "Doctor deleted successfully"
        });
    } catch (err) {
        console.error("Error deleting doctor:", err);
        res.status(500).json({
            success: false,
            status: 500,
            message: "Failed to delete doctor",
            error: err.message
        });
    }
};

module.exports = {
    getAllDoctors,
    getDoctorById,
    createDoctor,
    updateDoctor,
    deleteDoctor
};
