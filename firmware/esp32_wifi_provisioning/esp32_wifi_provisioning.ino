#include <WiFi.h>
#include <WebServer.h>
#include <WebSocketsServer.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include <PubSubClient.h>
#include <DHT.h>

/**
 * Provisionnement WiFi (AP) puis STA, capteurs DHT/MQ5, WebSocket dashboard.
 * Contrôle robot : voir robot_motion_addon.h (routes /F … /MANUAL, /drive).
 * Librairie requise : ESP32Servo (pour le header).
 */

static const char *AP_SSID_DEFAULT = "RobotRadar_Setup";
static const char *AP_PASS_DEFAULT = "12345678";
static const uint16_t HTTP_PORT = 80;
static const uint16_t WS_PORT = 81;
static const uint16_t MQTT_PORT = 1881;

WebServer server(HTTP_PORT);
WebSocketsServer webSocket(WS_PORT);
WiFiClient espClient;
PubSubClient mqttClient(espClient);
Preferences prefs;

#define DHTPIN 21
#define DHTTYPE DHT11
#define MQ5_A0_PIN 34
#define MQ5_D0_PIN 35
DHT dht(DHTPIN, DHTTYPE);

String staSsid = "";
String staPassword = "";
bool apMode = false;

#include "robot_motion_addon.h"

const char *MQTT_TOPIC_SENSORS = "robotradar/sensors";
const char *MQTT_CLIENT_ID = "RobotRadar_ESP32";
const bool MQTT_ENABLED = false;
unsigned long lastMQTTReconnectAttempt = 0;
const unsigned long MQTT_RECONNECT_INTERVAL_MS = 5000;

void handleRoot();
void handleHealth();
void handleStatus();
void webSocketEvent(uint8_t num, WStype_t type, uint8_t *payload, size_t length);
void startAPMode();
bool connectToSTA();
void handleConfigure();
void loadCredentials();
void saveCredentials(String ssid, String pass);
void setupMQTT();
void reconnectMQTT();
void publishSensorData();

void loadCredentials() {
  prefs.begin("robot-config", true);
  staSsid = prefs.getString("ssid", "");
  staPassword = prefs.getString("pass", "");
  prefs.end();
  Serial.println("Stockage : Identifiants chargés.");
}

void saveCredentials(String ssid, String pass) {
  prefs.begin("robot-config", false);
  prefs.putString("ssid", ssid);
  prefs.putString("pass", pass);
  prefs.end();
  Serial.println("Stockage : Identifiants sauvegardés avec succès.");
}

void handleConfigure() {
  if (server.hasArg("plain") == false) {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
    return;
  }

  DynamicJsonDocument doc(256);
  DeserializationError error = deserializeJson(doc, server.arg("plain"));

  if (error) {
    server.send(400, "application/json", "{\"error\":\"Invalid JSON\"}");
    return;
  }

  String newSsid = doc["ssid"] | "";
  String newPass = doc["password"] | "";

  if (newSsid != "") {
    saveCredentials(newSsid, newPass);
    server.send(200, "application/json", "{\"status\":\"ok\",\"message\":\"Rebooting...\"}");
    delay(1000);
    ESP.restart();
  } else {
    server.send(400, "application/json", "{\"error\":\"SSID missing\"}");
  }
}

void startAPMode() {
  apMode = true;
  WiFi.disconnect();
  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID_DEFAULT, AP_PASS_DEFAULT);

  Serial.println("Mode AP activé : " + String(AP_SSID_DEFAULT));
  Serial.println("IP AP : " + WiFi.softAPIP().toString());

  server.on("/", HTTP_GET, handleRoot);
  server.on("/health", HTTP_GET, handleHealth);
  server.on("/status", HTTP_GET, handleStatus);
  server.on("/configure", HTTP_POST, handleConfigure);
  registerRobotControlRoutes();
  server.begin();
}

void setupMQTT() {
  if (!MQTT_ENABLED) {
    Serial.println("MQTT : désactivé (WebSocket uniquement)");
    return;
  }
  mqttClient.setServer(WiFi.localIP().toString().c_str(), MQTT_PORT);
  Serial.println("MQTT : Configuration terminée");
}

void reconnectMQTT() {
  if (!MQTT_ENABLED) return;
  if (!mqttClient.connected()) {
    unsigned long now = millis();
    if (now - lastMQTTReconnectAttempt < MQTT_RECONNECT_INTERVAL_MS) return;
    lastMQTTReconnectAttempt = now;

    Serial.print("MQTT : Tentative de connexion...");
    if (mqttClient.connect(MQTT_CLIENT_ID)) {
      Serial.println("MQTT : Connecté");
    } else {
      Serial.print("MQTT : Échec, rc=");
      Serial.print(mqttClient.state());
      Serial.println(" - Nouvelle tentative planifiée");
    }
  }
}

