#include <WiFi.h>
#include <Preferences.h>

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println("\n========================================");
  Serial.println("[Reset] Effacement credentials WiFi");
  Serial.println("========================================");

  // 1. Efface les credentials WiFi internes
  WiFi.disconnect(true, true);
  WiFi.mode(WIFI_OFF);

  // 2. EFFACE TON STOCKAGE PERSONNALISE (le plus important)
  Preferences prefs;
  prefs.begin("robot-config", false);  // false = mode lecture/écriture
  prefs.remove("ssid");
  prefs.remove("pass");
  prefs.end();

  // Option : efface TOUT le namespace (plus radical)
  // prefs.begin("robot-config", false);
  // prefs.clear();  // Efface TOUTES les clés dans "robot-config"
  // prefs.end();

  Serial.println("[OK] Credentials internes + NVS effacés !");
  Serial.println("[OK] Redémarre l'ESP32 pour commencer à zéro.");
  Serial.println("========================================");
}

void loop() {
  // Rien
}