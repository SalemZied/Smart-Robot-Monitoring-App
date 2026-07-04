import React, { useEffect, useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { useRobot } from '../context/RobotContext';
import ApiService from '../services/ApiService';
import { Ionicons } from '@expo/vector-icons'; 

export default function DevicesScreen({ navigation }) {
  const [robots, setRobots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { setRobotIP } = useRobot();

  const fetchRobots = async () => {
    try {
      const data = await ApiService.getRobots();
      setRobots(data);
    } catch (err) {
      Alert.alert('Erreur', 'Impossible de charger les robots');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      fetchRobots();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchRobots();
  };

  const connectToRobot = async (robot) => {
    try {
      await AsyncStorage.multiSet([
        ['robotIP', robot.ip],
        ['robotName', robot.name],
        ['lastConnectedAt', new Date().toISOString()],
      ]);
      setRobotIP(robot.ip);
      navigation.replace('Dashboard');
    } catch (err) {
      Alert.alert('Erreur', 'Sauvegarde locale échouée');
    }
  };

  const deleteRobot = async (id) => {
    Alert.alert(
      'Supprimer ?',
      'Ce robot sera retiré de la base de données.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await ApiService.deleteRobot(id);
              setRobots((prev) => prev.filter((r) => r._id !== id));
            } catch (err) {
              Alert.alert('Erreur', 'Suppression échouée');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Ionicons name="hardware-chip-outline" size={22} color="#2E7DFF" />
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.robotName}>{item.name}</Text>
          <Text style={styles.robotIP}>{item.ip}</Text>
        </View>
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.date}>
          {item.updatedAt
            ? new Date(item.updatedAt).toLocaleDateString('fr-FR')
            : 'Date inconnue'}
        </Text>
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.btn, styles.btnDanger]}
            onPress={() => deleteRobot(item._id)}
          >
            <Ionicons name="trash-outline" size={16} color="#ff6b6b" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.btn, styles.btnPrimary]}
            onPress={() => connectToRobot(item)}
          >
            <Text style={styles.btnPrimaryText}>Accéder</Text>
            <Ionicons name="arrow-forward" size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E7DFF" />
        <Text style={styles.loadingText}>Chargement des robots...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mes Robots</Text>
        <Text style={styles.headerSubtitle}>{robots.length} appareil(s) enregistré(s)</Text>
      </View>

      <FlatList
        data={robots}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2E7DFF" />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="wifi-outline" size={48} color="#555" />
            <Text style={styles.emptyText}>Aucun robot trouvé</Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => navigation.navigate('ApiKey')}
            >
              <Text style={styles.addBtnText}>+ Ajouter un robot</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  center: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#aaa',
    marginTop: 12,
    fontSize: 14,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: '#1E1E1E',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#888',
    fontSize: 14,
    marginTop: 4,
  },
  list: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#2E7DFF22',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardInfo: {
    flex: 1,
  },
  robotName: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  robotIP: {
    color: '#2E7DFF',
    fontSize: 14,
    marginTop: 2,
    fontFamily: 'monospace',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#2A2A2A',
    paddingTop: 12,
  },
  date: {
    color: '#666',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    gap: 6,
  },
  btnDanger: {
    backgroundColor: '#ff6b6b22',
  },
  btnPrimary: {
    backgroundColor: '#2E7DFF',
  },
  btnPrimaryText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  empty: {
    alignItems: 'center',
    marginTop: 100,
  },
  emptyText: {
    color: '#666',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  addBtn: {
    backgroundColor: '#2E7DFF',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 15,
  },
});