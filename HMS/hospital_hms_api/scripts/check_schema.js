// Metadata only. No DDL, hospital data, connection details or column values are returned.
const required = {
  users: 'user_id username full_name email email_verified mobile password_hash user_type isactive failed_login_attempts last_login_at created_at',
  refresh_tokens: 'id user_id token is_revoked expires_at device_info ip_address',
  patient_access: 'user_id user_type patient_id',
  patient_registration_guard: 'id',
  billing_entries: 'id billing_id kind amount method request_id recorded_by created_at',
  patients: 'patient_id full_name gender date_of_birth age blood_group mobile alternate_mobile email address_line1 address_line2 city_id pincode marital_status emergency_contact_name emergency_contact_phone emergency_contact_relation allergies chronic_diseases created_by created_at isactive',
  patient_insurance: 'patient_id provider_name policy_number coverage_amount expiry_date created_by',
  departments: 'department_id department_name department_code description department_type hod_id contact_number email floor_number building_block created_by updated_by isactive',
  doctors: 'doctor_id department_id full_name specialization isactive is_deleted is_ipd_available is_opd_available license_number phone_number experience_years qualification profile_image email deleted_at',
  doctor_certifications: 'doctor_id certificate_name',
  doctor_awards: 'doctor_id award_title award_year',
  department_preferences: 'user_id area warning_days show_queue',
  pharmacy_orders: 'id medicine_id supplier quantity unit_cost status batch_id created_by created_at closed_by closed_at',
  pharmacy_dispenses: 'id appointment_id line_number prescribed batch_id quantity unit_price method recorded_by created_at',
  lab_lots: 'id item lot unit expiry quantity reorder_level version',
  lab_movements: 'id lot_id delta balance reason recorded_by created_at',
  lab_equipment: 'id asset_tag name location status service_due version',
  lab_service_events: 'id equipment_id status location service_due note recorded_by created_at',
  patient_preferences: 'user_id default_patient_id appointment_reminders',
  payment_submissions: 'id billing_id submitted_by amount reference_code status submitted_at reviewed_at reviewed_by',
  doctor_accounts: 'user_id doctor_id linked_by linked_at',
  consultations: 'appointment_id author_id version complaint findings diagnosis plan follow_up medicines started_at signed_at signed_name registration withdrawn_at withdrawn_by withdrawal_reason',
  clinical_addenda: 'id appointment_id author_id note created_at',
  clinical_orders: 'testid appointment_id ordered_by reviewed_at reviewed_by',
  doctor_leave: 'id doctor_id requested_by start_date end_date reason status decided_by created_at',
  visit_reviews: 'appointment_id user_id rating feedback created_at',
  doctor_preferences: 'user_id visit_filter',
  doctor_schedules: 'schedule_id doctor_id day_of_week start_time end_time slot_duration break_start break_end max_patients is_opd is_ipd isactive',
  password_resets: 'user_id token_digest expires_at created_at',
  lab_reports: 'testid document uploaded_by created_at',
  medicines: 'medicine_id medicine_name generic_name brand_name dosage_forms composition manufacturer description item_type category_name is_active',
  medicine_batches: 'batch_id medicine_id batch_number manufacture_date expiry_date purchase_price selling_price mrp rack_location gst_percentage discount_percentage quantity_total quantity_available',
  stock_movements: 'id batch_id quantity_delta reason recorded_by created_at',
  appointments: 'slot_minutes appointment_id patient_id doctor_id appointment_date appointment_time appointment_type status reason fees discount',
  wards: 'ward_id ward_name floor_number ward_type isactive',
  rooms: 'room_id ward_id room_number room_type total_beds daily_charge status',
  beds: 'bed_id room_id bed_number bed_type daily_charge status',
  admissions: 'bed_daily_rate admission_id patient_id doctor_id room_id bed_id status admission_date discharge_date admission_type reason attendant_name attendant_phone initial_deposit',
  ipd_treatments: 'admission_id treatment_name treatment_date cost doctor_id notes',
  ipd_services: 'admission_id service_id service_name quantity total_amount service_date doctor_id',
  labtest: 'testid patient_id patientname testcategory testname testdate testtime teststatus priority reportdate reportlink performedby referredby isactive',
  billing: 'deposit_amount id invoice_number patient_id doctor_id appointment_id admission_id bill_date due_date total_amount discount tax_amount net_amount payment_status payment_method notes isactive created_at',
  billing_items: 'id billing_id description quantity unit_price amount',
  settings: 'setting_id setting_key setting_value created_at',
  ots: 'ot_id ot_name location status created_at',
  ot_equipments: 'equipment_id equipment_name ot_id ot_condition status created_at',
  userdetails: 'profile_id user_id city_id gender date_of_birth address institution_name qualification passing_year profile_pic',
  client_details: 'client_id organization_name organization_logo',
  cities: 'city_id city_name country state zipcode isactive',
  complaints: 'complaint_id user_id subject description status',
  contacts: 'contact_id user_id name email mobile subject message status isactive',
  notices: 'notice_id notice_type target_user_type start_at end_at isactive created_by',
  testimonials: 'testimonial_id author_name title message rating display_order isactive'
};

