import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import wifiService from '../services/WiFiService';
import mqttService from '../services/MQTTService';
import { buildURLs, NETWORK_CONFIG, computeBackoffDelay } from '../config/network';
import { checkRobotReachable, isNetworkConnected } from '../utils/network';
import apiService from '../services/ApiService';

const SensorCard = React.memo(({ label, value, unit }) => (
  <View style={styles.card}>
    <Text style={styles.cardTitle}>{label}</Text>
    <Text style={styles.cardValue}>{value} {unit}</Text>
  </View>
));

export default function DashboardScreen({ navigation }) {
  const [status, setStatus] = useState('DISCONNECTED');
  const [mqttStatus, setMqttStatus] = useState('OFF'); 
  const [errorMsg, setErrorMsg] = useState('');
  const [sensors, setSensors] = useState({});
  const [robotIP, setRobotIP] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const stateRef = useRef({
    isConnecting: false,
    reconnectTimer: null,
    retryCount: 0,
    disconnectRequested: false,
    currentIP: '',
  });

  const lastSavedAtRef = useRef(0);

  const clearReconnectTimer = () => {
    if (stateRef.current.reconnectTimer) {
      clearTimeout(stateRef.current.reconnectTimer);
      stateRef.current.reconnectTimer = null;
    }
  };

  const isConnected = status === 'CONNECTED';
  const isConnectingState =
    status === 'CONNECTING' ||
    status === 'RECONNECTING' ||
    mqttStatus === 'CONNECTING';

  const saveToDatabase = async (data) => {
    const now = Date.now();
    if (now - lastSavedAtRef.current < 10000) return;

    if (
      data.temperature === undefined &&
      data.humidity === undefined &&
      data.gasA0 === undefined
    ) {
      return;
    }

    await apiService.saveSensorData(data);
    lastSavedAtRef.current = now;
  };

  const connectPipeline = useCallback(
    async (ip) => {
      if (stateRef.current.isConnecting || stateRef.current.disconnectRequested)
        return;
      stateRef.current.isConnecting = true;
      setIsBusy(true);
      clearReconnectTimer();

      try {
        setErrorMsg('');
        setRobotIP(ip);
        stateRef.current.currentIP = ip;

        const hasWiFi = await isNetworkConnected();
        if (!hasWiFi)
          throw new Error('Smartphone non connecté en WiFi local');

        const reachability = await checkRobotReachable(ip);
        if (!reachability.ok) {
          console.warn(
            '[Dashboard] HTTP reachability failed, trying direct WebSocket connect'
          );
        }

        const wsConnected = await wifiService.connect(ip);
        if (!wsConnected)
          throw new Error('Échec connexion WebSocket robot');

        const mqttUrl = buildURLs(ip).mqtt;
        if (mqttUrl) {
          setMqttStatus('CONNECTING');
          try {
            const mqttConnected = await mqttService.connect(mqttUrl);
            if (mqttConnected) {
              setMqttStatus('CONNECTED');
            } else {
              setMqttStatus('OFF');
              console.warn('[Dashboard] MQTT indisponible (mode WebSocket uniquement)');
            }
          } catch (mqttErr) {
            setMqttStatus('OFF');
            console.warn('[Dashboard] MQTT erreur:', mqttErr.message);
          }
        } else {
          setMqttStatus('OFF');
        }

        stateRef.current.retryCount = 0;
      } catch (error) {
        setErrorMsg(error.message);
        const retry = stateRef.current.retryCount;
        if (
          !stateRef.current.disconnectRequested &&
          retry < NETWORK_CONFIG.MAX_CONNECTION_RETRIES
        ) {
          const delay = computeBackoffDelay(retry);
          stateRef.current.retryCount += 1;
          stateRef.current.reconnectTimer = setTimeout(
            () => connectPipeline(ip),
            delay
          );
        }
      } finally {
        stateRef.current.isConnecting = false;
        setIsBusy(false);
      }
    },
    []
  );

  useEffect(() => {
    stateRef.current.disconnectRequested = false;

    wifiService.onStatusChange = (next, message) => {
      setStatus(next);
      if (message) setErrorMsg(message);
      if (
        next === 'ERROR' &&
        !stateRef.current.disconnectRequested &&
        stateRef.current.currentIP
      ) {
        connectPipeline(stateRef.current.currentIP);
      }
    };

    wifiService.onMessage = (payload) => {
      if (payload && typeof payload === 'object') {
        setSensors((prev) => {
          const merged = { ...prev, ...payload };
          saveToDatabase(merged);
          return merged;
        });
      }
    };

    mqttService.onStatusChange = (next, message) => {
      setMqttStatus(next);
      if (message && next === 'ERROR') {
        console.warn('[Dashboard] MQTT event error:', message);
      }
    };

    mqttService.onMessage = (payload) => {
      setSensors((prev) => {
        const merged = { ...prev, ...payload };
        saveToDatabase(merged);
        return merged;
      });
    };

    (async () => {
      const savedIP = await AsyncStorage.getItem('robotIP');
      if (!savedIP) {
        setErrorMsg('Aucune IP robot sauvegardée');
        navigation.replace('ApiKey');
        return;
      }
      await connectPipeline(savedIP);
    })();

    return () => {
      stateRef.current.disconnectRequested = true;
      clearReconnectTimer();
      wifiService.onStatusChange = null;
      wifiService.onMessage = null;
      mqttService.onStatusChange = null;
      mqttService.onMessage = null;
      mqttService.disconnect();
      wifiService.disconnect();
    };
  }, [connectPipeline, navigation]);

  const handleDisconnect = useCallback(() => {
    stateRef.current.disconnectRequested = true;
    clearReconnectTimer();
    mqttService.disconnect();
    wifiService.disconnect();
    setMqttStatus('OFF');
    setStatus('DISCONNECTED');
    navigation.replace('Scan');
  }, [navigation]);

  const handleManualConnect = useCallback(async () => {
    if (!robotIP || isBusy || stateRef.current.isConnecting) return;
    stateRef.current.disconnectRequested = false;
    await connectPipeline(robotIP);
  }, [connectPipeline, isBusy, robotIP]);

  const statusIndicator = useMemo(
    () => `${status}${errorMsg ? ` - ${errorMsg}` : ''}`,
    [status, errorMsg]
  );

  const connectionLabel = useMemo(() => {
    if (isConnected) return 'Carte connectée';
    if (isConnectingState) return 'Connexion en cours...';
    return 'Carte déconnectée';
  }, [isConnected, isConnectingState]);

  const statusColor = useMemo(() => {
    if (isConnected) return '#22c55e';
    return '#ef4444';
  }, [isConnected]);

  // Couleur du statut MQTT
  const mqttColor = useMemo(() => {
    if (mqttStatus === 'CONNECTED') return '#22c55e';
    if (mqttStatus === 'CONNECTING') return '#f59e0b';
    return '#6b7280'; // gris pour OFF / UNAVAILABLE
  }, [mqttStatus]);

  const getGasD0Display = (val) => {
    if (val === undefined || val === null) return '--';
    if (val === true || val === 'HIGH' || val === 1) return 'HIGH';
    if (val === false || val === 'LOW' || val === 0) return 'LOW';
    return String(val).toUpperCase();
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);

    if (!isConnected && robotIP) {
      await connectPipeline(robotIP);
    } else if (isConnected && robotIP) {
      wifiService.send(JSON.stringify({ type: 'ping' }));
    }

    setTimeout(() => setRefreshing(false), 1500);
  }, [isConnected, robotIP, connectPipeline]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#22c55e"
          colors={['#22c55e']}
          progressBackgroundColor="#1E1E1E"
        />
      }
    >
      <Text style={styles.title}>Robot Dashboard</Text>

      <View style={styles.connectionRow}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={styles.connectionText}>{connectionLabel}</Text>
      </View>

      <Text style={styles.status}>{statusIndicator}</Text>

      {/* MQTT status en grisé, pas une erreur */}
      <Text style={[styles.mqtt, { color: mqttColor }]}>
        MQTT: {mqttStatus}
      </Text>

      <Text style={styles.ipText}>IP: {robotIP || '--'}</Text>

      {isBusy ? <ActivityIndicator size="large" color="#22c55e" /> : null}

      <View style={styles.grid}>
        <SensorCard
          label="Température"
          value={sensors.temperature ?? '--'}
          unit="°C"
        />
        <SensorCard
          label="Humidité"
          value={sensors.humidity ?? '--'}
          unit="%"
        />
        <SensorCard
          label="Gaz"
          value={sensors.gasA0 ?? '--'}
          unit="ppm"
        />
        <SensorCard
          label="Gaz status"
          value={getGasD0Display(sensors.gasD0)}
          unit=""
        />
      </View>

      {!isConnected ? (
        <Button
          title={isConnectingState ? 'Reconnecting...' : 'Connect / Reconnect'}
          onPress={handleManualConnect}
          disabled={isBusy || isConnectingState}
        />
      ) : null}

      <Button title="Voir Historique" onPress={() => navigation.navigate('History')} />
      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.controlCta, !robotIP && { opacity: 0.45 }]}
        onPress={() =>
          navigation.navigate('RobotControl', { robotIP: robotIP || undefined })
        }
        disabled={!robotIP}
      >
        <Text style={styles.controlCtaText}>Contrôle robot</Text>
        <Text style={styles.controlCtaSub}>Manuel / automatique (HTTP)</Text>
      </TouchableOpacity>
      <Button title="Disconnect" onPress={handleDisconnect} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 12, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '700', color: '#9ca3af' },
  status: { fontSize: 14, color: '#fff' },
  mqtt: { fontSize: 14 },
  ipText: { fontSize: 14, color: '#9ca3af' },
  connectionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusDot: { width: 12, height: 12, borderRadius: 999 },
  connectionText: { fontSize: 15, fontWeight: '600', color: '#fff' },
  grid: { gap: 8 },
  card: { backgroundColor: '#f1f5f9', padding: 12, borderRadius: 8 },
  cardTitle: { fontWeight: '600' },
  cardValue: { fontSize: 18 },
  controlCta: {
    backgroundColor: '#2E7DFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    opacity: 1,
  },
  controlCtaText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  controlCtaSub: { color: '#e0e7ff', fontSize: 12, marginTop: 4 },
});