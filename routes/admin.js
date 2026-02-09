const express = require('express');
const router = express.Router();
const Student = require('../models/Student');

// @route   GET /api/admin/students
// @desc    Get all students for admin dashboard
// @access  Public (for now - can add admin auth later)
router.get('/students', async (req, res) => {
  console.log('GET /api/admin/students - Request received');
  try {
    const students = await Student.find({}).select('-password').sort({ createdAt: -1 });
    console.log(`Found ${students.length} students`);
    
    // Format the response
    const formattedStudents = students.map(student => {
      const activeTargets = student.targets?.filter(t => t.status === 'target').length || 0;
      const completedTopics = student.targets?.filter(t => t.status === 'completed').length || 0;
      return {
        id: student.niatId,
        name: student.name,
        email: student.email,
        section: student.section,
        streak: student.streak || 0,
        targets: activeTargets,
        completedTopics: completedTopics,
        lastActive: student.lastActive,
        createdAt: student.createdAt
      };
    });
    
    res.json(formattedStudents);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/admin/stats
// @desc    Get admin dashboard statistics
// @access  Public (for now)
router.get('/stats', async (req, res) => {
  try {
    const { section } = req.query;
    
    // Build query filter
    const filter = section ? { section } : {};
    
    const totalStudents = await Student.countDocuments(filter);
    
    // Get students active in last 7 days
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const activeStudents = await Student.countDocuments({
      ...filter,
      lastActive: { $gte: weekAgo }
    });
    
    // Calculate total targets and completed
    const students = await Student.find(filter);
    let totalTargets = 0;
    let completedTargets = 0;
    let activeTargets = 0;
    let totalStreak = 0;
    
    students.forEach(student => {
      totalStreak += student.streak || 0;
      if (student.targets) {
        totalTargets += student.targets.length;
        completedTargets += student.targets.filter(t => t.status === 'completed').length;
        activeTargets += student.targets.filter(t => t.status === 'target').length;
      }
    });
    
    const avgCompletion = totalTargets > 0 ? Math.round((completedTargets / totalTargets) * 100) : 0;
    const avgStreak = totalStudents > 0 ? Math.round(totalStreak / totalStudents) : 0;
    
    // Determine completion rate label
    let completionLabel = 'Low';
    let completionDesc = 'Needs improvement';
    if (avgCompletion >= 80) {
      completionLabel = 'Excellent';
      completionDesc = 'Outstanding performance';
    } else if (avgCompletion >= 60) {
      completionLabel = 'Good';
      completionDesc = 'Above average performance';
    } else if (avgCompletion >= 40) {
      completionLabel = 'Average';
      completionDesc = 'Room for improvement';
    }
    
    res.json({
      totalStudents,
      activeStudents,
      avgCompletion,
      totalTargets,
      completedTargets,
      activeTargets,
      avgStreak,
      completionLabel,
      completionDesc
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
