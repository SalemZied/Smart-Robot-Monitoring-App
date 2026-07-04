import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRobot } from '../context/RobotContext';
import { validateIP } from '../utils/network';
import ApiService from '../services/ApiService';

export default function ApiKeyScreen({ navigation }) {
  const [robotName, setRobotName] = useState('');
  const [robotIPInput, setRobotIPInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setRobotIP } = useRobot();

  useEffect(() => {
    const loadStoredData = async () => {
      const [ip, name] = await AsyncStorage.multiGet(['robotIP', 'robotName']);
      if (ip[1]) setRobotIPInput(ip[1]);
      if (name[1]) setRobotName(name[1]);
    };
    loadStoredData();
  }, []);

  const onConnect = async () => {
    const trimmedIP = robotIPInput.trim();
    const trimmedName = robotName.trim();

    if (!trimmedName) return setError('Veuillez entrer un nom de robot');
    if (!trimmedIP) return setError("Veuillez entrer l'adresse IP du robot");
    if (!validateIP(trimmedIP)) return setError('Format IP invalide (ex: 192.168.1.100)');

    setLoading(true);
    setError('');

    try {
      // 1. Enregistrer dans MongoDB via le backend
      await ApiService.registerRobot({ name: trimmedName, ip: trimmedIP });

      // 2. Sauvegarder localement pour la reconnexion auto
      await AsyncStorage.multiSet([
        ['robotIP', trimmedIP],
        ['robotName', trimmedName],
        ['lastConnectedAt', new Date().toISOString()],
      ]);

      setRobotIP(trimmedIP);
      navigation.replace('Dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Erreur lors de la sauvegarde';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Configurer le robot</Text>

      <Text style={styles.label}>Nom du robot</Text>
      <TextInput
        style={styles.input}
        value={robotName}
        onChangeText={(v) => { setRobotName(v); setError(''); }}
        placeholder="Robot-A20"
        placeholderTextColor="#777"
        autoCapitalize="words"
        autoCorrect={false}
      />

      <Text style={styles.label}>Adresse IP du robot</Text>
      <TextInput
        style={styles.input}
        value={robotIPInput}
        onChangeText={(v) => { setRobotIPInput(v); setError(''); }}
        placeholder="192.168.1.16"
        placeholderTextColor="#777"
        keyboardType="numeric"
        autoCapitalize="none"
        autoCorrect={false}
      />

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={onConnect}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Enregistrer & Connecter</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 16, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 22, marginBottom: 24, fontWeight: '700', textAlign: 'center' },
  label: { color: '#aaa', fontSize: 14, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#1E1E1E', color: '#fff', padding: 14, borderRadius: 12, fontSize: 16 },
  error: { color: '#ff6b6b', marginTop: 12, textAlign: 'center' },
  button: { backgroundColor: '#2E7DFF', marginTop: 24, padding: 16, borderRadius: 14, alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});