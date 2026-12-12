import React, { useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, View, Text, TouchableOpacity, StatusBar, Alert, Image, Keyboard, KeyboardAvoidingView, Platform } from 'react-native';
import { storage } from './src/storage';
import { api, setToken } from './src/api';
import { Lang, t } from './src/i18n';
import { Btn, Card, Field, C } from './src/ui';
import { Dashboard, Renters, Collect, Notes, Mine, Super, Settings } from './src/screens';
import { LegalScreen, LegalKind } from './src/legal';
import * as SplashScreen from 'expo-splash-screen';

// Keep the splash screen visible until the saved session/language are restored.
SplashScreen.preventAutoHideAsync().catch(() => {});

type Sess = { token: string; role: 'superadmin' | 'admin' | 'renter'; name: string; brand?: string; logoUrl?: string };
const TABS: Record<string, [string, any][]> = {
  admin: [['dash', Dashboard], ['renters', Renters], ['collect', Collect], ['notes', Notes], ['set', Settings]],
  renter: [['mine', Mine]], superadmin: [['dash', Super]],
};
export default function App() {
  const [ses, setSes] = useState<Sess | null>(null), [lang, setLang] = useState<Lang>('en'), [tab, setTab] = useState(0), [id, setId] = useState(''), [pw, setPw] = useState('');
  const [mode, setMode] = useState<'login' | 'signup'>('login'), [nm, setNm] = useState(''), [brand, setBrand] = useState(''), [err, setErr] = useState('');
  const [openRenterId, setOpenRenterId] = useState('');
  const [legal, setLegal] = useState<LegalKind | null>(null);
  const upd = (fn: (v: string) => void) => (v: string) => { fn(v); setErr(''); };
  const [ready, setReady] = useState(false);
  useEffect(() => { if (ready) SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  useEffect(() => { (async () => {
    try {
      const l = await storage.get('lang'); if (l === 'en' || l === 'bn') setLang(l);
      const s = await storage.get('ses');
      if (s) {
        try { const p = JSON.parse(s); if (p?.token && TABS[p.role]) { setToken(p.token); setSes(p); } else await storage.del('ses'); }
        catch { await storage.del('ses'); }
      }
    } finally { setReady(true); }
  })(); }, []);
  const changeLang = (l: Lang) => { setLang(l); storage.set('lang', l); };
  const login = async () => { Keyboard.dismiss(); setErr(''); try { const r = await api('/auth/login', 'POST', { id, password: pw }); setToken(r.token); await storage.set('ses', JSON.stringify(r)); setTab(0); setSes(r); } catch (e: any) { setErr(e?.message || 'Login failed'); } };
  const logout = async () => { await storage.del('ses'); setToken(''); setSes(null); setPw(''); };
  // Shop-owner signup only. Renters have no signup — owners create renter accounts (phone = username, PIN = password).
  // New owners stay pending until the superadmin activates them, so signup does not log in.
  const signup = async () => { Keyboard.dismiss(); setErr(''); try { await api('/auth/register-owner', 'POST', { name: nm, brand, email: id, password: pw }); setPw(''); setMode('login'); Alert.alert(t(lang, 'sup'), t(lang, 'pending')); } catch (e: any) { setErr(e?.message || 'Sign up failed'); } };
  const LangSw = () => (<View style={{ flexDirection: 'row', gap: 6 }}>{(['en', 'bn'] as Lang[]).map(l => (<TouchableOpacity key={l} onPress={() => changeLang(l)}><Text style={{ fontWeight: '700', color: lang === l ? C.pri : C.mut }}>{l === 'en' ? 'EN' : 'বাংলা'}</Text></TouchableOpacity>))}</View>);
  if (!ses) return (<SafeAreaView style={{ flex: 1, backgroundColor: C.pri }}><StatusBar barStyle="light-content" />
    <View pointerEvents="none" style={{ position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: '#ffffff14' }} />
    <View pointerEvents="none" style={{ position: 'absolute', bottom: -90, left: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: '#e9c46a1f' }} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 28, paddingVertical: 28 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
      <View style={{ width: '100%', maxWidth: 430, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 26 }}>
          <Image source={require('./assets/icon.png')} style={{ width: 56, height: 56, borderRadius: 16, marginRight: 14 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: 0.3 }}>Dokan Vara</Text>
            <Text style={{ color: '#bfe3d3', fontSize: 13, marginTop: 2 }}>{t(lang, 'tagline')}</Text>
          </View>
        </View>
        <Card style={{ borderRadius: 24, padding: 22, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 18, shadowOffset: { width: 0, height: 8 }, elevation: 8 }}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink, marginBottom: 4 }}>{mode === 'signup' ? t(lang, 'sup') : t(lang, 'wlogin')}</Text>
          {err ? (<View style={{ backgroundColor: '#fbe5e2', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, marginTop: 10 }}><Text style={{ color: C.red, fontWeight: '600', fontSize: 13 }}>{err}</Text></View>) : null}
          {mode === 'signup' ? (<>
            <Field label={t(lang, 'name')} value={nm} onChangeText={upd(setNm)} />
            <Field label={t(lang, 'brand')} value={brand} onChangeText={upd(setBrand)} />
            <Field label={t(lang, 'email')} value={id} onChangeText={upd(setId)} autoCapitalize="none" keyboardType="email-address" />
            <Field label={t(lang, 'pw')} value={pw} onChangeText={upd(setPw)} secureTextEntry returnKeyType="done" onSubmitEditing={signup} />
            <Btn label={t(lang, 'sup')} onPress={signup} />
            <TouchableOpacity onPress={() => { setMode('login'); setErr(''); }} style={{ alignItems: 'center', marginTop: 14, paddingVertical: 4 }}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'haveacc')}</Text></TouchableOpacity></>) : (<>
            <Field label={t(lang, 'id')} value={id} onChangeText={upd(setId)} autoCapitalize="none" />
            <Field label={t(lang, 'pw')} value={pw} onChangeText={upd(setPw)} secureTextEntry returnKeyType="go" onSubmitEditing={login} />
            <Btn label={t(lang, 'login')} onPress={login} />
            <TouchableOpacity onPress={() => { setMode('signup'); setErr(''); }} style={{ alignItems: 'center', marginTop: 14, paddingVertical: 4 }}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'sowner')}</Text></TouchableOpacity></>)}
          <View style={{ height: 1, backgroundColor: C.line, marginTop: 16, marginBottom: 12 }} />
          <View style={{ alignItems: 'center' }}><LangSw /></View>
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12, gap: 20 }}>
            <TouchableOpacity onPress={() => setLegal('privacy')} hitSlop={6}><Text style={{ color: C.mut, fontSize: 12, textDecorationLine: 'underline' }}>{t(lang, 'privacy')}</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setLegal('terms')} hitSlop={6}><Text style={{ color: C.mut, fontSize: 12, textDecorationLine: 'underline' }}>{t(lang, 'terms')}</Text></TouchableOpacity>
          </View>
        </Card>
      </View>
    </ScrollView>
    </KeyboardAvoidingView>
    {legal ? <LegalScreen kind={legal} lang={lang} onClose={() => setLegal(null)} /> : null}</SafeAreaView>);
  const tabs = TABS[ses.role] ?? TABS.renter, Screen = tabs[Math.min(tab, tabs.length - 1)][1];
  return (<SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}><StatusBar barStyle="dark-content" />
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>{ses.logoUrl ? <Image source={{ uri: ses.logoUrl }} style={{ width: 38, height: 38, borderRadius: 11, marginRight: 10 }} /> : null}<View style={{ flex: 1 }}><Text style={{ fontSize: 20, fontWeight: '700', color: C.ink }}>{ses.brand || 'Dokan Vara'}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{ses.name}</Text></View><View style={{ alignItems: 'flex-end', gap: 6 }}><LangSw /><TouchableOpacity onPress={logout}><Text style={{ color: C.red, fontWeight: '700' }}>{t(lang, 'out')}</Text></TouchableOpacity></View></View>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, paddingBottom: 56 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"><Screen lang={lang} key={tab} brand={ses.brand || ''} logoUrl={ses.logoUrl || ''} onBrand={(brand: string, logoUrl: string) => { const ns = { ...ses, brand: brand || undefined, logoUrl: logoUrl || undefined }; setSes(ns); storage.set('ses', JSON.stringify(ns)); }} openRenterId={openRenterId} onCloseRenter={() => setOpenRenterId('')} onOpenRenter={(id: string) => { setOpenRenterId(id); setTab(1); }} onLegal={(k: LegalKind) => setLegal(k)} onDeleted={logout} /></ScrollView>
    </KeyboardAvoidingView>
    {tabs.length > 1 && (<View style={{ flexDirection: 'row', backgroundColor: '#0d2a21', margin: 12, borderRadius: 24, padding: 6 }}>{tabs.map(([k], i) => (<TouchableOpacity key={k} onPress={() => setTab(i)} style={{ flex: 1, padding: 10, borderRadius: 18, alignItems: 'center', backgroundColor: i === tab ? '#ffffff1c' : 'transparent' }}><Text style={{ color: i === tab ? '#e9c46a' : '#9fb8ad', fontWeight: '700', fontSize: 12 }}>{t(lang, k)}</Text></TouchableOpacity>))}</View>)}
    {legal ? <LegalScreen kind={legal} lang={lang} onClose={() => setLegal(null)} /> : null}
  </SafeAreaView>);
}
