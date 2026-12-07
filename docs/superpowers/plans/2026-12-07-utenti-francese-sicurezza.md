# Utenti con permessi, francese e sicurezza — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permessi per utente (custom claims) gestiti dal pannello, francese come quinta lingua, correzioni di sicurezza.

**Architecture:** I permessi stanno nel claim `perms` dell'account Firebase; regole Firestore/Storage, API (`requirePermission`) e pannello leggono solo quello. Una sezione Utenti chiama nuove API server che usano Firebase Admin. Il francese si aggiunge alle liste di lingue esistenti.

**Tech Stack:** Next.js 16 (App Router), next-intl 4, Firebase (client 12, admin 13), zod 4, Resend. Test: `node:test` con `--experimental-strip-types`, `@firebase/rules-unit-testing` su emulatore.

**Spec:** `docs/superpowers/specs/2026-12-07-utenti-francese-sicurezza-design.md`

## Global Constraints

- `.env` locale = produzione: nessuna scrittura su Firebase/Resend di produzione durante lo sviluppo; test solo su emulatori con progetto `demo-dg`.
- `firebase-admin` resta `^13`; `next` resta `16.x`; mai `npm audit fix --force`.
- Un solo push alla fine, dopo conferma dell'utente; commit locali liberi.
- Leggere `node_modules/next/dist/docs/` prima di toccare `next.config.ts`.
- Chiavi permessi: `reservations`, `settings`, `menu`, `users`. Claim: `perms: string[]`.
- Testi del pannello e delle email admin in italiano.

## Review Focus

1. Utente con solo `reservations` apre `/riservato/dashboard?tab=menu` → deve vedere Prenotazioni, nessun errore di permesso Firestore in console (Task 7).
2. Il titolare prova a togliersi `users` o a disattivarsi → rifiutato dal server, non solo nascosto (Task 5, test `guards`).
3. Email del nuovo utente con maiuscole/spazi o già esistente in Firebase → nessun doppione, permessi aggiornati (Task 5).
4. Token con claim `perms` non lista (es. stringa) → nessun accesso, né regole né API (Task 2 e 4).
5. Prenotazione da `/fr/prenotazioni` → email al cliente in francese, date `fr-FR` (Task 9).

---

### Task 1: Dipendenze e header di sicurezza (S1, S4)

**Files:** Modify `package.json`, `package-lock.json`, `next.config.ts`

