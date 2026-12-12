import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Linking, Alert, TouchableOpacity, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle } from 'react-native-svg';
import { api } from './api';
import { Lang, t } from './i18n';
import { Btn, Card, Chip, Field, H, C, money, s } from './ui';
type P = { lang: Lang };
const tot = (b: any) => (b.rent || 0) + (b.elec || 0) + (b.other || 0);
const err = (e: any) => Alert.alert('Error', e?.message || 'Something went wrong');
const useLoad = (path: string, dep: any[] = []) => {
  const [d, setD] = useState<any>(null);
  const load = useCallback(() => api(path).then(setD).catch(err), [path]);
  useEffect(() => { load(); }, [load, ...dep]);
  return [d, load] as const;
};
const Stat = ({ k, v, c }: any) => (<View style={{ flex: 1 }}><Text style={{ color: C.mut, fontSize: 12 }}>{k}</Text><Text style={{ fontSize: 20, fontWeight: '700', color: c || C.ink }}>{v}</Text></View>);

const MONTHS: Record<Lang, string[]> = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  bn: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
};
const initials = (name: string) => (name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const Ring = ({ pct }: { pct: number }) => {
  const r = 31, c = 2 * Math.PI * r, off = c * (1 - Math.min(100, Math.max(0, pct)) / 100);
  return (<View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
    <Svg width={76} height={76} style={{ position: 'absolute' }}>
      <Circle cx={38} cy={38} r={r} stroke="#ffffff2e" strokeWidth={7} fill="none" />
      <Circle cx={38} cy={38} r={r} stroke="#e9c46a" strokeWidth={7} fill="none" strokeDasharray={`${c}`} strokeDashoffset={off} strokeLinecap="round" transform="rotate(-90 38 38)" />
    </Svg>
    <Text style={{ color: '#fff', fontWeight: '800', fontSize: 16 }}>{pct}%</Text>
  </View>);
};

export function Dashboard({ lang, onOpenRenter }: P & { onOpenRenter?: (id: string) => void }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [scope, setScope] = useState<'year' | 'month'>('year');
  const [d] = useLoad('/admin/dashboard?year=' + year);
  const [dues] = useLoad('/admin/dues');
  const rows = MONTHS[lang].map((_, i) => {
    const ym = `${year}-${String(i + 1).padStart(2, '0')}`;
    const m = (d || []).find((x: any) => x._id === ym);
    return { ym, billed: m?.billed || 0, collected: m?.collected || 0 };
  });
  const B = rows.reduce((a, r) => a + r.billed, 0), P_ = rows.reduce((a, r) => a + r.collected, 0);
  const mRow = rows.find((r) => r.ym === `${year}-${String(now.getMonth() + 1).padStart(2, '0')}`) || [...rows].reverse().find((r) => r.billed > 0) || rows[0];
  const hB = scope === 'year' ? B : mRow.billed, hP = scope === 'year' ? P_ : mRow.collected;
  const pct = hB > 0 ? Math.round(hP / hB * 100) : 0;
  const mx = Math.max(1, ...rows.map((r) => r.billed));
  const pill = { flexDirection: 'row' as const, alignItems: 'center' as const, backgroundColor: '#ffffff1f', borderColor: '#ffffff38', borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7, marginRight: 8 };
  return (<>
    <LinearGradient colors={['#12805f', '#0a4a36']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 20, marginBottom: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
        <View style={pill}><TouchableOpacity onPress={() => setYear(year - 1)} hitSlop={6}><Text style={{ color: '#fff', fontWeight: '800', marginRight: 8 }}>‹</Text></TouchableOpacity><Text style={{ color: '#fff', fontWeight: '700' }}>{year}</Text><TouchableOpacity onPress={() => setYear(year + 1)} hitSlop={6}><Text style={{ color: '#fff', fontWeight: '800', marginLeft: 8 }}>›</Text></TouchableOpacity></View>
        <TouchableOpacity style={pill} onPress={() => setScope(scope === 'year' ? 'month' : 'year')}><Text style={{ color: '#fff', fontWeight: '700' }}>{scope === 'year' ? t(lang, 'wholeYear') : t(lang, 'thisMonth')} ⌄</Text></TouchableOpacity>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: '#bfe3d3', fontSize: 12 }}>{t(lang, 'collected')}</Text>
          <Text style={{ color: '#fff', fontSize: 34, fontWeight: '800' }}>{money(hP)}</Text>
          <View style={{ flexDirection: 'row', marginTop: 10, gap: 22 }}>
            <View><Text style={{ color: '#bfe3d3', fontSize: 11 }}>{t(lang, 'billed')}</Text><Text style={{ color: '#fff', fontWeight: '700', fontSize: 16 }}>{money(hB)}</Text></View>
            <View><Text style={{ color: '#bfe3d3', fontSize: 11 }}>{t(lang, 'due')}</Text><Text style={{ color: '#ffd9d4', fontWeight: '700', fontSize: 16 }}>{money(hB - hP)}</Text></View>
          </View>
        </View>
        <Ring pct={pct} />
      </View>
    </LinearGradient>
    <Card><H>{t(lang, 'monthlyRent')} {year}</H>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 140, marginTop: 12 }}>
        {rows.map((r) => (<View key={r.ym} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
          <View style={{ width: '72%', height: Math.max(r.billed ? 6 : 0, r.billed / mx * 100) + '%', backgroundColor: '#dcefe4', borderRadius: 7, justifyContent: 'flex-end', overflow: 'hidden' }}>
            <View style={{ height: r.billed ? Math.min(100, r.collected / r.billed * 100) + '%' : '0%', backgroundColor: '#2e7d5f' }} />
          </View>
        </View>))}
      </View>
      <View style={{ flexDirection: 'row', marginTop: 6 }}>{MONTHS[lang].map((m) => (<Text key={m} style={{ flex: 1, textAlign: 'center', color: C.mut, fontSize: 10 }}>{m}</Text>))}</View>
      <Text style={{ color: C.mut, fontSize: 11, marginTop: 10 }}>{t(lang, 'legend')}</Text>
    </Card>
    <Card><H>{t(lang, 'dues')}</H>
      {(dues || []).length === 0 ? <Text style={{ color: C.mut, marginTop: 8 }}>{t(lang, 'nodues')}</Text> : (dues || []).map((x: any) => (
        <TouchableOpacity key={x._id} style={s.row} onPress={() => onOpenRenter?.(String(x._id))}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#dcefe4', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: C.pri, fontWeight: '800', fontSize: 13 }}>{initials(x.name)}</Text></View>
            <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{x.name}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{[x.shop, x.market].filter(Boolean).join(' – ')}</Text></View>
          </View>
          <Text style={{ color: C.red, backgroundColor: '#fbe5e2', fontWeight: '800', fontSize: 12, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99, overflow: 'hidden' }}>{money(x.due)}</Text>
        </TouchableOpacity>))}
    </Card></>);
}
export function Renters({ lang, openRenterId, onCloseRenter }: P & { openRenterId?: string; onCloseRenter?: () => void }) {
  const [d, load] = useLoad('/admin/renters');
  const [f, setF] = useState<any>({});
  const [showAdd, setShowAdd] = useState(false);
  const [selId, setSelId] = useState('');
  const [detail, setDetail] = useState<any>(null);
  useEffect(() => { if (openRenterId) setSelId(openRenterId); }, [openRenterId]);
  useEffect(() => { if (!selId) { setDetail(null); return; } api('/admin/renters/' + selId + '/detail').then(setDetail).catch(err); }, [selId]);
  const closeDetail = () => { setSelId(''); onCloseRenter?.(); };
  const add = () => api('/admin/renters', 'POST', { ...f, rent: +f.rent || 0 }).then(() => { setF({}); setShowAdd(false); load(); }).catch(err);
  const rr = detail?.renter, bills = detail?.bills || [], totals = detail?.totals || { billed: 0, paid: 0, due: 0 };
  return (<>
    {rr ? (<>
      <Card>
        <TouchableOpacity onPress={closeDetail} style={{ alignSelf: 'flex-start' }}><Text style={{ color: C.pri, fontWeight: '800', fontSize: 15 }}>‹ {t(lang, 'back')}</Text></TouchableOpacity>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#dcefe4', alignItems: 'center', justifyContent: 'center', marginRight: 14 }}><Text style={{ color: C.pri, fontWeight: '800', fontSize: 19 }}>{initials(rr.name)}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>{rr.name}</Text>
            <Text style={{ color: C.mut, fontSize: 13 }}>{[rr.shop, rr.market].filter(Boolean).join(' – ')}</Text>
            <Text style={{ color: C.mut, fontSize: 12, marginTop: 2 }}>{t(lang, 'phone')}: {rr.phone}</Text>
          </View>
          {rr.close ? <Chip label="Closed" c={C.mut} /> : <Chip label={t(lang, 'active')} c={'#177a46'} />}
        </View>
        <View style={{ flexDirection: 'row', marginTop: 14 }}>
          <Stat k={t(lang, 'rent')} v={money(rr.rent)} /><Stat k={t(lang, 'billed')} v={money(totals.billed)} /><Stat k={t(lang, 'collected')} v={money(totals.paid)} c={C.pri} /><Stat k={t(lang, 'due')} v={money(totals.due)} c={C.red} />
        </View>
      </Card>
      <Card><H>{t(lang, 'bills')}</H>
        {bills.length === 0 ? <Text style={{ color: C.mut }}>{t(lang, 'nobills')}</Text> : bills.map((b: any) => {
          const total = tot(b), due = total - (b.paid || 0);
          const st = due <= 0 ? [t(lang, 'paid'), '#177a46'] : (b.paid || 0) > 0 ? [t(lang, 'partial'), '#a8640c'] : [t(lang, 'unpaid'), C.red];
          return (<View key={b._id} style={s.row}><View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{b.ym}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{t(lang, 'rent')} {money(b.rent)} · {t(lang, 'elec')} {money(b.elec)} · {t(lang, 'other')} {money(b.other)}</Text></View>
            <View style={{ alignItems: 'flex-end' }}><Text style={{ fontWeight: '700', color: C.ink }}>{money(total)}</Text><Text style={{ color: C.mut, fontSize: 11 }}>{t(lang, 'paid')} {money(b.paid)}</Text><View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3, gap: 6 }}><Chip label={st[0]} c={st[1]} />{due > 0 ? <Text style={{ color: C.red, fontWeight: '800', fontSize: 12 }}>{money(due)} {t(lang, 'remains')}</Text> : null}</View></View></View>);
        })}
      </Card></>) : null}
    <Card><H>{t(lang, 'renters')}</H>{(d || []).map((r: any) => (
      <TouchableOpacity key={r._id} style={s.row} onPress={() => setSelId(r._id)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#dcefe4', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}><Text style={{ color: C.pri, fontWeight: '800', fontSize: 13 }}>{initials(r.name)}</Text></View>
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{r.name}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{r.shop} · {money(r.rent)}</Text></View>
        </View><Text style={{ color: C.mut, fontSize: 18 }}>›</Text>
      </TouchableOpacity>))}
    </Card>
    {showAdd ? (<Card><H>{t(lang, 'add')}</H>{[['name', 'name'], ['shop', 'shop'], ['market', 'Market'], ['phone', 'phone'], ['pin', 'pin'], ['rent', 'rent']].map(([k, l]) => (<Field key={k} label={t(lang, l)} value={f[k] || ''} onChangeText={(v: string) => setF({ ...f, [k]: v })} keyboardType={k === 'rent' || k === 'phone' ? 'numeric' : 'default'} />))}
      <Btn label={t(lang, 'save')} onPress={add} /><Btn label={t(lang, 'back')} kind="g" onPress={() => setShowAdd(false)} /></Card>)
      : <Btn label={'＋ ' + t(lang, 'add') + ' ' + t(lang, 'renters').toLowerCase()} onPress={() => setShowAdd(true)} />}
  </>);
}
export function Collect({ lang }: P) {
  const now = new Date(); const [ym, setYm] = useState(now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'));
  const [rs] = useLoad('/admin/renters'), [bs, reload] = useLoad('/admin/bills?ym=' + ym, [ym]);
  const [sel, setSel] = useState<any>(null), [f, setF] = useState<any>({});
  const shift = (n: number) => { const [y, m] = ym.split('-').map(Number); const dt = new Date(y, m - 1 + n, 1); setYm(dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0')); setSel(null); };
  const pick = (r: any) => { const b = (bs || []).find((x: any) => x.renterId === r._id); setSel(r); setF({ rent: b?.rent ?? r.rent, elec: b?.elec ?? 0, other: b?.other ?? 0, paid: b?.paid ?? 0 }); };
  const save = async () => { try { const b = await api('/admin/bills', 'PUT', { renterId: sel._id, ym, rent: +f.rent || 0, elec: +f.elec || 0, other: +f.other || 0, paid: +f.paid || 0 }); await reload(); return b; } catch (e) { err(e); } };
  const send = async (kind: 'invoice' | 'reminder') => { try { const b = await save(); if (!b) return; const r = await api(`/admin/bills/${b._id}/${kind}?lang=${lang}`); if (r?.link) await Linking.openURL(r.link); } catch (e) { err(e); } };
  return (<><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}><Btn label="‹" kind="g" onPress={() => shift(-1)} /><Text style={{ fontWeight: '700', fontSize: 16, color: C.ink }}>{ym}</Text><Btn label="›" kind="g" onPress={() => shift(1)} /></View>
    <Card>{(rs || []).filter((r: any) => !r.close).map((r: any) => { const b = (bs || []).find((x: any) => x.renterId === r._id); const st = !b ? ['—', C.mut] : b.paid >= tot(b) ? [t(lang, 'paid'), '#177a46'] : b.paid > 0 ? [t(lang, 'partial'), '#a8640c'] : [t(lang, 'unpaid'), C.red];
      return (<TouchableOpacity key={r._id} onPress={() => pick(r)} style={s.row}><View><Text style={{ fontWeight: '700', color: C.ink }}>{r.name}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{r.shop}{b ? ' · ' + money(tot(b)) : ''}</Text></View><Chip label={st[0]} c={st[1]} /></TouchableOpacity>); })}</Card>
    {sel && (<Card><H>{sel.name}</H>{['rent', 'elec', 'other', 'paid'].map(k => (<Field key={k} label={t(lang, k)} value={String(f[k] ?? '')} keyboardType="numeric" onChangeText={(v: string) => setF({ ...f, [k]: v })} />))}
      <Btn label={t(lang, 'save')} onPress={async () => { await save(); setSel(null); }} /><Btn label={t(lang, 'inv')} kind="wa" onPress={() => send('invoice')} /><Btn label={t(lang, 'rem')} kind="wa" onPress={() => send('reminder')} /></Card>)}</>);
}
export function Notes({ lang }: P) {
  const [d, load] = useLoad('/admin/notes'); const [f, setF] = useState<any>({});
  return (<><Card><Field label={t(lang, 'title')} value={f.title || ''} onChangeText={(v: string) => setF({ ...f, title: v })} /><Field label={t(lang, 'text')} multiline value={f.text || ''} onChangeText={(v: string) => setF({ ...f, text: v })} />
    <Btn label={t(lang, 'add')} onPress={() => api('/admin/notes', 'POST', f).then(() => { setF({}); load(); }).catch(err)} /></Card>
    {(d || []).map((n: any) => (<Card key={n._id}><Text style={{ fontWeight: '700', color: C.ink }}>{n.title}</Text><Text style={{ color: C.ink, marginTop: 4 }}>{n.text}</Text><Btn label={t(lang, 'del')} kind="r" onPress={() => api('/admin/notes/' + n._id, 'DELETE').then(load).catch(err)} /></Card>))}</>);
}
export function Mine({ lang, onLegal, onDeleted }: P & { onLegal?: (k: 'privacy' | 'terms') => void; onDeleted?: () => void }) {
  const [d] = useLoad('/me');
  const delAccount = () => Alert.alert(t(lang, 'delacc'), t(lang, 'delwarn'), [
    { text: t(lang, 'cancel'), style: 'cancel' },
    { text: t(lang, 'delconfirm'), style: 'destructive', onPress: async () => { try { await api('/auth/account', 'DELETE'); onDeleted?.(); } catch (e) { err(e); } } },
  ]);
  if (!d) return null;
  const bills = d.bills ?? [];
  const due = bills.reduce((a: number, b: any) => a + tot(b) - (b.paid || 0), 0);
  return (<><Card><Text style={{ color: C.mut }}>{d.renter?.shop ?? ''}</Text><Text style={{ fontSize: 30, fontWeight: '700', color: C.red }}>{money(due)}</Text><Text style={{ color: C.mut }}>{t(lang, 'due')}</Text></Card>
    <Card><H>{t(lang, 'mine')}</H>{bills.map((b: any) => (<View key={b._id} style={s.row}><View><Text style={{ fontWeight: '700', color: C.ink }}>{b.ym}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{t(lang, 'paid')} {money(b.paid)}</Text></View><Text style={{ fontWeight: '700', color: C.ink }}>{money(tot(b))}</Text></View>))}</Card>
    <Card><H>{t(lang, 'legal')}</H>
      <TouchableOpacity style={s.row} onPress={() => onLegal?.('privacy')}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'privacy')}</Text><Text style={{ color: C.mut, fontSize: 18 }}>›</Text></TouchableOpacity>
      <TouchableOpacity style={s.row} onPress={() => onLegal?.('terms')}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'terms')}</Text><Text style={{ color: C.mut, fontSize: 18 }}>›</Text></TouchableOpacity>
    </Card>
    <Btn label={t(lang, 'delacc')} kind="r" onPress={delAccount} /></>);
}
export function Super({ lang }: P) {
  const [st] = useLoad('/super/stats'), [us, load] = useLoad('/super/users'), [mo] = useLoad('/super/monthly');
  return (<><Card><View style={{ flexDirection: 'row' }}><Stat k={t(lang, 'admins')} v={st?.admins ?? '–'} /><Stat k={t(lang, 'renters')} v={st?.renters ?? '–'} /><Stat k={t(lang, 'active')} v={st?.activeRenters ?? '–'} /></View></Card>
    <Card><H>{t(lang, 'admins')}</H>{(us || []).map((u: any) => (<View key={u._id} style={s.row}><View style={{ flex: 1 }}><Text style={{ fontWeight: '700', color: C.ink }}>{u.name} · {u.brand}</Text><Text style={{ color: C.mut, fontSize: 12 }}>{u.email} · {u.renters} {t(lang, 'renters')}</Text></View>
      <Btn label={u.active ? t(lang, 'active') : 'Off'} kind={u.active ? 'g' : 'r'} onPress={() => api(`/super/users/${u._id}/active`, 'PATCH', { active: !u.active }).then(load).catch(err)} /></View>))}</Card>
    <Card><H>{t(lang, 'month')}</H>{(mo || []).map((m: any) => (<View key={m.month} style={s.row}><Text style={{ color: C.ink, fontWeight: '700' }}>{m.month}</Text><Text style={{ color: C.mut, fontSize: 12 }}>+{m.newAdmins || 0} {t(lang, 'na')} · +{m.newRenters || 0} {t(lang, 'nr')} · {money(m.collected || 0)}</Text></View>))}</Card></>);
}

