import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text, useAppFont } from './src/font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from './src/HomeScreen';
import type { Item, Profile } from './src/logic';
import { ProfileScreen } from './src/ProfileScreen';
import { deleteItems, loadAll, saveItem, saveProfile } from './src/storage';
import { WelcomeScreen } from './src/WelcomeScreen';

export default function App() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [adding, setAdding] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  // Logging out marks a profile, so at most one is unmarked: the one in use.
  const profile = profiles.find((p) => !p.signedOut) ?? null;
  const [ready, setReady] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const fontReady = useAppFont();

  const load = useCallback(() => {
    setError('');
    loadAll()
      .then((data) => { setProfiles(data.profiles); setItems(data.items); setReady(true); })
      .catch(() => setError('I could not open your saved data. Tap here to try again.'));
  }, []);
  useEffect(load, [load]);

  const keepItem = async (item: Item) => {
    try {
      await saveItem(item);
      setItems((all) => [...all.filter((i) => i.id !== item.id), item]);
      setError('');
      return true;
    } catch {
      setError('That was not saved. Please try again.');
      return false;
    }
  };

  const removeItems = async (ids: string[]) => {
    try {
      await deleteItems(ids);
      setItems((all) => all.filter((i) => !ids.includes(i.id)));
      setError('');
      return true;
    } catch {
      setError('That was not deleted. Please try again.');
      return false;
    }
  };

  const keepProfile = async (next: Profile) => {
    try {
      await saveProfile(next);
      setProfiles((all) => (all.some((p) => p.id === next.id) ? all.map((p) => (p.id === next.id ? next : p)) : [...all, next]));
      setAdding(false);
      setEditing(false);
      setError('');
    } catch {
      setError('Your profile was not saved. Please try again.');
    }
  };

  return (
    <SafeAreaProvider>
      <StatusBar style={profile?.mode === 'dark' ? 'light' : profile?.mode === 'light' ? 'dark' : 'auto'} />
      {!ready || !fontReady ? (
        <View style={styles.center}>{!error && <ActivityIndicator size="large" />}</View>
      ) : adding || !profiles.length ? (
        <ProfileScreen profile={null} onSave={keepProfile} onCancel={adding ? () => setAdding(false) : undefined} />
      ) : !profile ? (
        <WelcomeScreen profiles={profiles} onContinue={(p) => keepProfile({ ...p, signedOut: false })} onAdd={() => setAdding(true)} />
      ) : editing ? (
        <ProfileScreen profile={profile} onSave={keepProfile} onCancel={() => setEditing(false)} />
      ) : (
        <HomeScreen profile={profile} items={items.filter((i) => i.userId === profile.id)} onSave={keepItem} onDelete={removeItems} onSettings={() => setEditing(true)} onLogout={() => keepProfile({ ...profile, signedOut: true })} />
      )}
      {!!error && (
        <Text accessibilityRole="alert" onPress={ready ? () => setError('') : load} style={styles.error}>{error}</Text>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  error: { position: 'absolute', top: 60, left: 20, right: 20, padding: 14, borderRadius: 14, overflow: 'hidden', backgroundColor: '#B3261E', color: '#fff', fontWeight: '700', textAlign: 'center' },
});
