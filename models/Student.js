const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const targetSchema = new mongoose.Schema({
  subTopic: { type: String, required: true },
  moduleName: { type: String, default: '' },
  subject: { type: String, default: 'Unknown' },  // e.g., "React JS", "Node JS"
  status: { 
    type: String, 
    enum: ['not-started', 'target', 'completed'],
    default: 'target'
  }
});

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  niatId: {
    type: String,
    required: [true, 'NIAT ID is required'],
    unique: true,
    uppercase: true,
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: 6
  },
  section: {
    type: String,
    required: [true, 'Section is required'],
    enum: ['IB-1', 'IB-2', 'IB-3', 'IB-4', 'IB-5', 'IB-6', 'S1', 'S2', 'S3', 'S4', 'S5', 'S10', 'S11', 'S12']
  },
  profilePic: {
    type: String,
    default: null
  },
  targets: [targetSchema],
  streak: {
    type: Number,
    default: 0
  },
  lastActive: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
studentSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Match password method
studentSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('Student', studentSchema);
