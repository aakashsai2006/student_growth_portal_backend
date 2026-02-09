const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Subject name is required'],
    unique: true,
    trim: true
  },
  topics: {
    type: [String],
    default: []
  },
  color: {
    type: String,
    enum: ['blue', 'green', 'purple', 'orange', 'pink', 'red', 'yellow', 'indigo'],
    default: 'blue'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Subject', subjectSchema);
