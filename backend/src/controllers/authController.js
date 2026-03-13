const User = require('../models/User');
const Doctor = require('../models/Doctor');
const generateToken = require('../utils/generateToken');

// @desc    Auth user & get token
// @route   POST /auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
      doctorId: user.doctorId,
    });
  } else {
    res.status(401).json({ message: 'Invalid email or password' });
  }
};

// @desc    Register a new user
// @route   POST /auth/register
// @access  Public
const registerUser = async (req, res) => {
  const { name, email, password, role, specialization } = req.body;

  const userExists = await User.findOne({ email });

  if (userExists) {
    return res.status(400).json({ message: 'User already exists' });
  }

  let doctorId = null;

  if (role === 'Doctor') {
    if (!specialization) {
      return res.status(400).json({ message: 'Specialization is required for a doctor' });
    }
    const newDoctor = await Doctor.create({
      name,
      specialization,
      userId: null, // We'll update this after user is created
    });
    doctorId = newDoctor._id;
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    doctorId,
  });

  if (role === 'Doctor' && doctorId) {
    await Doctor.findByIdAndUpdate(doctorId, { userId: user._id });
  }

  if (user) {
    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
      doctorId: user.doctorId,
    });
  } else {
    res.status(400).json({ message: 'Invalid user data' });
  }
};

module.exports = {
  loginUser,
  registerUser,
};
