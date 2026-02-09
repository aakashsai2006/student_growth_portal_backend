const express = require('express');
const router = express.Router();
const ApprovalRequest = require('../models/ApprovalRequest');
const Student = require('../models/Student');
const jwt = require('jsonwebtoken');

// Middleware to protect routes
const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.student = await Student.findById(decoded.id).select('-password');
      if (!req.student) {
        return res.status(401).json({ message: 'Student not found' });
      }
      return next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token invalid' });
    }
  }
  return res.status(401).json({ message: 'Not authorized, no token' });
};

// @route   POST /api/approvals
// @desc    Create a new approval request
// @access  Private (Student)
router.post('/', protect, async (req, res) => {
  try {
    const { subject, subTopic, moduleName, requestType } = req.body;
    const student = req.student;

    // Check if there's already a pending request for this item
    const existingRequest = await ApprovalRequest.findOne({
      student: student._id,
      subject,
      subTopic,
      requestType,
      status: 'pending'
    });

    if (existingRequest) {
      return res.status(400).json({ message: 'Request already pending for this item' });
    }

    const approvalRequest = await ApprovalRequest.create({
      student: student._id,
      studentName: student.name,
      studentNiatId: student.niatId,
      section: student.section,
      subject,
      subTopic,
      moduleName: moduleName || '',
      requestType
    });

    res.status(201).json(approvalRequest);
  } catch (error) {
    console.error('Error creating approval request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/approvals/my-requests
// @desc    Get current student's approval requests
// @access  Private (Student)
router.get('/my-requests', protect, async (req, res) => {
  try {
    const requests = await ApprovalRequest.find({ student: req.student._id })
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/approvals/pending
// @desc    Get all pending approval requests (for admin)
// @access  Public (should be admin protected in production)
router.get('/pending', async (req, res) => {
  try {
    const { section } = req.query;
    const filter = { status: 'pending' };
    if (section) {
      filter.section = section;
    }
    
    const requests = await ApprovalRequest.find(filter)
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching pending requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/approvals/all
// @desc    Get all approval requests (for admin)
// @access  Public (should be admin protected in production)
router.get('/all', async (req, res) => {
  try {
    const { section, status } = req.query;
    const filter = {};
    if (section) filter.section = section;
    if (status) filter.status = status;
    
    const requests = await ApprovalRequest.find(filter)
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/approvals/:id/approve
// @desc    Approve an approval request
// @access  Public (should be admin protected in production)
router.put('/:id/approve', async (req, res) => {
  try {
    const request = await ApprovalRequest.findById(req.params.id);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    // Update the request status
    request.status = 'approved';
    request.reviewedAt = new Date();
    request.reviewedBy = 'Admin';
    await request.save();

    // If approved, update the student's targets
    const student = await Student.findById(request.student);
    if (student) {
      if (request.requestType === 'target') {
        // Add to targets if not already there
        const existingTarget = student.targets.find(
          t => t.subTopic === request.subTopic && t.subject === request.subject
        );
        if (!existingTarget) {
          student.targets.push({
            subTopic: request.subTopic,
            moduleName: request.moduleName,
            subject: request.subject,
            status: 'target'
          });
          await student.save();
        }
      } else if (request.requestType === 'completed') {
        // Update or add as completed
        const existingTarget = student.targets.find(
          t => t.subTopic === request.subTopic && t.subject === request.subject
        );
        if (existingTarget) {
          existingTarget.status = 'completed';
        } else {
          student.targets.push({
            subTopic: request.subTopic,
            moduleName: request.moduleName,
            subject: request.subject,
            status: 'completed'
          });
        }
        await student.save();
      }
    }

    res.json(request);
  } catch (error) {
    console.error('Error approving request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/approvals/:id/reject
// @desc    Reject an approval request
// @access  Public (should be admin protected in production)
router.put('/:id/reject', async (req, res) => {
  try {
    const request = await ApprovalRequest.findById(req.params.id);
    
    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ message: 'Request already processed' });
    }

    request.status = 'rejected';
    request.reviewedAt = new Date();
    request.reviewedBy = 'Admin';
    await request.save();

    res.json(request);
  } catch (error) {
    console.error('Error rejecting request:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/approvals/stats
// @desc    Get approval request statistics
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const { section } = req.query;
    const filter = section ? { section } : {};
    
    const pending = await ApprovalRequest.countDocuments({ ...filter, status: 'pending' });
    const approved = await ApprovalRequest.countDocuments({ ...filter, status: 'approved' });
    const rejected = await ApprovalRequest.countDocuments({ ...filter, status: 'rejected' });
    
    res.json({ pending, approved, rejected, total: pending + approved + rejected });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
