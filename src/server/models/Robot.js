const mongoose = require('mongoose');

const robotSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  ip: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

robotSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Robot', robotSchema);