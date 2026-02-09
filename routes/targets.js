const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Student = require('../models/Student');

// Middleware to protect routes
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.student = await Student.findById(decoded.id).select('-password');
      next();
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// @route   GET /api/targets
// @desc    Get student's targets
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.student._id);
    res.json(student.targets);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/targets
// @desc    Add a new target
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { subTopic, moduleName, subject, status } = req.body;

    const student = await Student.findById(req.student._id);
    
    // Check if target already exists
    const existingTarget = student.targets.find(
      t => t.subTopic === subTopic && t.moduleName === moduleName
    );

    if (existingTarget) {
      return res.status(400).json({ message: 'Target already exists' });
    }

    student.targets.push({
      subTopic,
      moduleName,
      subject: subject || 'Unknown',
      status: status || 'target'
    });

    await student.save();
    res.status(201).json(student.targets);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/targets/:id
// @desc    Update target status
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const { status } = req.body;
    const student = await Student.findById(req.student._id);
    
    const target = student.targets.id(req.params.id);
    
    if (!target) {
      return res.status(404).json({ message: 'Target not found' });
    }

    target.status = status;
    await student.save();
    
    res.json(student.targets);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/targets/:id
// @desc    Remove a target
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.student._id);
    
    student.targets = student.targets.filter(
      t => t._id.toString() !== req.params.id
    );
    
    await student.save();
    res.json(student.targets);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/targets/bulk
// @desc    Update all targets at once (replace all)
// @access  Private
router.put('/bulk/update', protect, async (req, res) => {
  try {
    const { targets } = req.body;
    const student = await Student.findById(req.student._id);
    
    // Replace all targets with the new array
    student.targets = targets.map(t => ({
      subTopic: t.subTopic,
      moduleName: t.moduleName || '',
      subject: t.subject || 'Unknown',
      status: t.status || 'target'
    }));
    
    await student.save();
    console.log('Bulk updated targets:', student.targets.length);
    
    res.json(student.targets);
  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
