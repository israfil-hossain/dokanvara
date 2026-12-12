import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image } from 'react-native';
import { Lang, t } from './i18n';
import { C } from './ui';

export const SUPPORT_EMAIL = 'support@flowentech.co';
export const COMPANY = 'Flowentech';
const UPDATED = '12 December 2026';

const PRIVACY: [string, string][] = [
  ['1. Information we collect', `Account information — shop owners provide their name, store name, email address and a password when they sign up. Renters do not register themselves: a shop owner creates each renter account with the renter's name, shop/market, WhatsApp phone number, monthly rent and a login PIN (the phone number is the renter's username).\n\nBilling data — monthly rent, electricity and other charges, amounts paid, outstanding dues, and notes recorded by the owner.\n\nStore logo — an optional logo image uploaded by the shop owner for white-label branding.\n\nDevice data — your login session token and language preference, stored securely on your device. Passwords and PINs are never stored in plain text; they are bcrypt-hashed on the server.`],
  ['2. How we use information', `To provide the Dokan Vara service: authenticating accounts, recording and showing bills and payments, sending invoices and payment reminders, and supporting users. When an owner taps "Send invoice" or "Send reminder", the app opens WhatsApp with a pre-filled message containing the bill summary — that message is then handled by WhatsApp (Meta) under its own privacy policy.`],
  ['3. Sharing', `We do not sell your personal data. Data is shared only with the cloud hosting and database providers that operate this service, with WhatsApp when you choose to send a message, or where required by law.`],
  ['4. Security', `Passwords and PINs are hashed, access is protected by authentication tokens, and production traffic is encrypted over HTTPS.`],
  ['5. Data retention and deletion', `Data is kept while your account is active. You can permanently delete your account and all associated data at any time in the app — owners: Settings → Delete my account; renters: My bills → Delete my account — or by contacting us at ${SUPPORT_EMAIL}. Deleted data is removed from backups within 30 days.`],
  ['6. Children', `Dokan Vara is a business tool for adult shop owners and their renters. It is not directed at children under 13, and we do not knowingly collect their data.`],
  ['7. Changes and contact', `We may update this policy; material changes will be announced in the app. Questions: ${SUPPORT_EMAIL}. Controller: ${COMPANY}.`],
];

const TERMS: [string, string][] = [
  ['1. The service', `Dokan Vara is a rent and billing management app for shop owners ("owners") and their tenants ("renters"). There is a single superadmin operated by ${COMPANY} who manages owner accounts. Owners sign up in the app and are activated by the superadmin; owners create renter accounts (phone number as username, PIN as password). Renters cannot self-register.`],
  ['2. Your responsibilities', `Provide accurate information, keep your password/PIN confidential, and safeguard accounts you create. Owners are responsible for the accuracy of rents, bills and payments they record, and for the renter accounts under their store.`],
  ['3. Acceptable use', `Do not use the service for unlawful purposes, to harass or defraud others, or to interfere with the service. WhatsApp invoices and reminders are sent through your own WhatsApp account when you tap send; message delivery is controlled by WhatsApp.`],
  ['4. Availability', `The service is provided "as is" without warranties of any kind. We may modify, suspend or discontinue features to operate and secure the service.`],
  ['5. Limitation of liability', `To the maximum extent permitted by law, ${COMPANY} is not liable for indirect or consequential losses arising from use of the service, including billing disputes between owners and renters, which remain their responsibility to resolve.`],
  ['6. Account deletion', `You may delete your account at any time in the app (owners: Settings; renters: My bills). Deletion is permanent and removes associated data as described in the Privacy Policy.`],
  ['7. Contact', `Questions about these terms: ${SUPPORT_EMAIL}.`],
];

const BN_SUMMARY = 'বাংলা সারসংক্ষেপ: দোকানের মালিক সাইন আপ করেন (সুপারঅ্যাডমিন অনুমোদন দেন), ভাড়াটিয়ার অ্যাকাউন্ট মালিকই তৈরি করেন — ভাড়াটিয়ার ইউজারনেম ফোন নম্বর, পাসওয়ার্ড পিন। আমরা নাম, ইমেইল, ফোন, বিল ও পেমেন্ট তথ্য, এবং মালিকের আপলোড করা লোগো সংরক্ষণ করি; পাসওয়ার্ড/PIN হ্যাশ করে রাখি। তথ্য বিক্রি করি না। ইনভয়েস WhatsApp দিয়ে পাঠানো হয়। অ্যাপের ভেতর থেকেই অ্যাকাউন্ট স্থায়ীভাবে মোছা যায়। বিস্তারিত ইংরেজি অংশটি প্রযোজ্য।';

export type LegalKind = 'privacy' | 'terms';

export function LegalScreen({ kind, lang, onClose }: { kind: LegalKind; lang: Lang; onClose: () => void }) {
  const sections = kind === 'privacy' ? PRIVACY : TERMS;
  return (<View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, zIndex: 50, elevation: 50 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line }}>
      <TouchableOpacity onPress={onClose} hitSlop={8}><Text style={{ color: C.pri, fontWeight: '800', fontSize: 16 }}>‹ {t(lang, 'back')}</Text></TouchableOpacity>
      <Text style={{ flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800', color: C.ink }}>{kind === 'privacy' ? t(lang, 'privacy') : t(lang, 'terms')}</Text>
      <View style={{ width: 60 }} />
    </View>
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
        <Image source={require('../assets/icon.png')} style={{ width: 40, height: 40, borderRadius: 11, marginRight: 10 }} />
        <View><Text style={{ fontSize: 19, fontWeight: '800', color: C.ink }}>Dokan Vara</Text><Text style={{ color: C.mut, fontSize: 12 }}>{COMPANY} · Updated {UPDATED}</Text></View>
      </View>
      {lang === 'bn' ? <Text style={{ color: '#33413b', fontSize: 13, lineHeight: 20, backgroundColor: '#e2f1e9', borderRadius: 12, padding: 14, marginTop: 10 }}>{BN_SUMMARY}</Text> : null}
      {sections.map(([h, b]) => (<View key={h}><Text style={{ fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 20, marginBottom: 6 }}>{h}</Text><Text style={{ fontSize: 14, lineHeight: 21, color: '#33413b' }}>{b}</Text></View>))}
      <Text style={{ color: C.mut, fontSize: 12, marginTop: 28 }}>Contact: {SUPPORT_EMAIL}</Text>
    </ScrollView>
  </View>);
}
