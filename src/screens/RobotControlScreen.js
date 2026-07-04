import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { sendRobotMotionCommand } from '../services/RobotMotionService';

export default function RobotControlScreen({ route, navigation }) {
  const routeIp = route.params?.robotIP;
  const [robotIP, setRobotIPState] = useState(routeIp || '');
  const [loadingIp, setLoadingIp] = useState(!routeIp);
  const [mode, setMode] = useState('automatic'); // automatique comme au démarrage Arduino
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState('');

  React.useEffect(() => {
    if (routeIp) return;
    (async () => {
      try {
        const saved = await AsyncStorage.getItem('robotIP');
        setRobotIpIfValid(saved || '');
      } finally {
        setLoadingIp(false);
      }
    })();
  }, [routeIp]);

  const setRobotIpIfValid = (ip) => {
    setRobotIPState(ip || '');
    if (!ip) {
      setFeedback('Configurez une IP (Dashboard ou Mes Robots).');
    }
  };

  const runCmd = useCallback(async (cmd) => {
    if (!robotIP) return;
    setBusy(cmd);
    setFeedback('');
    const res = await sendRobotMotionCommand(robotIP, cmd);
    setBusy(null);
    if (!res.ok) {
      setFeedback(res.error || 'Erreur');
      return;
    }
    const hint = typeof res.text === 'string' && res.text.includes('AUTO_BLOCKED');
    if (hint) setFeedback('Passez en mode Manuel pour ces commandes.');
  }, [robotIP]);

  const switchMode = useCallback(
    async (next) => {
      if (!robotIP || next === mode) return;
      setMode(next);
      await runCmd(next === 'automatic' ? 'AUTO' : 'MANUAL');
    },
    [runCmd, robotIP, mode]
  );

  const directionalPressIn = async (cmd) => {
    if (mode !== 'manual') return;
    await runCmd(cmd);
  };

  const directionalPressOut = async () => {
    if (mode !== 'manual') return;
    await runCmd('S');
  };

  const stopPress = async () => {
    await runCmd('S');
  };

  const manualInactive = mode !== 'manual';

  if (loadingIp) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color="#2E7DFF" />
        <Text style={styles.loaderText}>Chargement…</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity hitSlop={12} onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Contrôle robot</Text>
          <Text style={styles.subIp} numberOfLines={1}>{robotIP || '—'}</Text>
        </View>
        <TouchableOpacity
          hitSlop={12}
          onPress={async () => {
            try {
              const saved = await AsyncStorage.getItem('robotIP');
              setRobotIpIfValid(saved || '');
            } catch {
              /* ignore */
            }
          }}
        >
          <Ionicons name="refresh" size={22} color="#2E7DFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.modeSegment}>
        <TouchableOpacity
          style={[styles.modePill, mode === 'automatic' && styles.modePillActiveAuto]}
          onPress={() => switchMode('automatic')}
          disabled={!!busy || !robotIP}
        >
          <Ionicons
            name="flash-outline"
            size={18}
            color={mode === 'automatic' ? '#0f172a' : '#aaa'}
          />
          <Text style={[styles.modeLbl, mode === 'automatic' && styles.modeLblOn]}>Automatique</Text>
          <Text style={styles.modeHint}>Radar évitement</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modePill, mode === 'manual' && styles.modePillActiveManual]}
          onPress={() => switchMode('manual')}
          disabled={!!busy || !robotIP}
        >
          <Ionicons
            name="game-controller-outline"
            size={18}
            color={mode === 'manual' ? '#fff' : '#aaa'}
          />
          <Text style={[styles.modeLbl, mode === 'manual' && styles.modeLblManualOn]}>Manuel</Text>
          <Text style={styles.modeHint}>Touches directionnelles</Text>
        </TouchableOpacity>
      </View>

      {mode === 'automatic' ? (
        <View style={styles.infoCard}>
          <Ionicons name="information-circle-outline" size={22} color="#2E7DFF" />
          <Text style={styles.infoText}>
            En automatique le robot utilise le radar sur l’ESP32. Utilisez le mode Manuel pour diriger depuis le téléphone (comme la page web intégrée).
          </Text>
        </View>
      ) : null}

      <View style={styles.padWrap}>
        <Text style={[styles.padLabel, manualInactive && styles.padLabelDisabled]}>
          Commandes {!manualInactive ? '' : '(manuel requis)'}
        </Text>

        <Pressable
          style={({ pressed }) => [styles.dirBtn, manualInactive && styles.dirBtnDisabled, pressed && styles.pressed]}
          onPressIn={() => directionalPressIn('F')}
          onPressOut={directionalPressOut}
          disabled={manualInactive || !robotIP || !!busy}
        >
          <Ionicons name="arrow-up" size={26} color={manualInactive ? '#555' : '#fff'} />
        </Pressable>

        <View style={styles.midRow}>
          <Pressable
            style={({ pressed }) => [styles.dirBtn, manualInactive && styles.dirBtnDisabled, pressed && styles.pressed]}
            onPressIn={() => directionalPressIn('L')}
            onPressOut={directionalPressOut}
            disabled={manualInactive || !robotIP || !!busy}
          >
            <Ionicons name="arrow-back" size={26} color={manualInactive ? '#555' : '#fff'} />
          </Pressable>

          <Pressable style={styles.stopBtn} onPress={stopPress} disabled={!robotIP || !!busy}>
            <Ionicons name="stop" size={28} color="#fff" />
            <Text style={styles.stopTxt}>STOP</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.dirBtn, manualInactive && styles.dirBtnDisabled, pressed && styles.pressed]}
            onPressIn={() => directionalPressIn('R')}
            onPressOut={directionalPressOut}
            disabled={manualInactive || !robotIP || !!busy}
          >
            <Ionicons name="arrow-forward" size={26} color={manualInactive ? '#555' : '#fff'} />
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [styles.dirBtn, manualInactive && styles.dirBtnDisabled, pressed && styles.pressed]}
          onPressIn={() => directionalPressIn('B')}
          onPressOut={directionalPressOut}
          disabled={manualInactive || !robotIP || !!busy}
        >
          <Ionicons name="arrow-down" size={26} color={manualInactive ? '#555' : '#fff'} />
        </Pressable>
      </View>

      {busy ? (
        <View style={styles.busyBar}>
          <ActivityIndicator color="#2E7DFF" />
          <Text style={styles.busyTxt}>{busy}…</Text>
        </View>
      ) : null}

      {feedback ? (
        <View style={styles.feedWrap}>
          <Ionicons name="warning-outline" size={18} color="#fca5a5" />
          <Text style={styles.feedTxt}>{feedback}</Text>
        </View>
      ) : null}

      <View style={styles.footerSpacer}>
        {!robotIP ? (
          <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.navigate('Dashboard')}>
            <Text style={styles.linkBtnTxt}>Configurer l’IP depuis le tableau de bord</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#121212' },
  footerSpacer: { flex: 1, justifyContent: 'flex-end', paddingBottom: 16 },
  loaderWrap: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center' },
  loaderText: { marginTop: 10, color: '#888', fontSize: 14 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#1E1E1E',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    borderBottomWidth: 1,
    borderColor: '#2A2A2A',
  },
  backBtn: { padding: 4, marginRight: 4 },
  headerText: { flex: 1 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  subIp: { color: '#2E7DFF', fontSize: 13, fontFamily: 'monospace', marginTop: 2 },

  modeSegment: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    marginTop: 18,
  },
  modePill: {
    flex: 1,
    backgroundColor: '#1E1E1E',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#2A2A2A',
    alignItems: 'center',
  },
  modePillActiveAuto: {
    backgroundColor: '#22c55e',
    borderColor: '#16a34a',
  },
  modePillActiveManual: {
    backgroundColor: '#2E7DFF',
    borderColor: '#1d4ed8',
  },
  modeLbl: { color: '#ccc', fontWeight: '700', fontSize: 15, marginTop: 4 },
  modeLblOn: { color: '#0f172a' },
  modeLblManualOn: { color: '#fff' },
  modeHint: { color: '#888', fontSize: 11, marginTop: 2 },

  infoCard: {
    marginHorizontal: 16,
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2A2A2A',
  },
  infoText: { flex: 1, color: '#bbb', fontSize: 13, lineHeight: 18 },

  padWrap: { alignItems: 'center', marginTop: 22 },
  padLabel: { color: '#9ca3af', fontSize: 13, marginBottom: 10 },
  padLabelDisabled: { color: '#555' },

  dirBtn: {
    width: 88,
    height: 76,
    borderRadius: 16,
    backgroundColor: '#2E7DFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#1d4ed8',
  },
  dirBtnDisabled: {
    backgroundColor: '#252525',
    borderColor: '#333',
  },
  pressed: { opacity: 0.85 },

  midRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },

  stopBtn: {
    width: 100,
    height: 92,
    borderRadius: 16,
    backgroundColor: '#dc2626',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#991b1b',
  },
  stopTxt: { color: '#fff', fontWeight: '800', fontSize: 12, marginTop: 4 },

  busyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  busyTxt: { color: '#888', fontSize: 13 },

  feedWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginTop: 12,
    backgroundColor: '#7f1d1d44',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#7f2d2d',
  },
  feedTxt: { flex: 1, color: '#fecaca', fontSize: 13 },

  linkBtn: {
    marginHorizontal: 16,
    marginBottom: 24,
    backgroundColor: '#2E7DFF22',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#2E7DFF66',
    alignItems: 'center',
  },
  linkBtnTxt: { color: '#93c5fd', fontWeight: '600', fontSize: 14 },
});
