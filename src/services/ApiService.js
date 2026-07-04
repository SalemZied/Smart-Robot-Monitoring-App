import axios from 'axios';

const API_BASE_URL = 'http://172.20.10.10:3000/api'; 

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
});

class ApiService {
  async saveSensorData(data) {
    try {
      const payload = {
        temperature: data.temperature,
        humidity: data.humidity,
        gasA0: data.gasA0,
        gasD0: data.gasD0,
        timestamp: data.timestamp || Date.now(),
        deviceId: 'RobotRadar_ESP32',
      };
      const response = await apiClient.post('/sensors', payload);
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur sauvegarde:', error.message);
      return null;
    }
  }

  async getLatestData(limit = 1) {
    try {
      const response = await apiClient.get('/sensors/latest', { params: { limit } });
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur getLatest:', error.message);
      return null;
    }
  }

  async getHistory(hours = 24) {
    try {
      const response = await apiClient.get('/sensors/history', { params: { hours } });
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur getHistory:', error.message);
      return null;
    }
  }

  async getStats(hours = 24) {
    try {
      const response = await apiClient.get('/sensors/stats', { params: { hours } });
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur getStats:', error.message);
      return null;
    }
  }

  async registerRobot(data) {
    
    try {
      const response = await apiClient.post('/robots', data);
      
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur registerRobot:', error.message);
      console.log('URL appelée:', apiClient.defaults.baseURL + '/robots');
      return null;
    }

  }

  async getRobots() {
    try {
      const response = await apiClient.get('/robots');
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur getRobots:', error.message);
      return null;
    }
  }

  async deleteRobot(id) {
    try {
      const response = await apiClient.delete(`/robots/${id}`);
      return response.data;
    } catch (error) {
      console.error('[ApiService] Erreur deleteRobot:', error.message);
      return null;
    }
  }
}

export default new ApiService();