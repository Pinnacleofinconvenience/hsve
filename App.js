import { useEffect, useState } from 'react';
import { ActionSheetIOS, Alert, FlatList, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import offers from './offers';

const KEY = 'claimed';
const RANK = { account: 1, purchase: 2, spend: 3 };
const KINDS = { account: 'Account required', purchase: 'Previous purchase', spend: 'Spend / group purchase' };
const ICON = { food: '🍰', drink: '🥤', beauty: '💄', points: '⭐', activity: '🎯' };
const CHIPS = { all: 'All offers', account: 'Account only', purchase: 'Previous purchase', spend: 'Spend required', reported: 'Verify first' };
const MENUS = {
  sort: { easy: 'Easiest requirements', name: 'Name A–Z', value: 'Best freebie first', confidence: 'Most reliable info' },
  where: { all: 'Any location', store: 'In-store', online: 'App / online', both: 'In-store or online' },
  type: { all: 'All types', food: 'Food', drink: 'Drinks', beauty: 'Beauty / retail', points: 'Points / credit', activity: 'Activities' },
};
const START = { q: '', chip: 'all', sort: 'easy', where: 'all', type: 'all', hide: false };
const LIGHT = { bg: '#efedfb', card: '#ffffff', ink: '#241a45', muted: '#655e80', line: '#cfc9ea', accent: '#5436cf', on: '#ffffff' };
const DARK = { bg: '#18132e', card: '#261f45', ink: '#f3f0ff', muted: '#b6afd4', line: '#473d70', accent: '#b7a5ff', on: '#1b1238' };
const trust = (o) => (o.status === 'Reported' ? '◐ Verify first' : '● Documented');

export default function App() {
  const c = useColorScheme() === 'dark' ? DARK : LIGHT;
  const s = styles(c);
  const [tab, setTab] = useState('Offers');
  const [f, setF] = useState(START);
  const [claimed, setClaimed] = useState([]);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v && setClaimed(JSON.parse(v))).catch(() => {});
  }, []);
  const update = (next) => {
    setClaimed(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
  };
  const toggle = (id) => update(claimed.includes(id) ? claimed.filter((x) => x !== id) : [...claimed, id]);
  const set = (key, value) => setF((p) => ({ ...p, [key]: value }));
  const pick = (key) => {
    const ids = Object.keys(MENUS[key]);
    ActionSheetIOS.showActionSheetWithOptions(
      { options: [...ids.map((i) => MENUS[key][i]), 'Cancel'], cancelButtonIndex: ids.length },
      (i) => i < ids.length && set(key, ids[i])
    );
  };

  const q = f.q.trim().toLowerCase();
  const rows = offers
    .filter((o) =>
      (!q || [o.name, o.reward, o.req, o.place, o.note, o.type].join(' ').toLowerCase().includes(q)) &&
      (f.where === 'all' || o.where === f.where) &&
      (f.type === 'all' || o.type === f.type) &&
      (f.chip === 'all' || (f.chip === 'reported' ? o.status === 'Reported' : o.kind === f.chip)) &&
      !(f.hide && claimed.includes(o.id)))
    .sort((a, b) =>
      f.sort === 'name' ? a.name.localeCompare(b.name)
      : f.sort === 'value' ? b.value - a.value
      : f.sort === 'confidence' ? b.confidence - a.confidence
      : RANK[a.kind] - RANK[b.kind] || b.confidence - a.confidence || a.name.localeCompare(b.name));

  const button = (label, onPress, active) => (
    <Pressable key={label} onPress={onPress} style={[s.button, active && s.active]}>
      <Text style={[s.buttonText, active && { color: c.on }]}>{label}</Text>
    </Pressable>
  );
  const card = ({ item: o }) => {
    const done = claimed.includes(o.id);
    return (
      <View style={s.ticket}>
        <Pressable style={s.main} onPress={() => setOpen(o)}>
          <Text style={s.name}>{ICON[o.type]} {o.name}</Text>
          <Text style={s.text}>{o.reward}</Text>
          <Text style={s.muted}>{KINDS[o.kind]}{'\n'}{trust(o)}</Text>
        </Pressable>
        <Pressable style={[s.stub, done && s.done]} onPress={() => toggle(o.id)}>
          <Text style={[s.stubText, done && { color: '#241a45' }]}>{done ? '✓\nClaimed' : 'Mark\nclaimed'}</Text>
        </Pressable>
      </View>
    );
  };
  const reset = () => Alert.alert('Start a new birthday year?', 'This clears all your claimed offers.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: () => update([]) },
  ]);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <StatusBar style="auto" />
        {tab === 'Offers' && (
          <>
            <View style={s.pad}>
              <Text style={s.title}>Birthday Freebies</Text>
              <Text style={s.muted}>Vancouver & Canada</Text>
              <TextInput style={s.search} placeholder="Search brand, reward, requirement" placeholderTextColor={c.muted}
                value={f.q} onChangeText={(v) => set('q', v)} clearButtonMode="while-editing" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {Object.entries(CHIPS).map(([k, v]) => button(v, () => set('chip', k), f.chip === k))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {Object.keys(MENUS).map((k) => button(`${MENUS[k][f[k]]} ▾`, () => pick(k)))}
                {button('Reset', () => setF(START))}
              </ScrollView>
              <View style={s.row}>
                <Text style={s.muted}>Showing {rows.length} of {offers.length}</Text>
                <View style={s.row}>
                  <Text style={s.muted}>Hide claimed </Text>
                  <Switch value={f.hide} onValueChange={(v) => set('hide', v)} />
                </View>
              </View>
            </View>
            <FlatList data={rows} renderItem={card} keyExtractor={(o) => o.id} extraData={claimed} contentContainerStyle={s.pad}
              ListEmptyComponent={<Text style={s.text}>No offers match those filters. Try broadening your search.</Text>} />
          </>
        )}
        {tab === 'Claimed' && (
          <FlatList data={offers.filter((o) => claimed.includes(o.id))} renderItem={card} keyExtractor={(o) => o.id} contentContainerStyle={s.pad}
            ListHeaderComponent={
              <View>
                <Text style={s.title}>Claim tracker</Text>
                <Text style={s.text}>{claimed.length} of {offers.length} marked claimed</Text>
                <View style={s.track}><View style={[s.fill, { width: `${(claimed.length / offers.length) * 100}%` }]} /></View>
              </View>
            }
            ListEmptyComponent={<Text style={s.muted}>Nothing claimed yet. Tap “Mark claimed” on an offer.</Text>}
            ListFooterComponent={button('Start a new birthday year', reset)} />
        )}
        {tab === 'Info' && (
          <ScrollView contentContainerStyle={s.pad}>
            <Text style={s.title}>Good to know</Text>
            <Text style={s.text}>“Documented” and “Verify first” show how reliable each listing’s information is. The default order puts the offers with the fewest hoops first.</Text>
            <Text style={s.text}>This is a practical starter directory, not a guarantee that every offer is active at every branch. Rewards and eligibility can change. Check the brand’s app or official terms before travelling.</Text>
          </ScrollView>
        )}
        <View style={s.tabs}>
          {['Offers', 'Claimed', 'Info'].map((t) => (
            <Pressable key={t} style={s.tab} onPress={() => setTab(t)}>
              <Text style={[s.buttonText, tab === t && { color: c.accent, fontWeight: '800' }]}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Modal visible={!!open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(null)}>
          {open && (
            <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 22 }}>
              <Text style={s.title}>{open.name}</Text>
              <Text style={s.text}>{open.reward}</Text>
              {[['Requirements', open.req], ['Where', open.place], ['Redemption', open.window], ['Note', open.note], ['Reliability', trust(open)]].map(([a, b]) => (
                <View key={a}><Text style={s.name}>{a}</Text><Text style={s.text}>{b}</Text></View>
              ))}
              {button(claimed.includes(open.id) ? '✓ Claimed' : 'Mark claimed', () => toggle(open.id), claimed.includes(open.id))}
              {button('Close', () => setOpen(null))}
            </ScrollView>
          )}
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = (c) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  pad: { paddingHorizontal: 16, paddingBottom: 8 },
  title: { fontSize: 30, fontWeight: '800', color: c.ink, marginTop: 8 },
  name: { fontSize: 17, fontWeight: '700', color: c.ink, marginTop: 4 },
  text: { fontSize: 15, lineHeight: 21, color: c.ink, marginVertical: 4 },
  muted: { fontSize: 13, color: c.muted, marginTop: 2 },
  search: { backgroundColor: c.card, color: c.ink, borderRadius: 12, padding: 12, fontSize: 16, marginVertical: 10 },
  button: { backgroundColor: c.card, borderColor: c.line, borderWidth: 1, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 14, marginRight: 8, marginBottom: 8, alignItems: 'center' },
  active: { backgroundColor: c.accent, borderColor: c.accent },
  buttonText: { color: c.ink, fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ticket: { flexDirection: 'row', backgroundColor: c.card, borderRadius: 16, marginBottom: 12, overflow: 'hidden' },
  main: { flex: 1, padding: 14 },
  stub: { width: 82, alignItems: 'center', justifyContent: 'center', borderLeftWidth: 2, borderStyle: 'dashed', borderColor: c.line },
  done: { backgroundColor: '#ffd057' },
  stubText: { textAlign: 'center', fontWeight: '700', color: c.accent },
  track: { height: 12, backgroundColor: c.card, borderRadius: 6, overflow: 'hidden', marginVertical: 14 },
  fill: { height: 12, backgroundColor: '#ffd057' },
  tabs: { flexDirection: 'row', backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
});
