const mongoose = require('mongoose');

const approvalRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  studentName: {
    type: String,
    required: true
  },
  studentNiatId: {
    type: String,
    required: true
  },
  section: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  subTopic: {
    type: String,
    required: true
  },
  moduleName: {
    type: String,
    default: ''
  },
  requestType: {
    type: String,
    enum: ['target', 'completed'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  },
  reviewedBy: {
    type: String
  }
});

// Index for quick queries
approvalRequestSchema.index({ student: 1, subject: 1, subTopic: 1, requestType: 1 });
approvalRequestSchema.index({ status: 1, section: 1 });

module.exports = mongoose.model('ApprovalRequest', approvalRequestSchema);
