const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const dayjs = require('dayjs');

// @desc    Get all appointments
// @route   GET /appointments
// @access  Private
const getAppointments = async (req, res) => {
  try {
    let query = {};
    if (req.user.role === 'Doctor') {
      // Return only doctor's appointments
      query.doctorId = req.user.doctorId;
    } else if (req.user.role === 'Patient') {
      // Return only patient's appointments
      query.patientId = req.user._id;
    }

    const appointments = await Appointment.find(query).populate('doctorId', 'name specialization').sort({ date: 1, timeSlot: 1 });
    res.json(appointments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create an appointment
// @route   POST /appointments
// @access  Private (Receptionist only)
const createAppointment = async (req, res) => {
  try {
    const { patientName, doctorId, date, timeSlot, notes } = req.body;

    // Check for double booking
    const startOfDay = dayjs(date).startOf('day').toDate();
    const endOfDay = dayjs(date).endOf('day').toDate();

    const existingAppointment = await Appointment.findOne({
      doctorId,
      date: { $gte: startOfDay, $lte: endOfDay },
      timeSlot,
      status: { $in: ['Scheduled', 'Rescheduled'] }
    });

    if (existingAppointment) {
      return res.status(400).json({ message: 'Doctor is already booked for this time slot.' });
    }

    let finalPatientName = patientName;
    let patientId = null;

    if (req.user.role === 'Patient') {
      finalPatientName = req.user.name; // Override whatever they sent with their actual account name
      patientId = req.user._id;
    }

    const appointment = await Appointment.create({
      patientName: finalPatientName,
      patientId,
      doctorId,
      date: startOfDay,
      timeSlot,
      notes,
    });

    res.status(201).json(appointment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update appointment status
// @route   PUT /appointments/:id
// @access  Private
const updateAppointment = async (req, res) => {
  try {
    const { status, timeSlot, date } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    // Role-based logic
    if (req.user.role === 'Doctor') {
      // Doctor can only mark as completed
      if (status && status === 'Completed') {
        appointment.status = status;
      } else {
        return res.status(403).json({ message: 'Doctors can only mark appointments as completed' });
      }
    } else if (req.user.role === 'Receptionist') {
      // Check for double booking if rescheduling
      if (date && timeSlot && (appointment.date.toString() !== new Date(date).toString() || appointment.timeSlot !== timeSlot)) {
        const startOfDay = dayjs(date).startOf('day').toDate();
        const endOfDay = dayjs(date).endOf('day').toDate();

        const existingAppointment = await Appointment.findOne({
          doctorId: appointment.doctorId,
          date: { $gte: startOfDay, $lte: endOfDay },
          timeSlot,
          status: { $in: ['Scheduled', 'Rescheduled'] }
        });

        if (existingAppointment) {
          return res.status(400).json({ message: 'Doctor is already booked for this new time slot.' });
        }
        appointment.date = startOfDay;
        appointment.timeSlot = timeSlot;
      }
      
      if (status) {
         appointment.status = status;
      }
    }

    const updatedAppointment = await appointment.save();
    res.json(updatedAppointment);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete/Cancel appointment
// @route   DELETE /appointments/:id
// @access  Private (Receptionist only)
const deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);

    if (appointment) {
      appointment.status = 'Cancelled';
      await appointment.save();
      res.json({ message: 'Appointment cancelled' });
    } else {
      res.status(404).json({ message: 'Appointment not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Public Check Appointment
// @route   GET /appointments/public/:id
// @access  Public
const checkPublicAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate('doctorId', 'name specialization');
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }
    res.json({
      _id: appointment._id,
      patientName: appointment.patientName,
      doctor: appointment.doctorId,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
      status: appointment.status,
    });
  } catch (error) {
    res.status(400).json({ message: 'Invalid Appointment ID format' });
  }
};

module.exports = {
  getAppointments,
  createAppointment,
  updateAppointment,
  deleteAppointment,
  checkPublicAppointment
};
