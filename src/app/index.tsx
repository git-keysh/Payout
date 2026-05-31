import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function randomAmount() {
  return (Math.random() * 900 + 100).toFixed(2);
}

function randomCard() {
  return Array.from({length: 4}, () =>
    Math.floor(Math.random() * 9000 + 1000)
  ).join(' ');
}

function randomDelay() {
  return (Math.floor(Math.random() * 120) + 180) * 1000;
}

async function registerForPushNotifications() {
  if (!Device.isDevice) return;
  const { status: existing } = await Notifications.getPermissionsAsync();
  let finalStatus = existing;
  if (existing !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  return finalStatus === 'granted';
}

async function sendPayoutNotification() {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Payout Accepted ✅',
      body: `$${randomAmount()} TTD have been sent to FAV (${randomCard()})`,
      sound: true,
    },
    trigger: null,
  });
}

export default function Index() {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    registerForPushNotifications();

    const scheduleNext = () => {
      const delay = randomDelay();
      timeoutRef.current = setTimeout(async () => {
        await sendPayoutNotification();
        scheduleNext();
      }, delay);
    };

    scheduleNext();
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>💸 Payout Notifier</Text>
      <Text style={styles.sub}>Running in background...</Text>
      <Text style={styles.hint}>You can minimize this app.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 28, color: '#22d3ee', fontWeight: 'bold', marginBottom: 12 },
  sub: { fontSize: 16, color: '#94a3b8' },
  hint: { fontSize: 13, color: '#475569', marginTop: 8 },
});