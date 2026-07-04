import React, { useState } from 'react';
import { Button, StyleSheet, Text, View, Vibration } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { parseWifiQR } from '../utils/parseWifiQR';

export default function ScanScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [error, setError] = useState('');
  const [detected, setDetected] = useState('');

  const handleBarCodeScanned = ({ data }) => {
    console.log('SCANNED DATA:', data);
    if (scanned) return;

    const parsed = parseWifiQR(data);

    if (!parsed) {
      setError('QR invalide ❌\nFormat attendu : WIFI:..., "SSID|password" ou "SSID PASSWORD"');
      setScanned(true);
      return;
    }

    // Feedback haptique
    Vibration.vibrate(100);

    setDetected(parsed.ssid);
    setError('');
    setScanned(true);

    // Petit délai pour l'expérience utilisateur
    setTimeout(() => {
      navigation.navigate('WifiSetup', {
        robotApSsid: parsed.ssid,
        robotApPassword: parsed.password,
      });
    }, 800);
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Demande permission caméra...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Permission caméra requise</Text>
        <Button title="Autoriser" onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
      />

      <View style={styles.overlay}>
        <Text style={styles.text}>📡 Scanne le QR du WIFI</Text>

        {!!detected && (
          <Text style={styles.success}>SSID détecté : {detected}</Text>
        )}
        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.buttonRow}>
          <View style={styles.buttonWrapper}>
            <Button
              title="Rescan"
              onPress={() => {
                setScanned(false);
                setError('');
                setDetected('');
              }}
            />
          </View>
          <View style={styles.buttonWrapper}>
            <Button
              title="Saisir manuellement"
              onPress={() => navigation.navigate('WifiSetup')}
              color="#4CAF50"
            />
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212' },
  camera: { flex: 1 },
  overlay: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#1E1E1ECC',
    padding: 16,
    borderRadius: 12,
  },
  text: {
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 16,
  },
  success: {
    color: '#4CAF50',
    marginBottom: 8,
    textAlign: 'center',
  },
  error: {
    color: '#ff6b6b',
    marginBottom: 8,
    textAlign: 'center',
    fontSize: 14,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
    padding: 20,
  },
  buttonRow: {
    flexDirection: 'column',
    gap: 10,
    marginTop: 8,
  },
  buttonWrapper: {
    width: '100%',
  },
});