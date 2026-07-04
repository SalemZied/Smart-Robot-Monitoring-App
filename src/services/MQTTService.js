import mqtt from 'mqtt';
import { NETWORK_CONFIG, computeBackoffDelay } from '../config/network';

class MQTTService {
  constructor() {
    this.client = null;
    this.status = 'DISCONNECTED';
    this.onMessage = null;
    this.onStatusChange = null;

    this.brokerUrl = null;
    this.retryCount = 0;
    this.reconnectTimer = null;
    this.isConnecting = false;
    this.shouldReconnect = false;
  }

  setStatus(status, message = '') {
    if (this.status === status && !message) return;
    this.status = status;
    console.log(`[MQTT] Status -> ${status}${message ? ` (${message})` : ''}`);
    this.onStatusChange?.(status, message);
  }

  async connect(brokerUrl) {
    if (this.isConnecting) return false;

    this.isConnecting = true;
    this.shouldReconnect = true;
    this.brokerUrl = brokerUrl || this.brokerUrl;

    try {
      await this.openClient();
      this.retryCount = 0;
      return true;
    } catch (error) {
      this.setStatus('ERROR', error.message);
      this.scheduleReconnect();
      return false;
    } finally {
      this.isConnecting = false;
    }
  }

  async openClient() {
    if (!this.brokerUrl) throw new Error('MQTT broker URL missing');
    if (this.client) this.destroyClient();

    this.setStatus('CONNECTING');

    await new Promise((resolve, reject) => {
      let settled = false;

      this.client = mqtt.connect(this.brokerUrl, {
        clientId: `robot-dashboard-${Math.random().toString(16).slice(2, 10)}`,
        clean: true,
        connectTimeout: NETWORK_CONFIG.MQTT_CONNECT_TIMEOUT,
        reconnectPeriod: 0,
        keepalive: NETWORK_CONFIG.MQTT_KEEPALIVE_SECONDS,
        resubscribe: true,
      });

      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.destroyClient();
        reject(new Error('MQTT connection timeout'));
      }, NETWORK_CONFIG.MQTT_CONNECT_TIMEOUT + 1500);

      this.client.on('connect', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.setStatus('CONNECTED');
        this.subscribe(NETWORK_CONFIG.MQTT_TOPICS.SENSORS);
        this.subscribe(NETWORK_CONFIG.MQTT_TOPICS.HEARTBEAT);
        resolve(true);
      });

      this.client.on('message', (topic, payload) => {
        this.handleMessage(topic, payload);
      });

      this.client.on('close', () => {
        if (settled) return;
        clearTimeout(timeout);
        this.setStatus('DISCONNECTED', 'MQTT closed');
        if (this.shouldReconnect) this.scheduleReconnect();
      });

      this.client.on('error', (error) => {
        clearTimeout(timeout);
        if (!settled) {
          settled = true;
          reject(error);
        }
      });

      this.client.on('offline', () => {
        this.setStatus('DISCONNECTED', 'MQTT offline');
      });
    });
  }

  scheduleReconnect() {
    if (!this.shouldReconnect || this.reconnectTimer) return;
    if (this.retryCount >= NETWORK_CONFIG.MAX_CONNECTION_RETRIES) {
      this.setStatus('ERROR', 'Max MQTT reconnection attempts reached');
      return;
    }

    const delay = computeBackoffDelay(this.retryCount);
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      this.retryCount += 1;
      await this.connect();
    }, delay);

    console.log(`[MQTT] Reconnect scheduled in ${delay}ms (attempt ${this.retryCount + 1})`);
  }

  subscribe(topic) {
    if (!this.client || !this.client.connected) return;
    this.client.subscribe(topic, { qos: 0 }, (err) => {
      if (err) console.warn(`[MQTT] subscribe failed (${topic}):`, err.message);
    });
  }

  handleMessage(topic, payload) {
    const text = payload.toString();
    try {
      const parsed = JSON.parse(text);
      this.onMessage?.({ topic, ...parsed });
    } catch {
      this.onMessage?.({ topic, value: text });
    }
  }

  publish(topic, message) {
    if (!this.client || !this.client.connected) return false;
    this.client.publish(topic, JSON.stringify(message), { qos: 0, retain: false });
    return true;
  }

  destroyClient() {
    if (this.client) {
      this.client.removeAllListeners();
      this.client.end(true);
      this.client = null;
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    this.retryCount = 0;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
    this.destroyClient();
    this.setStatus('DISCONNECTED');
  }

  isConnectedStatus() {
    return this.status === 'CONNECTED' && this.client?.connected;
  }
}

export default new MQTTService();
