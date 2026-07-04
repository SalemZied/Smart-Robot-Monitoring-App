# Robot Dashboard App

Application mobile React Native / Expo pour surveiller et contrôler un robot connecté, avec intégration Wi-Fi, API backend, stockage des données et historique.

## Description du projet

Ce projet permet de :
- scanner et configurer un robot / appareil ESP32
- connecter le robot au Wi-Fi
- saisir une clé API / adresse IP du robot
- visualiser les données de capteurs
- consulter l’historique des mesures
- gérer plusieurs robots depuis une interface mobile

Le projet contient :
- une application front-end mobile en React Native / Expo
- un backend Node.js / Express
- une base de données MongoDB pour stocker les données des capteurs et les robots

---

## Fonctionnalités principales

- Interface de configuration Wi-Fi
- Détection et ajout de robots
- Tableau de bord avec données en temps réel
- Historique des relevés
- API REST pour l’enregistrement et la consultation de données
- Support MQTT / communication avec des appareils embarqués

---

## Prérequis

Avant de commencer, assurez-vous d’avoir installé :
- Node.js (version recommandée : 18 ou plus)
- npm ou yarn
- Expo Go sur votre téléphone (si vous testez sur mobile)
- MongoDB Atlas ou une instance MongoDB accessible

---

## Installation

### 1. Cloner le projet

```bash
git clone https://github.com/VOTRE_NOM_UTILISATEUR/NOM_DU_DEPOT.git
cd NOM_DU_DEPOT
```

### 2. Installer les dépendances

```bash
npm install
```

### 3. Configurer la base de données

Le backend utilise les variables d’environnement dans le fichier suivant :

```bash
src/server/.env
```

Exemple :

```env
PORT=3000
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/?appName=Cluster0
```

Remplacez la valeur par votre propre chaîne de connexion MongoDB.

---

## Lancer le projet

### 1. Démarrer le backend

```bash
node src/server/server.js
```

Le serveur sera disponible sur :

```bash
http://localhost:3000
```

### 2. Démarrer l’application mobile

```bash
npm start
```

Puis :
- scannez le QR code avec Expo Go sur votre téléphone
- ou lancez l’émulateur Android/iOS

---

## Structure du projet

```bash
App.js
package.json
src/
  context/
  screens/
  server/
  services/
  utils/
```

---

## Variables d’environnement

Le serveur backend utilise :
- PORT : port du serveur Express
- MONGODB_URI : adresse de connexion MongoDB

---

