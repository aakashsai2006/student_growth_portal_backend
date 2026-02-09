const express = require('express');
const router = express.Router();
const Subject = require('../models/Subject');

// Default subjects to seed if none exist
const defaultSubjects = [
  { name: 'React JS', topics: ['Introduction to React JS', 'Components and Props', 'Lists & Keys', 'State & Events'], color: 'blue' },
  { name: 'Node JS', topics: ['Introduction to Node JS', 'Express Basics', 'REST APIs', 'Database Integration'], color: 'green' },
  { name: 'Gen AI', topics: ['Introduction to AI', 'Machine Learning Basics', 'Neural Networks', 'LLMs'], color: 'purple' },
  { name: 'DSA', topics: ['Arrays', 'Linked Lists', 'Trees', 'Graphs', 'Dynamic Programming'], color: 'orange' }
];

// @route   GET /api/subjects
// @desc    Get all subjects
// @access  Public
router.get('/', async (req, res) => {
  try {
    let subjects = await Subject.find({}).sort({ createdAt: 1 });
    
    // If no subjects exist, seed with defaults
    if (subjects.length === 0) {
      subjects = await Subject.insertMany(defaultSubjects);
    }
    
    res.json(subjects);
  } catch (error) {
    console.error('Error fetching subjects:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/subjects
// @desc    Add a new subject
// @access  Public (for now - can add admin auth later)
router.post('/', async (req, res) => {
  try {
    const { name, topics, color } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Subject name is required' });
    }

    // Check if subject already exists
    const existingSubject = await Subject.findOne({ 
      name: { $regex: new RegExp(`^${name}$`, 'i') } 
    });

    if (existingSubject) {
      return res.status(400).json({ message: 'Subject already exists' });
    }

    // Parse topics if it's a string (comma-separated)
    let topicsArray = [];
    if (typeof topics === 'string') {
      topicsArray = topics.split(',').map(t => t.trim()).filter(t => t.length > 0);
    } else if (Array.isArray(topics)) {
      topicsArray = topics;
    }

    const subject = await Subject.create({
      name,
      topics: topicsArray,
      color: color || 'blue'
    });

    res.status(201).json(subject);
  } catch (error) {
    console.error('Error creating subject:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/subjects/:id
// @desc    Delete a subject
// @access  Public (for now)
router.delete('/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);
    
    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }
    
    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    console.error('Error deleting subject:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
