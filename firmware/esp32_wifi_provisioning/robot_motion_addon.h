#pragma once

/**
 * Moteurs + radar + routes HTTP (/F /B /L /R /S /AUTO /MANUAL) pour l'app mobile.
 * Dépendance IDE : librairie "ESP32Servo".
 */

#include <Arduino.h>
#include <WebServer.h>
#include <ESP32Servo.h>

#define ROBOT_IN1 12
#define ROBOT_IN2 13
#define ROBOT_IN3 14
#define ROBOT_IN4 27

#define ROBOT_TRIG_PIN 2
#define ROBOT_ECHO_PIN 5
#define ROBOT_SERVO_PIN 19

#define ROBOT_OBSTACLE_DISTANCE 25
#define ROBOT_SAFE_DISTANCE 40
#define ROBOT_SCAN_ANGLE_LEFT 0
#define ROBOT_SCAN_ANGLE_CENTER 90
#define ROBOT_SCAN_ANGLE_RIGHT 180

extern WebServer server;
extern bool apMode;

Servo robotServo;

int robotDistLeft = 0, robotDistCenter = 0, robotDistRight = 0;
bool robotAutoMode = true;

enum RobotDriveState {
  ROBOT_STATE_MOVING,
  ROBOT_STATE_BACKING_UP,
  ROBOT_STATE_SCANNING,
  ROBOT_STATE_TURNING,
  ROBOT_STATE_BLOCKED
};

RobotDriveState robotDriveState = ROBOT_STATE_MOVING;

unsigned long robotStateTimer = 0;
unsigned long robotScanStartTime = 0;
bool robotScanInProgress = false;
int robotScanStep = 0;

inline void robotMotorForward() {
  digitalWrite(ROBOT_IN1, HIGH);
  digitalWrite(ROBOT_IN2, LOW);
  digitalWrite(ROBOT_IN3, LOW);
  digitalWrite(ROBOT_IN4, HIGH);
}

inline void robotMotorBackward() {
  digitalWrite(ROBOT_IN1, LOW);
  digitalWrite(ROBOT_IN2, HIGH);
  digitalWrite(ROBOT_IN3, HIGH);
  digitalWrite(ROBOT_IN4, LOW);
}

inline void robotMotorLeft() {
  digitalWrite(ROBOT_IN1, HIGH);
  digitalWrite(ROBOT_IN2, LOW);
  digitalWrite(ROBOT_IN3, HIGH);
  digitalWrite(ROBOT_IN4, LOW);
}

inline void robotMotorRight() {
  digitalWrite(ROBOT_IN1, LOW);
  digitalWrite(ROBOT_IN2, HIGH);
  digitalWrite(ROBOT_IN3, LOW);
  digitalWrite(ROBOT_IN4, HIGH);
}

inline void robotMotorStop() {
  digitalWrite(ROBOT_IN1, LOW);
  digitalWrite(ROBOT_IN2, LOW);
  digitalWrite(ROBOT_IN3, LOW);
  digitalWrite(ROBOT_IN4, LOW);
}

