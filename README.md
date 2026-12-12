# Dokan Vara – React Native (Expo SDK 58) + API (MongoDB)

## Run everything

```bash
# 1) Backend API (http://localhost:4000) — needs server/.env (see server/.env.example)
npm --prefix server install   # already done if server/node_modules/ exists
npm --prefix server run seed  # create/update the superadmin from server/.env (once)
npm --prefix server start

# 2) Expo app (Metro on http://localhost:8081)
npm install                   # already done if node_modules/ exists
npm start
```

Then scan the QR code with **Expo Go** (same Wi-Fi), or press `i` (iOS simulator) / `a` (Android emulator) / `w` (web).
Phone: `exp://<your-LAN-IP>:8081`.

## Logins & account model

- **Superadmin**: exactly one, email + password from `server/.env`
  (`SUPERADMIN_EMAIL` / `SUPERADMIN_PASSWORD`, seeded — there is no superadmin signup).
- **Shop owner (admin)**: self-signup in the app — login screen → “New shop owner? Create account”
  (`POST /auth/register-owner` with name, shop name, email, password). New owners are
  **pending (inactive)** until the superadmin activates them on the Super screen
  (login is blocked with an “awaiting approval” message until then). The superadmin can
  also create owners directly via `POST /super/users`, and deactivate any owner at any time.
- **Renter**: **no signup.** The owner creates renter accounts in the app
  (Renters → Add). A renter's **username is their phone number** and the password is the **PIN**
  set by the owner (login: phone + PIN). WhatsApp invoice/reminder links use that same phone number.

## API URL (app side)

Root `.env` sets `EXPO_PUBLIC_API_URL` (currently this machine's LAN IP `:4000`, so a
physical phone can reach it). Restart `npm start` after changing it. If unset,
defaults are Android emulator `http://10.0.2.2:4000`, iOS simulator/web `http://localhost:4000`.
See `src/api.ts` and `.env.example`.

## Checks

`npx expo-doctor` (20/20), `npx tsc --noEmit`, `npm audit` — all clean.
`npx expo export --platform ios|android|web` all bundle successfully.

## Build for Play Store

`npm i -g eas-cli`, `eas login`, `eas build -p android --profile production` (creates the .aab), then upload it in Google Play Console. **First replace the placeholder `EXPO_PUBLIC_API_URL` in `eas.json`** with your production API URL (the deploy needs the `server/` code hosted somewhere reachable over **HTTPS** — e.g. a small VPS/Render/Railway with the same env vars).

### Google Play checklist (what's done vs what only you can do)

Done in the app/repo:
- Signed-ready config: package `com.flowentech.dokanvara`, `versionCode`, adaptive icon, splash screen, description, photo-permission text.
- Privacy Policy + Terms screens in-app (login footer, Settings, renter My-bills), full text in `src/legal.tsx`.
- Account deletion in-app (owner: Settings → Delete my account; renter: My bills → Delete my account) via `DELETE /auth/account`, cascade-deleting all store data.
- Hostable pages: `privacy-policy.html`, `account-deletion.html` (serve the repo root, keep `assets/` alongside).
- Store assets: `assets/icon.png` (1024), `assets/feature-graphic.png` (1024×500), `assets/splash.png`.

✅ **Done:** support email `support@flowentech.co` and legal company **Flowentech** confirmed.
🌐 **Live legal pages (GitHub Pages):**
- Privacy Policy: https://israfil-hossain.github.io/dokanvara/privacy-policy.html
- Account deletion: https://israfil-hossain.github.io/dokanvara/account-deletion.html

⚠️ **Still needs you (cannot be done in code):**
3. **Deploy `server/` publicly over HTTPS** and set that URL in `eas.json` production env (replace `https://api.yourdomain.com`). The LAN-IP `.env` is dev-only.
4. **Google Play Developer account** ($25 one-time) under your org identity, then create the app, complete the listing, **Data safety** form (collects: name/email/phone, financial/billing info, photos (store logo); no ads; data encrypted in transit + deletable in-app), **content rating** questionnaire, **target audience** (business app — not children), and upload the `.aab` from EAS.