// Admin white-label settings: store name + logo shown in the header (also for this owner's renters)
export function Settings({ lang, brand, logoUrl, onBrand, onLegal, onDeleted }: P & { brand?: string; logoUrl?: string; onBrand?: (brand: string, logoUrl: string) => void; onLegal?: (k: 'privacy' | 'terms') => void; onDeleted?: () => void }) {
  const [b, setB] = useState(brand || ''), [logo, setLogo] = useState(logoUrl || '');
  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert('Error', 'Photo access permission is required'); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
    const a = res.canceled ? null : res.assets?.[0];
    if (a?.base64) setLogo(`data:${a.mimeType || 'image/jpeg'};base64,${a.base64}`);
  };
  const saveSet = async () => {
    try {
      const payload: any = { brand: b };
      if (logo === '' || logo.startsWith('data:')) payload.logoData = logo;
      const r = await api('/admin/settings', 'PATCH', payload);
      onBrand?.(r.brand || '', r.logoUrl || '');
      if (r.logoUrl) setLogo(r.logoUrl);
      Alert.alert(t(lang, 'set'), t(lang, 'saved'));
    } catch (e) { err(e); }
  };
  return (<><Card><H>{t(lang, 'set')}</H>
    <View style={{ alignItems: 'center', marginVertical: 14 }}>
      <Image source={logo ? { uri: logo } : require('../assets/icon.png')} style={{ width: 96, height: 96, borderRadius: 22 }} />
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
        <Btn label={t(lang, 'changeLogo')} kind="g" onPress={pick} />
        {logo ? <Btn label={t(lang, 'removeLogo')} kind="r" onPress={() => setLogo('')} /> : null}
      </View>
    </View>
    <Field label={t(lang, 'brand')} value={b} onChangeText={setB} />
    <Btn label={t(lang, 'save')} onPress={saveSet} /></Card>
    <Card><H>{t(lang, 'legal')}</H>
      <TouchableOpacity style={s.row} onPress={() => onLegal?.('privacy')}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'privacy')}</Text><Text style={{ color: C.mut, fontSize: 18 }}>›</Text></TouchableOpacity>
      <TouchableOpacity style={s.row} onPress={() => onLegal?.('terms')}><Text style={{ color: C.pri, fontWeight: '700' }}>{t(lang, 'terms')}</Text><Text style={{ color: C.mut, fontSize: 18 }}>›</Text></TouchableOpacity>
    </Card>
    <Card><H>{t(lang, 'danger')}</H><Text style={{ color: C.mut, fontSize: 13, marginBottom: 6 }}>{t(lang, 'delwarn')}</Text>
      <Btn label={t(lang, 'delacc')} kind="r" onPress={() => Alert.alert(t(lang, 'delacc'), t(lang, 'delwarn'), [
        { text: t(lang, 'cancel'), style: 'cancel' },
        { text: t(lang, 'delconfirm'), style: 'destructive', onPress: async () => { try { await api('/auth/account', 'DELETE'); onDeleted?.(); } catch (e) { err(e); } } },
      ])} /></Card></>);
}
