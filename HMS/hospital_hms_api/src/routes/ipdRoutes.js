const express = require("express");
const router = express.Router();
const ipdController = require("../controllers/ipdController");

router.post("/admit", ipdController.admitPatient);
router.get("/list", ipdController.getAdmissions);

router.post("/add-treatment", ipdController.addTreatment);
router.post("/add-service", ipdController.addService);

router.get("/discharges", ipdController.getDischarges);
router.post("/discharge", ipdController.dischargePatient);

router.get("/wards", ipdController.getWards);
router.post("/wards", ipdController.addWard)
router.put("/wards/:id", ipdController.updateWard)
router.delete("/wards/:id", ipdController.deleteWard)

router.get("/rooms/:ward_id", ipdController.getRoomsByWard);
router.get("/available-beds/:room_id", ipdController.getAvailableBeds);
router.get("/ipd-doctors", ipdController.getIPDDoctors);

router.get("/rooms", ipdController.getRooms);
router.post("/rooms", ipdController.addRoom)
router.put("/rooms/:id", ipdController.updateRoom)
router.delete("/rooms/:id", ipdController.deleteRoom)

router.get("/beds", ipdController.getBeds);
router.post("/beds", ipdController.addBed)
router.put("/beds/:id", ipdController.updateBed)
router.delete("/beds/:id", ipdController.deleteBed)

router.get("/:id", ipdController.getAdmissionById);

module.exports = router;