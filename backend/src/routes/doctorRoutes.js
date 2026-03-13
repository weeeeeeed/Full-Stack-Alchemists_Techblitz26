const express = require('express');
const router = express.Router();
const Doctor = require('../models/Doctor');

// @desc    Get all doctors
// @route   GET /doctors
// @access  Public
router.get('/', async (req, res) => {
  try {
    const doctors = await Doctor.find({});
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
