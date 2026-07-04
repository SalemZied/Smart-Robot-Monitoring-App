const mongoose = require('mongoose');

const sensorDataSchema = new mongoose.Schema({
  deviceId: { type: String, default: 'RobotRadar_ESP32' },
  temperature: Number,
  humidity: Number,
  gasA0: Number,
  gasD0: String, 
  timestamp: { type: Number, required: true }, 
  receivedAt: { type: Date, default: Date.now } 
});

// Index pour requêtes rapides par date
sensorDataSchema.index({ receivedAt: -1 });
sensorDataSchema.index({ timestamp: -1 });

module.exports = mongoose.model('SensorData', sensorDataSchema);