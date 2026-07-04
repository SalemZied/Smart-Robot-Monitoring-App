export const NETWORK_CONFIG = {
  // Ports ESP32
  ESP32_HTTP_PORT: 80,
  ESP32_WS_PORT: 81,
  ESP32_MQTT_PORT: 1881,

  // Timeouts
  HTTP_TIMEOUT: 8000,
  WS_CONNECT_TIMEOUT: 8000,
  WS_HEARTBEAT_INTERVAL: 10000,
  WS_HEARTBEAT_TIMEOUT: 25000,
  MQTT_CONNECT_TIMEOUT: 10000,
  MQTT_KEEPALIVE_SECONDS: 20,

  // Reconnect/backoff
  BACKOFF_BASE_MS: 1000,
  BACKOFF_MAX_MS: 30000,
  MAX_CONNECTION_RETRIES: 8,
  AUTO_RECONNECT_DELAY: 3000,

  // Reachability
  REACHABILITY_PATHS: ['/health', '/status', '/'],

  // Topics MQTT
  MQTT_TOPICS: {
    SENSORS: 'robotradar/sensors',
    COMMANDS: 'robotradar/commands',
    HEARTBEAT: 'robotradar/heartbeat',
  },

  // Identifiants ESP32
  ESP32_DEVICE_ID: 'RobotRadar',
};

export const buildURLs = (robotIP) => ({
  http: `http://${robotIP}:${NETWORK_CONFIG.ESP32_HTTP_PORT}`,
  websocket: `ws://${robotIP}:${NETWORK_CONFIG.ESP32_WS_PORT}`,
  mqtt: `mqtt://${robotIP}:${NETWORK_CONFIG.ESP32_MQTT_PORT}`,
});

export const buildWebSocketCandidates = (robotIP) => [
  `ws://${robotIP}:${NETWORK_CONFIG.ESP32_WS_PORT}/`,
  `ws://${robotIP}:${NETWORK_CONFIG.ESP32_WS_PORT}`,
  `ws://${robotIP}:${NETWORK_CONFIG.ESP32_WS_PORT}/ws`,
  `ws://${robotIP}:${NETWORK_CONFIG.ESP32_HTTP_PORT}/ws`,
  `ws://${robotIP}:${NETWORK_CONFIG.ESP32_HTTP_PORT}/socket`,
];

export const computeBackoffDelay = (attempt, base = NETWORK_CONFIG.BACKOFF_BASE_MS, max = NETWORK_CONFIG.BACKOFF_MAX_MS) => {
  const exp = Math.min(max, base * 2 ** attempt);
  const jitter = Math.floor(Math.random() * Math.max(200, exp * 0.25));
  return Math.min(max, exp + jitter);
};

export default NETWORK_CONFIG;
