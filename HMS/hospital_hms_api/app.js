const express = require("express");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config({ path: ".env" });
var bodyParser = require("body-parser");
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
const db = require("./src/config/db");
app.use(express.json());
app.use(cors({
        origin: ["http://localhost:5173"], // frontend URL
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
        credentials: true
}));
app.options("*", cors());
app.use("/uploads", express.static("uploads"));
app.get("/", (req, res) => {
        try {
                console.log("hospital_hms 2.0 API is running.........");
                res.send("<h1>hospital_hms 2.0 API is running.........</h1>");
        } catch (err) {
                console.error(err);
        }
});
// app.use((req, res, next) => {
//   console.log(`${req.method} ${req.url} - ${new Date().toISOString()}`);
//   next();
// });


const authRoute = require("./src/routes/authRoutes");
app.use("/auth", authRoute);
const userDetailsRoute = require("./src/routes/userdetails");
app.use("/profile", userDetailsRoute);
const usersRoute = require("./src/routes/users");
app.use("/users", usersRoute);
const citiesRoute = require("./src/routes/cities");
app.use("/cities", citiesRoute);
const noticeRoute = require("./src/routes/notice");
app.use("/notice", noticeRoute);

const complaintsRoute = require('./src/routes/complaints');
app.use('/complaints', complaintsRoute);
const testimonialRoute = require("./src/routes/testimonial");
app.use("/testimonial", testimonialRoute);

const settingsRoutes = require("./src/routes/settings");
app.use("/settings", settingsRoutes);

const adminDoctorsRoute = require("./src/routes/admindoctors");
app.use("/api/admindoctors", adminDoctorsRoute);

const patientRoutes = require("./src/routes/patientRoutes");
app.use("/api/patients", patientRoutes);

const appointmentRoutes = require("./src/routes/appointmentRoutes");
app.use("/api/appointments", appointmentRoutes);

const billingRoutes = require("./src/routes/billingRoutes");
app.use("/api/billing", billingRoutes);


const contactsRoute = require("./src/routes/contacts");
app.use("/contacts", contactsRoute);

const labTestRoutes = require("./src/routes/labTest");
app.use("/labtest", labTestRoutes);

const ipdRoutes = require("./src/routes/ipdRoutes");
app.use("/api/ipd", ipdRoutes);

const patientsRoute = require("./src/routes/patients");
app.use("/patients", patientsRoute);

const insuranceRoute = require("./src/routes/insurance");
app.use("/insurance", insuranceRoute);

const errorHandler = require("./src/middlwares/errorHandler");
app.use(errorHandler);
const departmentRoutes = require("./src/routes/departmentRoutes");
app.use("/api/departments", departmentRoutes);

const doctorSchedules = require("./src/routes/doctorSchedules");
app.use("/api/schedules", doctorSchedules);

const otRoutes = require("./src/routes/otRoutes");
app.use("/ots", otRoutes);

const otEquipmentRoutes = require("./src/routes/otEquipmentRoutes");
app.use("/ot-equipments", otEquipmentRoutes);

app.listen(process.env.PORT || 4000, function () {
        console.log("App running on port 4000.");
});
// console.log(__dirname);
module.exports = app;