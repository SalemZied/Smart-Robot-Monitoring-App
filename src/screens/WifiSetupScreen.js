import React, { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function WifiSetupScreen({ navigation, route }) {
  const [ssid, setSsid] = useState(route?.params?.robotApSsid || '');
  const [password, setPassword] = useState(route?.params?.robotApPassword || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const sendConfig = async () => {
    if (!ssid || !password) {
      setMessage('Entre SSID et mot de passe');
      return;
    }

    setLoading(true);
    setMessage('Envoi de la configuration...');

    fetch('http://192.168.4.1/configure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ssid, password }),
    }).catch(() => {
      // Expected if ESP32 closes AP immediately
    });

    setTimeout(() => setMessage('Connexion en cours... Reconnecte-toi au WiFi maison'), 3000);
    setTimeout(() => {
      setLoading(false);
      navigation.replace('ApiKey');
    }, 4000);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>SSID</Text>
      <TextInput style={styles.input} value={ssid} onChangeText={setSsid} placeholder="MonWiFi" placeholderTextColor="#777" />
      <Text style={styles.label}>Mot de passe</Text>
      <TextInput style={styles.input} secureTextEntry value={password} onChangeText={setPassword} placeholder="********" placeholderTextColor="#777" />
      <TouchableOpacity style={styles.button} onPress={sendConfig}>
        <Text style={styles.buttonText}>Envoyer au robot</Text>
      </TouchableOpacity>
      {loading && <ActivityIndicator color="#fff" style={{ marginTop: 12 }} />}
      {!!message && <Text style={styles.msg}>{message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 16 },
  label: { color: '#fff', marginBottom: 8, marginTop: 10, fontSize: 16 },
  input: { backgroundColor: '#1E1E1E', color: '#fff', borderRadius: 12, padding: 14, fontSize: 16 },
  button: { backgroundColor: '#2E7DFF', marginTop: 20, padding: 16, borderRadius: 14, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  msg: { color: '#ddd', marginTop: 12, textAlign: 'center' },
});
