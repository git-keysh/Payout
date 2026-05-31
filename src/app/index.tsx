import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput,
  TouchableOpacity, ScrollView, AppState, Platform
} from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const DEFAULTS = {
  minMinutes: '3',
  maxMinutes: '5',
  minAmount: '100',
  maxAmount: '999',
  title: 'Payout Accepted',
  description: 'TTD have been sent to FAV (428 8923 9502 4872 49)',
};

function randomBetween(min: number, max: number) {
  return (Math.random() * (max - min) + min).toFixed(2);
}

function randomCard() {
  return Array.from({length: 4}, () =>
    Math.floor(Math.random() * 9000 + 1000)
  ).join(' ');
}

async function registerForPushNotifications() {
  if (!Device.isDevice) return false;
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

export default function Index() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appState = useRef(AppState.currentState);

  const [minMinutes, setMinMinutes] = useState(DEFAULTS.minMinutes);
  const [maxMinutes, setMaxMinutes] = useState(DEFAULTS.maxMinutes);
  const [minAmount, setMinAmount] = useState(DEFAULTS.minAmount);
  const [maxAmount, setMaxAmount] = useState(DEFAULTS.maxAmount);
  const [title, setTitle] = useState(DEFAULTS.title);
  const [description, setDescription] = useState(DEFAULTS.description);
  const [saved, setSaved] = useState(false);
  const [permitted, setPermitted] = useState(false);

  // Load saved settings
  useEffect(() => {
    (async () => {
      try {
        const s = await AsyncStorage.getItem('settings');
        if (s) {
          const p = JSON.parse(s);
          setMinMinutes(p.minMinutes ?? DEFAULTS.minMinutes);
          setMaxMinutes(p.maxMinutes ?? DEFAULTS.maxMinutes);
          setMinAmount(p.minAmount ?? DEFAULTS.minAmount);
          setMaxAmount(p.maxAmount ?? DEFAULTS.maxAmount);
          setTitle(p.title ?? DEFAULTS.title);
          setDescription(p.description ?? DEFAULTS.description);
        }
      } catch {}
    })();
  }, []);

  // Request permissions
  useEffect(() => {
    registerForPushNotifications().then(setPermitted);
  }, []);

  // Schedule notifications, restart when app comes to foreground
  useEffect(() => {
    const schedule = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);

      const fire = async () => {
        const amount = randomBetween(parseFloat(minAmount), parseFloat(maxAmount));
        await Notifications.scheduleNotificationAsync({
          content: {
            title: title,
            body: `$${amount} ${description}`,
            sound: true,
          },
          trigger: null,
        });
        // Schedule next
        const minMs = parseFloat(minMinutes) * 60 * 1000;
        const maxMs = parseFloat(maxMinutes) * 60 * 1000;
        const delay = Math.random() * (maxMs - minMs) + minMs;
        timeoutRef.current = setTimeout(fire, delay);
      };

      const minMs = parseFloat(minMinutes) * 60 * 1000;
      const maxMs = parseFloat(maxMinutes) * 60 * 1000;
      const delay = Math.random() * (maxMs - minMs) + minMs;
      timeoutRef.current = setTimeout(fire, delay);
    };

    schedule();

    // Restart scheduler when app comes back to foreground
    const sub = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        schedule();
      }
      appState.current = next;
    });

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      sub.remove();
    };
  }, [minMinutes, maxMinutes, minAmount, maxAmount, title, description]);

  const saveSettings = async () => {
    await AsyncStorage.setItem('settings', JSON.stringify({
      minMinutes, maxMinutes, minAmount, maxAmount, title, description
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Payout Notifier</Text>
      <Text style={styles.status}>
        {permitted ? 'Notifications active' : 'Notifications not permitted'}
      </Text>

      <Text style={styles.section}>Timing (minutes)</Text>
      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Min</Text>
          <TextInput
            style={styles.input}
            value={minMinutes}
            onChangeText={setMinMinutes}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Max</Text>
          <TextInput
            style={styles.input}
            value={maxMinutes}
            onChangeText={setMaxMinutes}
            keyboardType="decimal-pad"
          />
        </View>
      </View>

      <Text style={styles.section}>Amount (TTD)</Text>
      <View style={styles.row}>
        <View style={styles.half}>
          <Text style={styles.label}>Min</Text>
          <TextInput
            style={styles.input}
            value={minAmount}
            onChangeText={setMinAmount}
            keyboardType="decimal-pad"
          />
        </View>
        <View style={styles.half}>
          <Text style={styles.label}>Max</Text>
          <TextInput
            style={styles.input}
            value={maxAmount}
            onChangeText={setMaxAmount}
            keyboardType="decimal-pad"
          />
        </View>
      </View>

      <Text style={styles.section}>Notification Text</Text>
      <Text style={styles.label}>Title</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
      />
      <Text style={styles.label}>Description (after amount)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={description}
        onChangeText={setDescription}
        multiline
      />

      <Text style={styles.preview}>
        Preview: "{title}" — $247.83 {description}
      </Text>

      <TouchableOpacity style={styles.button} onPress={saveSettings}>
        <Text style={styles.buttonText}>{saved ? 'Saved!' : 'Save Settings'}</Text>
      </TouchableOpacity>

      <Text style={styles.hint}>Keep app open for notifications to fire.{'\n'}Minimizing may stop them depending on your phone.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: '#0f172a' },
  container: { padding: 24, paddingTop: 60 },
  heading: { fontSize: 26, color: '#22d3ee', fontWeight: 'bold', marginBottom: 4 },
  status: { fontSize: 13, color: '#4ade80', marginBottom: 24 },
  section: { fontSize: 16, color: '#e2e8f0', fontWeight: '600', marginTop: 20, marginBottom: 8 },
  label: { fontSize: 13, color: '#94a3b8', marginBottom: 4 },
  row: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  input: {
    backgroundColor: '#1e293b', color: '#f1f5f9', borderRadius: 8,
    padding: 12, fontSize: 15, marginBottom: 8,
    borderWidth: 1, borderColor: '#334155'
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  preview: { fontSize: 12, color: '#64748b', marginTop: 12, fontStyle: 'italic' },
  button: {
    backgroundColor: '#22d3ee', borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 24
  },
  buttonText: { color: '#0f172a', fontWeight: 'bold', fontSize: 16 },
  hint: { fontSize: 12, color: '#475569', marginTop: 20, textAlign: 'center', lineHeight: 18 },
});