const express = require('express');
const router = express.Router();
const {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  checkPublicAppointment
} = require('../controllers/appointmentController');
const { protect, receptionistOnly } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getAppointments)
  .post(protect, createAppointment);

router.route('/:id')
  .put(protect, updateAppointment)
  .delete(protect, receptionistOnly, deleteAppointment);

router.route('/public/:id')
  .get(checkPublicAppointment);

module.exports = router;
