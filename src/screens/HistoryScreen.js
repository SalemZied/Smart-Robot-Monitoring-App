import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Button,
  StyleSheet,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import apiService from '../services/ApiService';

const screenWidth = Dimensions.get('window').width;

export default function HistoryScreen() {
  const [data, setData] = useState([]);
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const history = await apiService.getHistory(24);
    if (history?.data) {
      setData(history.data.reverse());
    }

    const statsData = await apiService.getStats(24);
    if (statsData) setStats(statsData);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [loadData]);

  const recentData = data.slice(-10);
  const chartData = {
    labels: recentData.map((d) => {
      const date = new Date(d.receivedAt);
      return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    }),
    datasets: [
      {
        data: recentData.map((d) => d.temperature || 0),
        color: () => '#22c55e',
        strokeWidth: 2,
      },
    ],
  };

  return (
    <ScrollView
      style={styles.container}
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
      <Text style={styles.title}>Historique</Text>

      {stats && (
        <View style={styles.statsBox}>
          <Text style={styles.statsText}>
            Enregistrements: {stats.count || 0}
          </Text>
          <Text style={styles.statsText}>
            Temp moy: {stats.avgTemp?.toFixed(1)}°C (min: {stats.minTemp?.toFixed(1)}, max: {stats.maxTemp?.toFixed(1)})
          </Text>
          <Text style={styles.statsText}>
            Hum moy: {stats.avgHum?.toFixed(1)}%
          </Text>
          <Text style={styles.statsText}>
            Gaz moy: {stats.avgGas?.toFixed(0)}
          </Text>
        </View>
      )}

      {recentData.length > 1 && (
        <LineChart
          data={chartData}
          width={screenWidth - 32}
          height={220}
          chartConfig={{
            backgroundColor: '#1E1E1E',
            backgroundGradientFrom: '#1E1E1E',
            backgroundGradientTo: '#1E1E1E',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`,
            labelColor: () => '#9ca3af',
            style: { borderRadius: 8 },
            propsForDots: { r: '4', strokeWidth: '2', stroke: '#22c55e' },
          }}
          bezier
          style={styles.chart}
        />
      )}

      {data.slice(-20).reverse().map((item, index) => (
        <View key={index} style={styles.row}>
          <Text style={styles.time}>
            {new Date(item.receivedAt).toLocaleTimeString()}
          </Text>
          <Text style={styles.values}>
            {item.temperature?.toFixed(1)}°C | {item.humidity?.toFixed(1)}% | A0:{item.gasA0} | D0:{item.gasD0}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, backgroundColor: '#121212' },
  title: { fontSize: 22, fontWeight: '700', marginBottom: 12, color: '#fff' },
  statsBox: {
    backgroundColor: '#1E1E1E',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    gap: 4,
  },
  statsText: { color: '#e2e8f0', fontSize: 14 },
  chart: { marginVertical: 12, borderRadius: 8 },
  row: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2A2A2A',
  },
  time: { fontWeight: '600', color: '#9ca3af', marginBottom: 2 },
  values: { fontSize: 14, color: '#e2e8f0' },
});