async function checkSchema(db) {
  const [columns] = await db.query(
    `SELECT c.TABLE_NAME AS tbl, c.COLUMN_NAME AS col, c.CHARACTER_MAXIMUM_LENGTH AS len,
            c.NUMERIC_PRECISION AS prec, c.NUMERIC_SCALE AS decimals, c.IS_NULLABLE AS nullable,
            c.EXTRA AS extra, t.ENGINE AS engine
       FROM information_schema.COLUMNS c
       JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME
      WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME IN (?)`, [Object.keys(required)]);
  const problems = [];
  for (const [table, names] of Object.entries(required)) {
    const rows = columns.filter(row => row.tbl === table);
    if (!rows.length) {
      problems.push('Missing table ' + table);
      continue;
    }
    if (rows[0].engine !== 'InnoDB') problems.push('Check transaction support for ' + table);
    for (const name of names.split(' ')) {
      const column = rows.find(row => row.col === name);
      if (!column) problems.push('Missing column ' + table + '.' + name);
      else if (table === 'refresh_tokens' && name === 'token' && !(Number(column.len) >= 64)) problems.push('Refresh digest requires 64 characters');
      else if (table === 'refresh_tokens' && name === 'id' && !column.extra.includes('auto_increment')) problems.push('Session ID must auto-increment');
      else if (table === 'billing' && name === 'invoice_number' && !(Number(column.len) >= 20)) problems.push('Invoice number requires 20 characters');
    }
  }
  for (const [tbl,col] of [['admissions','bed_daily_rate'],['admissions','initial_deposit'],['billing','deposit_amount'],
    ['billing','net_amount'],['billing_entries','amount'],['beds','daily_charge'],['rooms','daily_charge']]) {
    const row = columns.find(r => r.tbl === tbl && r.col === col);
    if (row && (row.prec !== 10 || row.decimals !== 2)) problems.push(tbl + '.' + col + ' requires DECIMAL(10,2)');
    if (row && ['bed_daily_rate','deposit_amount'].includes(col) && row.nullable !== 'YES') problems.push(tbl + '.' + col + ' requires NULL for historical rows');
  }
  const [keys] = await db.query(`SELECT TABLE_NAME AS tbl, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS cols
    FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND NON_UNIQUE=0 AND SUB_PART IS NULL
    GROUP BY TABLE_NAME, INDEX_NAME`);
  for (const [tbl,cols] of [['department_preferences','user_id,area'],['pharmacy_dispenses','appointment_id,line_number'],['lab_lots','item,lot'],['lab_equipment','asset_tag'],['payment_submissions','reference_code'],['doctor_accounts','user_id'],['doctor_accounts','doctor_id'],['consultations','appointment_id'],['clinical_orders','testid'],['visit_reviews','appointment_id'],['password_resets','token_digest'],['medicine_batches','medicine_id,batch_number'],['doctors','license_number'],['billing','invoice_number'],['billing_entries','billing_id,request_id']]) {
    if (!keys.some(key => key.tbl === tbl && key.cols === cols)) problems.push('Missing unique key ' + tbl + '(' + cols + ')');
  }
  return problems;
}

if (require.main === module) {
  const db = require('../src/config/db').promise();
  checkSchema(db).then(problems => {
    if (!problems.length) console.log('Sprint 5 metadata checks passed for', Object.keys(required).length, 'tables.');
    else {
      console.error(problems.join('\n'));
      process.exitCode = 1;
    }
  }).catch(error => {
    console.error('Metadata check failed', error.code || error.name);
    process.exitCode = 1;
  }).finally(() => db.end());
}
module.exports = checkSchema;
