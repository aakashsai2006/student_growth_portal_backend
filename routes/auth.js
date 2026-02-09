const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// @route   POST /api/auth/register
// @desc    Register a new student
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { name, niatId, email, password, section } = req.body;

    // Check if student already exists
    const studentExists = await Student.findOne({ 
      $or: [{ niatId: niatId.toUpperCase() }, { email: email.toLowerCase() }] 
    });

    if (studentExists) {
      return res.status(400).json({ 
        message: studentExists.niatId === niatId.toUpperCase() 
          ? 'NIAT ID already registered' 
          : 'Email already registered'
      });
    }

    // Create student
    const student = await Student.create({
      name,
      niatId: niatId.toUpperCase(),
      email: email.toLowerCase(),
      password,
      section,
      targets: []
    });

    if (student) {
      res.status(201).json({
        _id: student._id,
        name: student.name,
        niatId: student.niatId,
        email: student.email,
        section: student.section,
        targets: student.targets,
        streak: student.streak,
        token: generateToken(student._id)
      });
    } else {
      res.status(400).json({ message: 'Invalid student data' });
    }
  } catch (error) {
    console.error('Register error:', error);
    // Handle validation errors more specifically
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] || 'Validation error' });
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/auth/login
// @desc    Login student
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { niatId, password } = req.body;

    // Find student by NIAT ID
    const student = await Student.findOne({ niatId: niatId.toUpperCase() });

    if (student && (await student.matchPassword(password))) {
      // Update last active
      student.lastActive = new Date();
      await student.save();

      res.json({
        _id: student._id,
        name: student.name,
        niatId: student.niatId,
        email: student.email,
        section: student.section,
        targets: student.targets,
        streak: student.streak,
        token: generateToken(student._id)
      });
    } else {
      res.status(401).json({ message: 'Invalid NIAT ID or password' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/auth/me
// @desc    Get current logged in student
// @access  Private
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const student = await Student.findById(decoded.id).select('-password');

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json(student);
  } catch (error) {
    res.status(401).json({ message: 'Not authorized, token failed' });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update student profile
// @access  Private
router.put('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const student = await Student.findById(decoded.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const { name, email, profilePic } = req.body;

    // Check if email is being changed and if it's already in use
    if (email && email.toLowerCase() !== student.email) {
      const emailExists = await Student.findOne({ 
        email: email.toLowerCase(),
        _id: { $ne: student._id }  // Exclude current user
      });
      if (emailExists) {
        return res.status(400).json({ message: 'Email already in use' });
      }
      student.email = email.toLowerCase();
    }

    if (name) student.name = name;
    if (profilePic !== undefined) student.profilePic = profilePic;

    await student.save();

    res.json({
      _id: student._id,
      name: student.name,
      niatId: student.niatId,
      email: student.email,
      section: student.section,
      profilePic: student.profilePic,
      targets: student.targets,
      streak: student.streak
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/auth/password
// @desc    Change student password
// @access  Private
router.put('/password', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const student = await Student.findById(decoded.id);

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const { currentPassword, newPassword } = req.body;

    // Verify current password
    const isMatch = await student.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    // Update password
    student.password = newPassword;
    await student.save();

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
