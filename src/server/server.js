require("node:dns/promises").setServers(["1.1.1.1", "8.8.8.8"]);
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const SensorData = require('./models/SensorData');
const Robot = require('./models/Robot');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Connexion MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅3jjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjjj MongoDB connecté'))
  .catch(err => {
    console.error('❌ Erreur MongoDB:', err.message);
    process.exit(1);
  });

// ========== ROUTES API ==========

// POST /api/sensors - Enregistrer des données (appelé par React Native)
app.post('/api/sensors', async (req, res) => {
  try {
    const { temperature, humidity, gasA0, gasD0, timestamp, deviceId } = req.body;
    
    // Validation minimale
    if (timestamp === undefined) {
      return res.status(400).json({ error: 'timestamp requis' });
    }

    const data = new SensorData({
      deviceId: deviceId || 'RobotRadar_ESP32',
      temperature,
      humidity,
      gasA0,
      gasD0,
      timestamp
    });

    await data.save();
    res.status(201).json({ success: true, id: data._id });
  } catch (error) {
    console.error('Erreur sauvegarde:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/sensors/latest - Dernières valeurs
app.get('/api/sensors/latest', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 1;
    const data = await SensorData.find()
      .sort({ receivedAt: -1 })
      .limit(limit);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/sensors/history - Historique avec pagination
app.get('/api/sensors/history', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const data = await SensorData.find({ receivedAt: { $gte: since } })
      .sort({ receivedAt: -1 })
      .limit(1000);
    
    res.json({
      count: data.length,
      period: `${hours}h`,
      data
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/sensors/stats - Statistiques (min/max/moy)
app.get('/api/sensors/stats', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours) || 24;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    
    const stats = await SensorData.aggregate([
      { $match: { receivedAt: { $gte: since } } },
      {
        $group: {
          _id: null,
          avgTemp: { $avg: '$temperature' },
          minTemp: { $min: '$temperature' },
          maxTemp: { $max: '$temperature' },
          avgHum: { $avg: '$humidity' },
          avgGas: { $avg: '$gasA0' },
          count: { $sum: 1 }
        }
      }
    ]);
    
    res.json(stats[0] || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ ok: true, mongodb: mongoose.connection.readyState === 1 });
});

// Créer ou mettre à jour un robot (upsert par IP)
app.post('/api/robots', async (req, res) => {
  try {
    const { name, ip } = req.body;
    if (!name || !ip) {
      return res.status(400).json({ error: 'Name and IP are required' });
    }

    const robot = await Robot.findOneAndUpdate(
      { ip },
      { name, ip, updatedAt: new Date() },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    res.status(201).json(robot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Lister tous les robots
app.get('/api/robots', async (req, res) => {
  try {
    const robots = await Robot.find().sort({ updatedAt: -1 });
    res.json(robots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/robots/:id
app.delete('/api/robots/:id', async (req, res) => {
  try {
    await Robot.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Fallback 404 (aide au debug quand l'app appelle une URL inexistante)
app.use((req, res) => {
  console.warn('404 route not found:', req.method, req.originalUrl);
  res.status(404).json({ error: 'Not Found', path: req.originalUrl });
});

app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`);
});