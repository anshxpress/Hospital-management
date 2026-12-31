const express = require("express");
const router = express.Router();

const authController = require("../controllers/authController");

// POST http://localhost:4000/auth/login
router.post("/login", authController.login);

// GET http://localhost:4000/auth/refresh
router.get("/refresh", authController.refresh);

// POST http://localhost:4000/auth/logout
router.post("/logout", authController.logout);

const recovery = require('../controllers/recovery');
router.post('/forgot-password', recovery.requestReset);
router.post('/reset-password', recovery.reset);
module.exports = router;