inline int robotReadPing() {
  digitalWrite(ROBOT_TRIG_PIN, LOW);
  delayMicroseconds(2);
  digitalWrite(ROBOT_TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(ROBOT_TRIG_PIN, LOW);

  long duration = pulseIn(ROBOT_ECHO_PIN, HIGH, 30000);
  if (duration == 0) return 200;

  return (int)(duration * 0.034 / 2);
}

inline void handleHttpRobotForward() {
  if (!robotAutoMode) robotMotorForward();
  server.send(200, "text/plain", robotAutoMode ? "AUTO_BLOCKED" : "OK");
}

inline void handleHttpRobotBackward() {
  if (!robotAutoMode) robotMotorBackward();
  server.send(200, "text/plain", robotAutoMode ? "AUTO_BLOCKED" : "OK");
}

inline void handleHttpRobotLeft() {
  if (!robotAutoMode) robotMotorLeft();
  server.send(200, "text/plain", robotAutoMode ? "AUTO_BLOCKED" : "OK");
}

inline void handleHttpRobotRight() {
  if (!robotAutoMode) robotMotorRight();
  server.send(200, "text/plain", robotAutoMode ? "AUTO_BLOCKED" : "OK");
}

inline void handleHttpRobotStop() {
  robotMotorStop();
  server.send(200, "text/plain", "STOP");
}

inline void handleHttpRobotAuto() {
  robotAutoMode = true;
  robotDriveState = ROBOT_STATE_MOVING;
  robotScanInProgress = false;
  robotScanStep = 0;
  server.send(200, "text/plain", "AUTO ON");
}

inline void handleHttpRobotManual() {
  robotAutoMode = false;
  robotDriveState = ROBOT_STATE_MOVING;
  robotScanInProgress = false;
  robotMotorStop();
  server.send(200, "text/plain", "MANUAL");
}

inline void handleRobotDrivePage() {
  const char *html =
    "<!DOCTYPE html><html><head><meta charset=\"utf-8\"/><meta name=\"viewport\" "
    "content=\"width=device-width,initial-scale=1\"/>"
    "<title>Robot Radar</title>"
    "<style>body{font-family:sans-serif;background:#1a1a2e;color:#fff;text-align:center}"
    "button{width:100px;height:56px;margin:6px;border:none;border-radius:8px;font-size:15px}"
    ".d{background:#0984e3;color:#fff}.s{background:#d63031;color:#fff;width:120px}"
    ".m{background:#00b894;color:#fff;width:140px;height:44px;margin:8px}</style>"
    "<script>"
    "function snd(c){fetch('/'+c)}"
    "function hold(id,c){var b=document.getElementById(id);"
    "b.onmousedown=b.ontouchstart=function(){snd(c)};"
    "b.onmouseup=b.ontouchend=function(){snd('S')};}"
    "window.onload=function(){hold('F','F');hold('B','B');hold('L','L');hold('R','R')};"
    "</script></head><body>"
    "<h2>Robot Radar</h2>"
    "<div><button class=\"m\" onclick=\"snd('AUTO')\">AUTO</button>"
    "<button class=\"m\" onclick=\"snd('MANUAL')\">MANUEL</button></div>"
    "<div><button class=\"d\" id=\"F\">Avancer</button><br/>"
    "<button class=\"d\" id=\"L\">Gauche</button> <button class=\"s\" onclick=\"snd('S')\">STOP</button> "
    "<button class=\"d\" id=\"R\">Droite</button><br/><button class=\"d\" id=\"B\">Reculer</button></div>"
    "</body></html>";

  server.send(200, "text/html", html);
}

inline void registerRobotControlRoutes() {
  server.on("/F", HTTP_GET, handleHttpRobotForward);
  server.on("/B", HTTP_GET, handleHttpRobotBackward);
  server.on("/L", HTTP_GET, handleHttpRobotLeft);
  server.on("/R", HTTP_GET, handleHttpRobotRight);
  server.on("/S", HTTP_GET, handleHttpRobotStop);
  server.on("/AUTO", HTTP_GET, handleHttpRobotAuto);
  server.on("/MANUAL", HTTP_GET, handleHttpRobotManual);
  server.on("/drive", HTTP_GET, handleRobotDrivePage);
}

inline void robotHardwareInit() {
  pinMode(ROBOT_IN1, OUTPUT);
  pinMode(ROBOT_IN2, OUTPUT);
  pinMode(ROBOT_IN3, OUTPUT);
  pinMode(ROBOT_IN4, OUTPUT);
  robotMotorStop();

  pinMode(ROBOT_TRIG_PIN, OUTPUT);
  pinMode(ROBOT_ECHO_PIN, INPUT);

  robotServo.setPeriodHertz(50);
  robotServo.attach(ROBOT_SERVO_PIN, 500, 2400);
  robotServo.write(ROBOT_SCAN_ANGLE_CENTER);
}

inline void runRadarAutoV3() {
  unsigned long now = millis();

  switch (robotDriveState) {
    case ROBOT_STATE_MOVING: {
      int frontDist = robotReadPing();

      Serial.print(F(">> AVANCE | Distance front: "));
      Serial.print(frontDist);
      Serial.println(F(" cm"));

      if (frontDist > 0 && frontDist < ROBOT_SAFE_DISTANCE) {
        Serial.println(F("!! OBSTACLE → RECUL court"));
        robotMotorBackward();
        robotDriveState = ROBOT_STATE_BACKING_UP;
        robotStateTimer = now;
      } else {
        robotMotorForward();
      }
    } break;

    case ROBOT_STATE_BACKING_UP: {
      if (now - robotStateTimer >= 300) {
        Serial.println(F(">> FIN RECUL → STOP → RADAR SCAN"));
        robotMotorStop();
        delay(100);

        robotDriveState = ROBOT_STATE_SCANNING;
        robotScanInProgress = true;
        robotScanStep = 0;
        robotScanStartTime = now;
        robotDistLeft = robotDistCenter = robotDistRight = 0;

        Serial.println(F("\n========== RADAR SCAN =========="));
      }
    } break;

    case ROBOT_STATE_SCANNING: {
      if (!robotScanInProgress) break;

      if (robotScanStep == 0) {
        robotServo.write(ROBOT_SCAN_ANGLE_LEFT);
        if (now - robotScanStartTime >= 1500) {
          robotDistLeft = robotReadPing();
          Serial.print(F("GAUCHE: "));
          Serial.print(robotDistLeft);
          Serial.println(F(" cm"));
          robotScanStep = 1;
          robotScanStartTime = now;
        }
      } else if (robotScanStep == 1) {
        robotServo.write(ROBOT_SCAN_ANGLE_CENTER);
        if (now - robotScanStartTime >= 1500) {
          robotDistCenter = robotReadPing();
          Serial.print(F("CENTRE: "));
          Serial.print(robotDistCenter);
          Serial.println(F(" cm"));
          robotScanStep = 2;
          robotScanStartTime = now;
        }
      } else if (robotScanStep == 2) {
        robotServo.write(ROBOT_SCAN_ANGLE_RIGHT);
        if (now - robotScanStartTime >= 1500) {
          robotDistRight = robotReadPing();
          Serial.print(F("DROITE: "));
          Serial.print(robotDistRight);
          Serial.println(F(" cm"));
          robotScanStep = 3;
          robotScanStartTime = now;
        }
      } else if (robotScanStep == 3) {
        robotServo.write(ROBOT_SCAN_ANGLE_CENTER);

        if (now - robotScanStartTime >= 1500) {
          Serial.println(F("========== DECISION =========="));

          bool leftSafe = (robotDistLeft > ROBOT_SAFE_DISTANCE);
          bool centerSafe = (robotDistCenter > ROBOT_SAFE_DISTANCE);
          bool rightSafe = (robotDistRight > ROBOT_SAFE_DISTANCE);

          if (centerSafe) {
            Serial.println(F(">> CENTRE SAFE → AVANCE"));
            robotDriveState = ROBOT_STATE_MOVING;
            robotScanInProgress = false;
          } else if (leftSafe && robotDistLeft >= robotDistRight) {
            Serial.println(F(">> GAUCHE → TOURNE"));
            robotDriveState = ROBOT_STATE_TURNING;
            robotStateTimer = now;
            robotScanInProgress = false;
            robotMotorLeft();
          } else if (rightSafe) {
            Serial.println(F(">> DROITE → TOURNE"));
            robotDriveState = ROBOT_STATE_TURNING;
            robotStateTimer = now;
            robotScanInProgress = false;
            robotMotorRight();
          } else if (robotDistCenter > ROBOT_OBSTACLE_DISTANCE &&
                     robotDistCenter >= robotDistLeft && robotDistCenter >= robotDistRight) {
            Serial.println(F(">> CENTRE MOINS PIRE → AVANCE"));
            robotDriveState = ROBOT_STATE_MOVING;
            robotScanInProgress = false;
          } else {
            Serial.println(F(">> BLOQUÉ → RECUL"));
            robotDriveState = ROBOT_STATE_BLOCKED;
            robotStateTimer = now;
            robotScanInProgress = false;
            robotMotorBackward();
          }
        }
      }
    } break;

    case ROBOT_STATE_TURNING: {
      if (now - robotStateTimer >= 400) {
        robotMotorStop();
        delay(100);
        Serial.println(F(">> FIN ROTATION → AVANCE"));
        robotMotorForward();
        robotDriveState = ROBOT_STATE_MOVING;
      }
    } break;

    case ROBOT_STATE_BLOCKED: {
      unsigned long elapsed = now - robotStateTimer;

      if (elapsed < 600) {
        // recul
      } else if (elapsed < 800) {
        robotMotorStop();
        delay(50);
        if (random(0, 2) == 0) {
          Serial.println(F(">> tourne G"));
          robotMotorLeft();
        } else {
          Serial.println(F(">> tourne D"));
          robotMotorRight();
        }
      } else if (elapsed >= 1300) {
        robotMotorStop();
        delay(100);
        Serial.println(F(">> REPRISE AVANCE"));
        robotDriveState = ROBOT_STATE_MOVING;
      }
    } break;
  }
}
