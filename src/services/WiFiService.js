import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateIP } from '../utils/network';
import { NETWORK_CONFIG, buildWebSocketCandidates, computeBackoffDelay } from '../config/network';

class WiFiService {
  constructor() {
    this.ws = null;
    this.robotIP = '';
    this.status = 'DISCONNECTED';
    this.onStatusChange = null;
    this.onMessage = null;
    this.onHeartbeatMissed = null;

    this.isConnecting = false;
    this.shouldReconnect = false;
    this.retryCount = 0;

    this.reconnectTimer = null;
    this.connectTimeoutTimer = null;
    this.heartbeatInterval = null;
    this.heartbeatWatchdog = null;
    this.lastRxAt = 0;
  }

  setStatus(newStatus, message = '') {
    if (this.status === newStatus && !message) return;
    const prev = this.status;
    this.status = newStatus;
    console.log(`[WiFi] Status changed: ${prev} -> ${newStatus}${message ? ` (${message})` : ''}`);
    this.onStatusChange?.(newStatus, message);
  }

  async connect(robotIP) {
    if (this.isConnecting) {
      console.log('[WiFi] connect ignored: already connecting');
      return false;
    }

    if (!validateIP(robotIP)) {
      this.setStatus('ERROR', 'Invalid robot IP');
      return false;
    }

    this.isConnecting = true;
    this.shouldReconnect = true;
    this.robotIP = robotIP;

    try {
      this.setStatus('CONNECTING');

      await AsyncStorage.multiSet([
        ['robotIP', robotIP],
        ['lastConnectedAt', new Date().toISOString()],
      ]);

      await this.openWebSocket();
      this.retryCount = 0;
      return true;
    } catch (error) {
      this.setStatus('ERROR', error.message);
      return false;
    } finally {
      this.isConnecting = false;
    }
  }

  async openWebSocket() {
    this.safeCloseSocket();
    const candidates = buildWebSocketCandidates(this.robotIP);
    const errors = [];

    for (const wsUrl of candidates) {
      try {
        await this.openWebSocketCandidate(wsUrl);
        return;
      } catch (error) {
        errors.push(`${wsUrl} => ${error.message}`);
      }
    }

    throw new Error(`WebSocket timeout (${errors.join(' | ')})`);
  }

  async openWebSocketCandidate(wsUrl) {
    await new Promise((resolve, reject) => {
      let settled = false;
      this.ws = new WebSocket(wsUrl);

      this.connectTimeoutTimer = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.safeCloseSocket();
        reject(new Error('timeout'));
      }, NETWORK_CONFIG.WS_CONNECT_TIMEOUT);

      this.ws.onopen = () => {
        if (settled) return;
        settled = true;
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
        this.lastRxAt = Date.now();
        this.attachHeartbeat();
        this.setStatus('CONNECTED');
        console.log(`[WiFi] Connected with WebSocket endpoint: ${wsUrl}`);
        resolve(true);
      };

      this.ws.onmessage = (event) => {
        this.lastRxAt = Date.now();
        this.handleIncoming(event.data);
      };

      this.ws.onerror = (event) => {
        console.warn('[WiFi] WebSocket error:', event?.message || 'unknown');
      };

      this.ws.onclose = () => {
        clearTimeout(this.connectTimeoutTimer);
        this.connectTimeoutTimer = null;
        this.detachHeartbeat();
        if (!settled) {
          settled = true;
          reject(new Error('closed-before-open'));
          return;
        }
        if (this.shouldReconnect) {
          this.setStatus('RECONNECTING', 'WebSocket closed, reconnecting');
          this.scheduleReconnect();
        } else {
          this.setStatus('DISCONNECTED');
        }
      };
    });
  }

  handleIncoming(raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.type === 'pong') return;
      this.onMessage?.(parsed);
    } catch {
      this.onMessage?.({ raw });
    }
  }

  attachHeartbeat() {
    this.detachHeartbeat();
    this.heartbeatInterval = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      this.send({ type: 'ping', ts: Date.now() });

      const silence = Date.now() - this.lastRxAt;
      if (silence > NETWORK_CONFIG.WS_HEARTBEAT_TIMEOUT) {
        console.warn(`[WiFi] Heartbeat timeout (${silence}ms), forcing reconnect`);
        this.onHeartbeatMissed?.();
        this.safeCloseSocket();
      }
    }, NETWORK_CONFIG.WS_HEARTBEAT_INTERVAL);
  }

  detachHeartbeat() {
    if (this.heartbeatInterval) clearInterval(this.heartbeatInterval);
    if (this.heartbeatWatchdog) clearTimeout(this.heartbeatWatchdog);
    this.heartbeatInterval = null;
    this.heartbeatWatchdog = null;
  }

  scheduleReconnect() {
    if (!this.shouldReconnect || this.reconnectTimer) return;
    if (this.retryCount >= NETWORK_CONFIG.MAX_CONNECTION_RETRIES) {
      this.setStatus('ERROR', 'Max WebSocket reconnection attempts reached');
      return;
    }

    const delay = computeBackoffDelay(this.retryCount);
    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = null;
      this.retryCount += 1;
      await this.connect(this.robotIP);
    }, delay);

    console.log(`[WiFi] Reconnect scheduled in ${delay}ms (attempt ${this.retryCount + 1})`);
  }

  safeCloseSocket() {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      try { this.ws.close(); } catch {}
      this.ws = null;
    }
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
      return true;
    }
    return false;
  }

  disconnect() {
    this.shouldReconnect = false;
    this.isConnecting = false;
    this.retryCount = 0;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.connectTimeoutTimer) clearTimeout(this.connectTimeoutTimer);
    this.reconnectTimer = null;
    this.connectTimeoutTimer = null;
    this.detachHeartbeat();
    this.safeCloseSocket();
    this.setStatus('DISCONNECTED');
  }

  getStatus() {
    return this.status;
  }
}

export default new WiFiService();