- [ ] `npm audit fix` (senza `--force`). Verifica: `npm ls next firebase-admin zod` → next 16.x ≥ 16.4.5, firebase-admin 13.x, zod ≥ 4.6.6. `npm audit --omit=dev` → nessuna critica su `next`.
- [ ] In `next.config.ts` aggiungere `async headers()` su `source: "/:path*"`: `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy: frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` (controllare nella doc di Next 16 la forma di `headers`).
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build` → OK.
- [ ] Commit `Sicurezza: librerie aggiornate e header HTTP`.

### Task 2: Modulo permessi condiviso

**Files:** Create `src/lib/admin-permissions.ts`, `tests/admin-permissions.test.ts`; Modify `package.json` (script `test`)

**Interfaces — Produces:**
- `ADMIN_PERMISSIONS = ["reservations","settings","menu","users"] as const`; `type AdminPermission`
- `ADMIN_PERMISSION_LABELS: Record<AdminPermission, { label: string; description: string }>` (testi della tabella nello spec)
- `readPermissions(claims: Record<string, unknown> | undefined | null): AdminPermission[]` — solo valori validi, senza doppioni, nell'ordine di `ADMIN_PERMISSIONS`; `[]` se `perms` non è array
- `hasAnyPermission(perms: readonly AdminPermission[], required: AdminPermission | readonly AdminPermission[]): boolean`
- Nessun import con alias `@/` (deve girare sotto `node --test`).

- [ ] Test: `readPermissions({perms:["menu","x","menu","users"]})` → `["menu","users"]`; `readPermissions({perms:"menu"})` → `[]`; `readPermissions(undefined)` → `[]`; `hasAnyPermission(["menu"], ["reservations","settings"])` → false; `hasAnyPermission(["settings"], ["reservations","settings"])` → true.
- [ ] Script `"test": "node --experimental-strip-types --no-warnings --test tests/*.test.ts"`; eseguire → FAIL.
- [ ] Implementare; `npm test` → PASS. Commit.

### Task 3: API protette per permesso (+ S3, S6)

**Files:** Modify `src/lib/admin-auth.ts` e tutte le route che usano `requireAdmin` (elenco nello spec, Parte 1 "API"); `src/app/api/admin/reservations/manual/route.ts`; `src/app/api/reservations/[code]/decision/route.ts`

**Interfaces — Produces:** `requirePermission(request: Request, required: AdminPermission | readonly AdminPermission[]): Promise<{ ok: true; user: DecodedIdToken; perms: AdminPermission[] } | { ok: false; response: NextResponse }>`. 401 senza token / token non valido o revocato (`verifyIdToken(token, true)`), 403 se nessun permesso richiesto. `requireAdmin` e `isAllowedAdminEmail` non sono più usati dal server.

- [ ] Sostituire `requireAdmin` con `requirePermission` secondo la mappa dello spec (settings GET = `["reservations","settings"]`, PUT = `"settings"`).
- [ ] S6: manual → `customerName` `.trim().min(2).max(80)`, `phone` `.max(30)`, `email` `.max(254)`; decision → `proposedDate` `.regex(DATE_KEY_REGEX)`, `proposedTime` `.regex(TIME_REGEX)` (opzionali).
- [ ] `grep -rn requireAdmin src` → nessun risultato; `tsc`, `lint` OK. Commit.

### Task 4: Regole Firestore e Storage a permessi

**Files:** Modify `firestore.rules`, `storage.rules`, `firebase.json` (emulatori firestore 8080, storage 9199, auth 9099); Create `tests/rules/rules.test.mjs`; Modify `package.json` (devDep `@firebase/rules-unit-testing`, script `test:rules`)

- [ ] Script: `"test:rules": "firebase emulators:exec --only firestore,storage --project demo-dg \"node --test tests/rules/\""`.
- [ ] Test (contesti autenticati con token `{perms:[...]}`): `reservations` lettura/scrittura OK con `reservations`, negata con `["menu"]`, con `{perms:"reservations"}`, con email `mail@duecentogrammi.it` senza perms, e da anonimo; `menu_items`/`menu_categories`/`menu_ingredients` OK solo con `menu`; `reservation_settings` negata a tutti dal client; Storage `menu-items/x.webp` scrittura solo con `menu`, lettura pubblica.
- [ ] `npm run test:rules` → FAIL con le regole attuali; scrivere `can(p)` come da spec, nessuna email nelle regole; → PASS. Commit.

### Task 5: API Utenti ed email di invito

**Files:** Create `src/lib/admin-users.ts`, `tests/admin-users.test.ts`, `src/app/api/admin/users/route.ts`, `src/app/api/admin/users/[uid]/route.ts`, `src/app/api/admin/users/[uid]/invite/route.ts`; Modify `src/lib/email.ts`

**Interfaces — Produces:**
- `type StaffUser = { uid: string; email: string; name: string; perms: AdminPermission[]; disabled: boolean; invitePending: boolean; lastSignInAt: string | null }` (`invitePending` = mai fatto login)
- Pura, testata: `checkUserChange(input: { actorUid: string; targetUid: string; users: StaffUser[]; change: { perms?: AdminPermission[]; disabled?: boolean; delete?: boolean } }): string | null` → messaggio d'errore italiano o null
- `GET /api/admin/users` → `{ users: StaffUser[] }` (account Auth con claim `perms` o `staff: true`)
- `POST /api/admin/users` body `{ email, name, perms }` → crea (o aggiorna se esiste `getUserByEmail`), claim `{ perms, staff: true }`, `revokeRefreshTokens`, invia invito → `{ user: StaffUser, inviteSent: boolean }`
- `PATCH /api/admin/users/[uid]` body `{ name?, perms?, disabled? }`; `DELETE /api/admin/users/[uid]`; `POST /api/admin/users/[uid]/invite`
- `sendStaffInviteEmail({ toEmail, name, link, perms }): Promise<void>` in `email.ts` (stesso layout delle email esistenti, oggetto "Accesso all'area riservata Duecento Grammi"), link da `getAdminAuth().generatePasswordResetLink(email)`

- [ ] Test `checkUserChange`: togliere `users` all'unico utente attivo con `users` → errore; a uno di due → null; disattivare/eliminare se stessi → errore; togliersi `users` → errore; disattivare l'ultimo con `users` (altro utente) → errore; perms vuoti su un altro utente → null. Eseguire → FAIL, implementare → PASS.
- [ ] Route con `requirePermission(..., "users")`, zod (`email` trim+lowercase max 254, `name` trim 1–60, `perms` array di `AdminPermission` min 1), `checkUserChange` prima di ogni modifica; ogni modifica di perms/disabled → `revokeRefreshTokens`.
- [ ] `tsc`, `lint`, `npm test` OK. Commit.

### Task 6: Script di avvio permessi

**Files:** Create `scripts/admin-users-bootstrap.mjs`; Modify `package.json` (`"admin:bootstrap"`)

- [ ] Uso: `npm run admin:bootstrap -- <email> [--dry]`. Legge `.env` come gli altri script; con `--dry` stampa utente e claim attuali senza scrivere; senza, imposta `{ perms: [tutti e 4], staff: true }` mantenendo gli altri claim, e revoca le sessioni.
- [ ] Prova contro emulatore Auth (`FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099`). Non eseguire in produzione in questo task. Commit.

### Task 7: Login e pannello guidati dai permessi

**Files:** Modify `src/components/admin-login-form.tsx`, `src/components/admin-dashboard.tsx`, `src/app/riservato/dashboard/page.tsx`, `.env.example`; Delete `src/lib/auth.ts`

**Interfaces — Consumes:** `readPermissions`, `hasAnyPermission` (Task 2). **Produces:** sezione `"users"` in `AdminSection`; prop `permissions: AdminPermission[]` passata ai pannelli che ne hanno bisogno.

- [ ] Login: dopo l'accesso `getIdTokenResult(true)`; `perms` vuoti → messaggio "Questo account non ha permessi: chiedi al titolare." + logout.
- [ ] Dashboard: sezioni visibili = home + quelle concesse (`reservations`→Prenotazioni, `settings`→Impostazioni, `menu`→Menu, `users`→Utenti); `onSnapshot` su `reservations` solo con `reservations`, su `menu_*` solo con `menu`, fetch settings solo con `reservations` o `settings`; tab non concesso in URL → home. Una risposta 401/403 da un'API → logout e ritorno al login.
- [ ] Togliere `NEXT_PUBLIC_ADMIN_EMAILS` da `.env.example`; `grep -rn "isAllowedAdminEmail\|ADMIN_EMAILS" src` → vuoto. `tsc`, `lint`, `build` OK. Commit.

### Task 8: Sezione Utenti nel pannello

**Files:** Create `src/components/admin-users-panel.tsx`; Modify `src/components/admin-dashboard.tsx`, `src/app/globals.css` (solo se servono classi nuove)

- [ ] Elenco utenti (nome, email, spunte permessi, stato Attivo/Disattivato/Invito in attesa, ultimo accesso), pulsante "Nuovo utente" (modale `admin-modal` con nome, email, 4 caselle con descrizione), per ogni utente: Modifica, Rimanda invito, Disattiva/Riattiva, Elimina (conferma). Errori del server mostrati così come arrivano. Stile dei pannelli esistenti, dock mobile incluso.
- [ ] Prova manuale con `next dev` puntato agli emulatori (Auth+Firestore, `NEXT_PUBLIC_*` e `FIREBASE_*_EMULATOR_HOST` in un `.env.emulator` non committato): crea, modifica, disattiva, protezione ultimo titolare; utente solo prenotazioni vede solo Prenotazioni. Commit.

### Task 9: Francese

**Files:** Create `messages/fr.json`, `public/assets/flags/fr.svg`; Modify `src/i18n/routing.ts`, `src/proxy.ts`, `src/app/api/reservations/route.ts`, `src/lib/reservation-i18n.ts`, `src/lib/menu-translations.ts`, `src/lib/menu-translator.ts`, `src/components/language-switcher.tsx`, `src/components/site-header.tsx`, `src/components/admin-menu-translations-panel.tsx`, `src/lib/seo.ts`

- [ ] `fr.json` con esattamente le chiavi di `it.json` (verifica: script node che confronta gli insiemi di chiavi annidate → nessuna differenza).
- [ ] `fr` in tutte le liste; `locale` dello schema prenotazioni = `z.enum(routing.locales)`; `INTL_LOCALES.fr = "fr-FR"`; OG `fr_FR`; selettore "Français".
- [ ] `build` OK; `next dev`: `/fr`, `/fr/menu`, `/fr/prenotazioni` in francese, hreflang `fr` presente. Commit.

### Task 10: Limite prenotazioni per email (S5)

**Files:** Modify `src/app/api/reservations/route.ts`, `src/lib/reservation-availability.ts` (o nuovo helper), `messages/*.json`, `src/components/reservation-form.tsx`

**Interfaces — Produces:** `MAX_ACTIVE_RESERVATIONS_PER_EMAIL = 3`; risposta 429 `{ error, code: "too_many_reservations" }`.

- [ ] Prima della transazione: query `reservations` per `email` (minuscola, confronto anche sul valore come inserito) con `date >= oggi` e stato in `ACTIVE_RESERVATION_STATUSES`; ≥ 3 → 429. Il form mostra il testo tradotto `Reservation.tooManyReservations` (5 lingue, con telefono).
- [ ] Verificare se serve un indice composito (email+date): se sì, filtrare la data in memoria per non richiedere indici nuovi. `tsc`, `lint`, `build` OK. Commit.

### Task 11: Verifica finale, traduzioni menu, rilascio

- [ ] `npm test`, `npm run test:rules`, `tsc`, `lint`, `build` tutti OK.
- [ ] Aggiornare `ROADMAP.md` (nuove istruzioni: utenti, bootstrap, regole) e `README` se cita `NEXT_PUBLIC_ADMIN_EMAILS`.
- [ ] **Chiedere conferma all'utente**, poi in ordine: `menu:i18n:export` → traduzione fr → `menu:i18n:import -- fr`; `admin:bootstrap -- --dry` poi vero sull'account dello zio; push unico; controllo permalink; dopo la pubblicazione `firebase deploy --only firestore:rules,storage`.