void publishSensorData() {
  if (MQTT_ENABLED && !mqttClient.connected()) {
    reconnectMQTT();
  }

  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();
  int gasA0 = analogRead(MQ5_A0_PIN);
  int gasD0 = digitalRead(MQ5_D0_PIN);

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("MQTT : Erreur de lecture du capteur DHT");
    return;
  }

  DynamicJsonDocument doc(256);
  doc["temperature"] = temperature;
  doc["humidity"] = humidity;
  doc["gasA0"] = gasA0;
  doc["gasD0"] = gasD0 ? "HIGH" : "LOW";
  doc["timestamp"] = millis();

  String payload;
  serializeJson(doc, payload);

  webSocket.broadcastTXT(payload);

  if (MQTT_ENABLED) {
    if (mqttClient.publish(MQTT_TOPIC_SENSORS, payload.c_str())) {
      Serial.println("MQTT : Données publiées : " + payload);
    } else {
      Serial.println("MQTT : Erreur de publication");
    }
  }
}

bool connectToSTA() {
  if (staSsid == "") return false;

  Serial.println("Connexion au WiFi : " + staSsid);
  WiFi.persistent(true);
  WiFi.setAutoReconnect(true);
  WiFi.setSleep(false);
  WiFi.mode(WIFI_STA);
  WiFi.begin(staSsid.c_str(), staPassword.c_str());

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 60) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnecté !");
    Serial.println("IP Locale : " + WiFi.localIP().toString());
    apMode = false;
    return true;
  }

  Serial.println("\nÉchec de connexion STA.");
  Serial.print("WiFi.status() = ");
  Serial.println((int)WiFi.status());
  return false;
}

void webSocketEvent(uint8_t num, WStype_t type, uint8_t *payload, size_t length) {
  switch (type) {
    case WStype_DISCONNECTED:
      Serial.printf("[%u] Déconnecté!\n", num);
      break;
    case WStype_CONNECTED: {
      IPAddress ip = webSocket.remoteIP(num);
      Serial.printf("[%u] Connecté depuis %d.%d.%d.%d\n", num, ip[0], ip[1], ip[2], ip[3]);
      break;
    }
    case WStype_TEXT: {
      Serial.printf("[%u] Message reçu: %s\n", num, payload);
      break;
    }
    default:
      break;
  }
}

void handleRoot() {
  server.send(200, "application/json", "{\"device\":\"RobotRadar\",\"status\":\"online\"}");
}

void handleHealth() {
  server.send(200, "application/json", "{\"ok\":true}");
}

void handleStatus() {
  String mode = apMode ? "AP" : "STA";
  String ip = apMode ? WiFi.softAPIP().toString() : WiFi.localIP().toString();
  String payload = "{\"device\":\"RobotRadar\",\"mode\":\"" + mode + "\",\"ip\":\"" + ip + "\"}";
  server.send(200, "application/json", payload);
}

void setup() {
  Serial.begin(115200);
  delay(100);

  dht.begin();
  pinMode(MQ5_D0_PIN, INPUT);
  Serial.println("Capteur DHT initialisé");

  robotHardwareInit();

  loadCredentials();

  if (staSsid != "" && connectToSTA()) {
    server.on("/", HTTP_GET, handleRoot);
    server.on("/health", HTTP_GET, handleHealth);
    server.on("/status", HTTP_GET, handleStatus);
    registerRobotControlRoutes();
    server.begin();
    webSocket.begin();
    webSocket.onEvent(webSocketEvent);

    setupMQTT();
  } else {
    startAPMode();
  }
}

void loop() {
  static unsigned long lastSensorPublish = 0;
  const unsigned long SENSOR_INTERVAL = 2000;

  if (apMode) {
    server.handleClient();
  } else {
    server.handleClient();
    webSocket.loop();

    if (MQTT_ENABLED && !mqttClient.connected()) {
      reconnectMQTT();
    }
    if (MQTT_ENABLED) mqttClient.loop();

    if (millis() - lastSensorPublish >= SENSOR_INTERVAL) {
      publishSensorData();
      lastSensorPublish = millis();
    }

    if (robotAutoMode) {
      runRadarAutoV3();
    }
  }
}
