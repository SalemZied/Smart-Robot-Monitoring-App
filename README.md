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

## 🤖 Robot autonome

<p align="center">
  <img src="images/RobotAutonome.jpg" alt="Robot autonome du projet" width="650" />
</p>

## 📱 Aperçu de l’application

Les captures ci-dessous présentent les principales étapes d’utilisation de l’application, dans l’ordre du parcours : ajout d’un appareil, configuration Wi-Fi, sélection d’un robot, consultation des données et contrôle du robot.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="images/image%205.jpg" alt="Écran d’accueil RobotRadar" width="220" />
      <br />
      <strong>1. Accueil — RobotRadar</strong>
      <br />
      Ajouter un nouveau robot ou accéder à un appareil déjà configuré.
    </td>
    <td align="center" width="50%">
      <img src="images/image%201.jpg" alt="Écran de scan Wi-Fi" width="220" />
      <br />
      <strong>2. Scan Wi-Fi</strong>
      <br />
      Scanner le QR code Wi-Fi du robot ou saisir les informations manuellement.
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="images/image%206.jpg" alt="Formulaire de configuration Wi-Fi" width="220" />
      <br />
      <strong>3. Configuration Wi-Fi</strong>
      <br />
      Renseigner le nom du réseau (SSID) et son mot de passe, puis envoyer les paramètres au robot.
    </td>
    <td align="center" width="50%">
      <img src="images/image%207.jpg" alt="Liste des robots enregistrés" width="220" />
      <br />
      <strong>4. Mes robots</strong>
      <br />
      Consulter les robots enregistrés et accéder à l’appareil souhaité.
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="images/image%202.jpg" alt="Tableau de bord du robot" width="220" />
      <br />
      <strong>5. Tableau de bord</strong>
      <br />
      Suivre l’état de connexion ainsi que les mesures de température, d’humidité et de gaz.
    </td>
    <td align="center" width="50%">
      <img src="images/image%203.jpg" alt="Historique des mesures et graphique" width="220" />
      <br />
      <strong>6. Historique</strong>
      <br />
      Consulter les relevés enregistrés, les statistiques et l’évolution des mesures.
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="images/image%204.jpg" alt="Contrôle automatique du robot" width="220" />
      <br />
      <strong>7. Contrôle automatique</strong>
      <br />
      Activer le mode automatique avec le radar d’évitement d’obstacles.
    </td>
    <td align="center" width="50%">
      <img src="images/image%208.jpg" alt="Contrôle manuel du robot" width="220" />
      <br />
      <strong>8. Contrôle manuel</strong>
      <br />
      Diriger le robot à l’aide des commandes directionnelles et du bouton STOP.
    </td>
  </tr>
</table>
