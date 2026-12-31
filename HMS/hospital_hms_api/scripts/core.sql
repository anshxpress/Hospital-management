-- MySQL 8 baseline for new, empty Phase 1 development databases only.
-- Existing installations need a schema comparison, not a fresh baseline.
CREATE TABLE users (
 user_id INT AUTO_INCREMENT PRIMARY KEY, username VARCHAR(150) UNIQUE NOT NULL,
 full_name VARCHAR(150), email VARCHAR(254) UNIQUE, mobile VARCHAR(30), password_hash VARCHAR(255),
 email_verified TINYINT DEFAULT 0, mobile_verified TINYINT DEFAULT 0, last_login_user_img VARCHAR(255),
 user_type VARCHAR(30) NOT NULL, client_id INT, isactive TINYINT DEFAULT 1, last_login_at DATETIME,
 failed_login_attempts INT DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE refresh_tokens (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, token CHAR(64) UNIQUE NOT NULL,
 is_revoked TINYINT DEFAULT 0, expires_at DATETIME NOT NULL, ip_address VARCHAR(64), device_info VARCHAR(255),
 FOREIGN KEY (user_id) REFERENCES users(user_id)
) ENGINE=InnoDB;
CREATE TABLE patients (
 patient_id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(150) NOT NULL, gender VARCHAR(20),
 date_of_birth DATE, age INT, blood_group VARCHAR(10), mobile VARCHAR(30) NOT NULL, alternate_mobile VARCHAR(30),
 email VARCHAR(254), address_line1 VARCHAR(200), address_line2 VARCHAR(200), city_id INT, pincode VARCHAR(20),
 marital_status VARCHAR(30), emergency_contact_name VARCHAR(150), emergency_contact_phone VARCHAR(30),
 emergency_contact_relation VARCHAR(50), allergies TEXT, chronic_diseases TEXT, created_by INT,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, isactive TINYINT DEFAULT 1,
 INDEX registration (full_name,mobile,date_of_birth)
) ENGINE=InnoDB;
CREATE TABLE patient_insurance (
 insurance_id INT AUTO_INCREMENT PRIMARY KEY, patient_id INT NOT NULL, provider_name VARCHAR(150),
 policy_number VARCHAR(150), coverage_amount DECIMAL(12,2), expiry_date DATE, created_by INT,
 FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
) ENGINE=InnoDB;
CREATE TABLE departments (
 department_id INT AUTO_INCREMENT PRIMARY KEY, department_name VARCHAR(150) UNIQUE, department_code VARCHAR(60),
 description TEXT, department_type VARCHAR(80), hod_id INT, contact_number VARCHAR(30), email VARCHAR(254),
 floor_number VARCHAR(30), building_block VARCHAR(60), created_by VARCHAR(100), updated_by VARCHAR(100),
 isactive TINYINT DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE doctors (
 doctor_id INT AUTO_INCREMENT PRIMARY KEY, full_name VARCHAR(150) NOT NULL, department_id INT, specialization VARCHAR(100),
 email VARCHAR(254), phone_number VARCHAR(30), license_number VARCHAR(100) UNIQUE, experience_years INT,
 qualification VARCHAR(100), profile_image TEXT, isactive TINYINT DEFAULT 1, is_deleted TINYINT DEFAULT 0,
 deleted_at DATETIME, is_opd_available TINYINT DEFAULT 1, is_ipd_available TINYINT DEFAULT 1,
 FOREIGN KEY (department_id) REFERENCES departments(department_id)
) ENGINE=InnoDB;
CREATE TABLE doctor_awards (doctor_id INT, award_title VARCHAR(255), award_year VARCHAR(30), FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id));
CREATE TABLE doctor_certifications (doctor_id INT, certificate_name VARCHAR(255), FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id));
CREATE TABLE doctor_schedules (
 schedule_id INT AUTO_INCREMENT PRIMARY KEY, doctor_id INT, day_of_week VARCHAR(12), start_time TIME, end_time TIME,
 break_start TIME, break_end TIME, slot_duration INT, max_patients INT, is_opd TINYINT DEFAULT 1, is_ipd TINYINT DEFAULT 0,
 isactive TINYINT DEFAULT 1, FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id)
) ENGINE=InnoDB;
CREATE TABLE appointments (
 appointment_id INT AUTO_INCREMENT PRIMARY KEY, patient_id INT NOT NULL, doctor_id INT NOT NULL,
 appointment_date DATE NOT NULL, appointment_time TIME NOT NULL, status VARCHAR(30), reason TEXT,
 appointment_type VARCHAR(40) DEFAULT 'General', fees DECIMAL(10,2) DEFAULT 0, discount DECIMAL(10,2) DEFAULT 0,
 FOREIGN KEY (patient_id) REFERENCES patients(patient_id), FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id),
 INDEX schedule_lookup (doctor_id,appointment_date,appointment_time)
) ENGINE=InnoDB;
CREATE TABLE wards (
 ward_id INT AUTO_INCREMENT PRIMARY KEY, ward_name VARCHAR(150), ward_type VARCHAR(100), floor_number INT, isactive TINYINT DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE rooms (
 room_id INT AUTO_INCREMENT PRIMARY KEY, ward_id INT, room_number VARCHAR(50), room_type VARCHAR(50),
 total_beds INT, daily_charge DECIMAL(10,2), status VARCHAR(30), FOREIGN KEY (ward_id) REFERENCES wards(ward_id)
) ENGINE=InnoDB;
CREATE TABLE beds (
 bed_id INT AUTO_INCREMENT PRIMARY KEY, room_id INT, bed_number VARCHAR(50), bed_type VARCHAR(50),
 daily_charge DECIMAL(10,2), status VARCHAR(30), UNIQUE (room_id,bed_number), FOREIGN KEY (room_id) REFERENCES rooms(room_id)
) ENGINE=InnoDB;
CREATE TABLE admissions (
 admission_id INT AUTO_INCREMENT PRIMARY KEY, patient_id INT, doctor_id INT, room_id INT, bed_id INT,
 admission_date DATETIME, discharge_date DATETIME, admission_type VARCHAR(50), reason TEXT, status VARCHAR(30),
 attendant_name VARCHAR(150), attendant_phone VARCHAR(30), initial_deposit DECIMAL(10,2),
 FOREIGN KEY (patient_id) REFERENCES patients(patient_id), FOREIGN KEY (doctor_id) REFERENCES doctors(doctor_id),
 FOREIGN KEY (room_id) REFERENCES rooms(room_id), FOREIGN KEY (bed_id) REFERENCES beds(bed_id), INDEX active_stay(patient_id,status)
) ENGINE=InnoDB;
CREATE TABLE ipd_treatments (
 treatment_id INT AUTO_INCREMENT PRIMARY KEY, admission_id INT, doctor_id INT, treatment_name VARCHAR(150),
 treatment_date DATE, cost DECIMAL(10,2), notes TEXT, FOREIGN KEY (admission_id) REFERENCES admissions(admission_id)
) ENGINE=InnoDB;
CREATE TABLE ipd_services (
 id INT AUTO_INCREMENT PRIMARY KEY, admission_id INT, doctor_id INT, service_id INT, service_name VARCHAR(150),
 service_date DATE, quantity INT, total_amount DECIMAL(10,2), FOREIGN KEY (admission_id) REFERENCES admissions(admission_id)
) ENGINE=InnoDB;
CREATE TABLE labtest (
 testid INT AUTO_INCREMENT PRIMARY KEY, patient_id INT, patientname VARCHAR(150), testname VARCHAR(150),
 testcategory VARCHAR(150), priority VARCHAR(30), testdate DATE, testtime TIME, reportlink TEXT,
 referredby VARCHAR(150), performedby VARCHAR(150), reportdate DATE, collectiondate DATE, teststatus INT, isactive TINYINT DEFAULT 1,
 FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
) ENGINE=InnoDB;
CREATE TABLE settings (setting_id INT AUTO_INCREMENT PRIMARY KEY, setting_key VARCHAR(120) UNIQUE, setting_value TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP);

-- Auxiliary tables referenced by the existing Express routers.
CREATE TABLE cities (
 city_id INT AUTO_INCREMENT PRIMARY KEY, city_name VARCHAR(150), state VARCHAR(100), country VARCHAR(100),
 zipcode VARCHAR(20), isactive TINYINT DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE client_details (
 client_id INT AUTO_INCREMENT PRIMARY KEY, organization_name VARCHAR(200), organization_logo TEXT
) ENGINE=InnoDB;
CREATE TABLE userdetails (
 profile_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT UNIQUE, gender VARCHAR(30), date_of_birth DATE,
 address TEXT, city_id INT, institution_name VARCHAR(200), qualification VARCHAR(150), passing_year INT,
 profile_pic TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 FOREIGN KEY (user_id) REFERENCES users(user_id), FOREIGN KEY (city_id) REFERENCES cities(city_id)
) ENGINE=InnoDB;
CREATE TABLE contacts (
 contact_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, name VARCHAR(150), email VARCHAR(254), mobile VARCHAR(30),
 subject VARCHAR(255), message TEXT, status VARCHAR(30), isactive TINYINT DEFAULT 1,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE complaints (
 complaint_id INT AUTO_INCREMENT PRIMARY KEY, user_id INT, client_id INT, subject VARCHAR(255), description TEXT,
 status VARCHAR(40), assigned_to INT, attachment TEXT, resolution_note TEXT, closed_at DATETIME,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
CREATE TABLE notices (
 notice_id INT AUTO_INCREMENT PRIMARY KEY, notice_type VARCHAR(40), target_user_type VARCHAR(40),
 client_id INT, start_at DATETIME, end_at DATETIME, created_by INT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 isactive TINYINT DEFAULT 1
) ENGINE=InnoDB;
CREATE TABLE testimonials (
 testimonial_id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(255), author_company VARCHAR(150),
 author_designation VARCHAR(150), author_image TEXT, author_name VARCHAR(150), message TEXT, rating DECIMAL(3,1),
 display_order INT, isactive TINYINT DEFAULT 1, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;
