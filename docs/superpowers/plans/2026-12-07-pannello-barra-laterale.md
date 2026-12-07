# Pannello: barra laterale, stile e tasto Esci — piano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sostituire la barra in basso del pannello riservato con una barra laterale sottile (≥ 768px) e una barra in alto con menu che scorre (< 768px), ripulire lo stile del guscio e degli elementi condivisi, e rendere Esci sempre raggiungibile e affidabile.

**Architecture:** L'elenco delle voci e i permessi per sezione escono da `admin-dashboard.tsx` in un modulo puro (`src/lib/admin-nav.ts`) provato con `node --test`. Tre componenti client nuovi (barra laterale, navigazione telefono, riquadro profilo) ricevono voci, sezione attiva, conteggio e callback dal dashboard, che resta l'unico a decidere cambi di sezione e uscita (passando sempre da `attemptLeaveSettings`). Lo stile è solo CSS in `globals.css`, limitato a `.admin-page-main`.

**Tech Stack:** Next.js 16 (App Router, componenti client), React, Firebase Auth client, CSS globale, `node --test` con `--experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-12-07-pannello-barra-laterale-design.md` (anteprima: https://claude.ai/artifact/MfFCoFYNqTJTKduDjNHCP6)

## Global Constraints

- Punto di passaggio: `768px` (telefono `< 768px`, barra laterale `≥ 768px`).
- Barra laterale larga `60px`; voce `40×40`, raggio `12px`; filo attivo `3px` verde `var(--accent)` (#3f6f6b).
- Pannello del telefono largo circa `240px`, da sinistra, fondo scurito dietro.
- Schede: bianche, bordo `1px` leggero, raggio `16px`, niente aloni né sfumature, ombra quasi nulla.
- Esci porta sempre a `/riservato/accesso-200g` con `replace`.
- Testi in italiano; voci: Home, Prenotazioni, Menu, Impostazioni, Utenti.
- Prove solo sugli emulatori (`.env` = produzione). Nessun push in questo piano.
- Prima di toccare file Next leggere la guida pertinente in `node_modules/next/dist/docs/`.
- Movimento spento con `prefers-reduced-motion: reduce`.
- Lo stile nuovo non deve cambiare il sito pubblico: ogni regola nuova sta sotto `.admin-page-main` o usa classi `admin-*`.

## Review Focus

- Impostazioni con modifiche non salvate: un clic su una voce della barra o su Esci (computer e telefono) deve aprire la conferma, non perdere i dati.
- Utente con un solo permesso (cameriere, cucina): vede solo Home e la sua voce; un `?tab=` non concesso apre la home.
- Esci premuto due volte di fila o mentre il token si rinnova: una sola navigazione, sempre alla pagina di accesso.
- Telefono con il pannello aperto: Esc, tocco fuori e scelta di una voce lo chiudono; lo sfondo non scorre sotto.
- Barra azioni del Menu sul telefono: resta cliccabile e non coperta, ora che la barra in basso non c'è più.

---

### Task 1: Voci della barra in un modulo puro

**Files:**
- Create: `src/lib/admin-nav.ts`
- Modify: `src/components/admin-dashboard.tsx:26-37` (togliere `AdminSection`, `SECTION_PERMISSION`, `canOpenSection`; importarli)
- Test: `tests/admin-nav.test.ts`

**Interfaces:**
- Produces:
  - `type AdminSection = "home" | "reservations" | "menu" | "settings" | "users"`
  - `type AdminNavItem = { section: AdminSection; label: string }`
  - `canOpenSection(perms: readonly AdminPermission[], section: AdminSection): boolean`
  - `visibleNavItems(perms: readonly AdminPermission[]): AdminNavItem[]` — ordine fisso Home, Prenotazioni, Menu, Impostazioni, Utenti
  - `permissionsSummary(perms: readonly AdminPermission[]): string` — `"Tutti i permessi"` se ha tutti e quattro, altrimenti le etichette brevi unite da `", "`, `"Nessun permesso"` se vuoto
  - `sectionTitle(section: AdminSection, firstName: string): string` — home: `"Ciao <nome>"` o `"Ciao"`; le altre: l'etichetta (Menu si scrive "Menu", senza accento)
- Il modulo importa da `./admin-permissions` con percorso relativo (gira sotto `node --test`).

- [ ] **Step 1: Write the failing tests** in `tests/admin-nav.test.ts`:
  - `visibleNavItems(["reservations"])` → sezioni `["home","reservations"]`
  - `visibleNavItems(["menu"])` → `["home","menu"]`
  - `visibleNavItems(ALL)` → `["home","reservations","menu","settings","users"]` e `label` `["Home","Prenotazioni","Menu","Impostazioni","Utenti"]`
  - `canOpenSection([], "home") === true`; `canOpenSection(["menu"], "users") === false`
  - `permissionsSummary(ALL) === "Tutti i permessi"`; `permissionsSummary(["reservations","menu"]) === "Prenotazioni, Menu"`; `permissionsSummary([]) === "Nessun permesso"`
  - `sectionTitle("home","Giuseppe") === "Ciao Giuseppe"`; `sectionTitle("home","") === "Ciao"`; `sectionTitle("menu","x") === "Menu"`
- [ ] **Step 2: Run** `npm test` → FAIL (modulo mancante).
- [ ] **Step 3: Implement** `src/lib/admin-nav.ts` con le firme sopra; in `permissionsSummary` per `settings` usa "Impostazioni" (non l'etichetta lunga di `ADMIN_PERMISSION_LABELS`).
- [ ] **Step 4: Update** `admin-dashboard.tsx` per importare `AdminSection`, `canOpenSection`, `sectionTitle` da `@/lib/admin-nav` e usare `sectionTitle` al posto di `topbarTitle`.
- [ ] **Step 5: Run** `npm test` e `npx tsc --noEmit` → tutto verde.
- [ ] **Step 6: Commit** `git commit -m "Pannello: voci della barra in un modulo provato"`

### Task 2: Esci affidabile

**Files:**
- Modify: `src/lib/admin-session.ts` (segnale d'uscita)
- Modify: `src/components/admin-dashboard.tsx` (`onLogout`, `leave`, listener `onIdTokenChanged`, intervallo di rinnovo)

**Interfaces:**
- Produces:
  - `markAdminLoggingOut(): void` e `isAdminLoggingOut(): boolean` in `admin-session.ts` (variabile di modulo; `signOutAdmin` non la azzera; la pagina di accesso la azzera con `resetAdminLoggingOut(): void` al montaggio)
  - in `AdminDashboard`: `onLogout(): Promise<void>` — unica uscita volontaria; `logoutError: string | null` mostrato nel riquadro profilo

- [ ] **Step 1: Riprodurre.** Sugli emulatori, come `titolare@prova.it`, premere Esci dalla home 10 volte (rientrando ogni volta) e annotare dove si arriva. Ipotesi: a volte `/`, a volte `/riservato/accesso-200g`. Annotare l'esito in `.superpowers/sdd/2026-12-07-pannello-barra-laterale/progress.md`. Se l'esito smentisce l'ipotesi, fermarsi e indagare (superpowers:systematic-debugging) prima di continuare.
- [ ] **Step 2: Implement.** `onLogout`: se `isAdminLoggingOut()` esci subito; altrimenti `markAdminLoggingOut()`, `await signOutAdmin(auth)` in `try`, poi `router.replace(LOGIN_PATH)`; in `catch` azzera il segnale e imposta `logoutError = "Uscita non riuscita, riprova."`. `leave()`, il listener e l'intervallo di rinnovo non navigano se `isAdminLoggingOut()` è vero. Le uscite automatiche (sessione scaduta, permessi tolti) restano come sono e vanno anch'esse a `LOGIN_PATH`.
- [ ] **Step 3: Verificare.** Ripetere lo Step 1: 10 volte su 10 pagina di accesso; con Indietro non si rientra nel pannello. `npx tsc --noEmit` verde.
- [ ] **Step 4: Commit** `git commit -m "Pannello: Esci porta sempre alla pagina di accesso"`

### Task 3: Barra laterale, riquadro profilo e navigazione del telefono

**Files:**
- Create: `src/components/admin-nav-icon.tsx` (spostare `AdminNavIcon` da `admin-dashboard.tsx:71-135`, classe svg `admin-nav-icon`)
- Create: `src/components/admin-profile-menu.tsx`
- Create: `src/components/admin-sidebar.tsx`
- Create: `src/components/admin-mobile-nav.tsx`
- Modify: `src/components/admin-dashboard.tsx` (montare i nuovi componenti, togliere `.admin-bottom-nav` e il tasto Esci della `admin-topbar`)
- Modify: `src/app/globals.css` (nuove regole; togliere `.admin-bottom-nav`, `.admin-bottom-btn*`, `.admin-bottom-symbol`, `.admin-bottom-badge` e le loro varianti nelle media query; `.admin-page-main` senza `padding-bottom: 7.2rem`; `.admin-menu-mobile-dock` a `bottom: calc(0.6rem + env(safe-area-inset-bottom))` e il tasto fluttuante che stava a `6rem` abbassato di conseguenza)

**Interfaces:**
- Consumes: `AdminNavItem`, `AdminSection`, `permissionsSummary`, `sectionTitle` (Task 1); `onLogout`, `logoutError` (Task 2).
- Produces:
  - `AdminProfileMenu({ name, email, summary, onLogout, error, placement }: { name: string; email: string; summary: string; onLogout: () => void; error: string | null; placement: "sidebar" | "topbar" })` — cerchio con l'iniziale (o "?"), riquadro con nome, email, riassunto, pulsante Esci; chiude con clic fuori ed Esc.
  - `AdminSidebar({ items, active, attentionCount, onOpen, profile }: { items: AdminNavItem[]; active: AdminSection; attentionCount: number; onOpen: (s: AdminSection) => void; profile: ReactNode })` — `<nav aria-label="Sezioni">`, segno "200" in alto, voci con `aria-current="page"` sulla attiva, etichetta col nome al passaggio del mouse e con `:focus-visible`, bollino rosso su `reservations` se `attentionCount > 0`, `profile` in fondo. Nascosta sotto 768px.
  - `AdminMobileNav({ items, active, attentionCount, onOpen, title, profile, summary, name, onLogout }: …)` — barra in alto fissa (tasto menu con `aria-expanded`, titolo, `profile`) e pannello da sinistra con segno, "Duecento Grammi" / "Area riservata", voci con icona, nome e conteggio, in fondo nome, `summary` ed Esci. Chiude con Esc, tocco sul fondo, scelta di una voce; blocca lo scorrimento del `body` mentre è aperto; il fuoco va alla prima voce e torna al tasto menu alla chiusura. Nascosta da 768px in su.
- Vai al sito: `AdminSidebar` e `AdminMobileNav` ricevono anche `onGoToSite: () => void` (barra: voce in fondo sopra il profilo, icona freccia che esce, etichetta "Vai al sito"; telefono: riga in fondo al pannello). Nel dashboard `attemptLeaveSettings` accetta anche `{ goToSite: true }` (stesso schema di `logout`, stato `pendingGoToSite`), e alla fine fa `router.push("/")` senza uscire dall'account.
- Ogni clic su una voce chiama `onOpen(section)` → nel dashboard `openSection` (che passa da `attemptLeaveSettings`); ogni Esci chiama `attemptLeaveSettings({ logout: true })`.

- [ ] **Step 1: Leggere** la guida Next sui componenti client in `node_modules/next/dist/docs/` (cercare "use client").
- [ ] **Step 2: Implement** i quattro componenti e il montaggio nel dashboard; il contenuto delle sezioni sta in un contenitore `.admin-content` con `margin-left: 60px` da 768px in su e `padding-top` pari alla barra in alto sotto 768px.
- [ ] **Step 3: Run** `npm test`, `npx tsc --noEmit`, `npm run lint` → verdi (0 errori).
- [ ] **Step 4: Verificare sugli emulatori** a 1280px e a 390px (strumenti del browser): voci giuste per titolare, cameriere e cucina; bollino; etichette; riquadro profilo; Vai al sito porta a `/` restando collegati (tornando su `/riservato/dashboard` si è ancora dentro); pannello del telefono che si apre e chiude nei tre modi; Impostazioni con una modifica non salvata → voce della barra ed Esci aprono la conferma; barra azioni del Menu cliccabile sul telefono.
- [ ] **Step 5: Commit** `git commit -m "Pannello: barra laterale e menu del telefono al posto della barra in basso"`

### Task 4: Stile del guscio e degli elementi condivisi

**Files:**
- Modify: `src/app/globals.css` (regole `admin-*`: `.admin-topbar`, `.admin-home-*`, `.admin-card`, `.admin-mini-btn`, `.admin-modal*`, etichette di stato delle prenotazioni; `.btn-primary`/`.btn-secondary` solo sotto `.admin-page-main`)
- Modify: `src/components/admin-dashboard.tsx` solo se serve una classe per il titolo o la data

**Interfaces:** nessuna nuova; solo classi esistenti.

- [ ] **Step 1: Implement** secondo la sezione "Stile della pagina" della spec: fondo unico `var(--bg)`; schede bianche, bordo `1px solid rgba(31,42,49,.1)`, raggio `16px`, niente `radial-gradient`/`linear-gradient` di sfondo, ombra al massimo `0 1px 2px rgba(20,40,40,.06)`; titolo sezione Manrope 800 circa `26px`, data sotto in `var(--muted)`; numeri grandi `font-variant-numeric: tabular-nums`; pulsante principale pieno `var(--accent)`, gli altri leggeri; etichette di stato a pastiglia tinta tenue. Togliere le regole che diventano inutili, non lasciarle sovrascritte.
- [ ] **Step 2: Verificare** sugli emulatori a 1280px e 390px: home, prenotazioni, menu, impostazioni, utenti, una finestra (modifica utente) e una conferma; il sito pubblico (`/`, `/menu`, `/prenotazioni`) identico a prima.
- [ ] **Step 3: Run** `npm run lint`, `npm run build` → verdi.
- [ ] **Step 4: Commit** `git commit -m "Pannello: stile più calmo per guscio, schede, pulsanti e finestre"`

### Task 5: Documentazione e verifica finale

**Files:**
- Modify: `ROADMAP.md` (sezione del rilascio di dicembre: barra laterale, Esci, permessi propri non modificabili)
- Modify: `README.md` solo se descrive la barra in basso

- [ ] **Step 1: Aggiornare** ROADMAP e, se serve, README.
- [ ] **Step 2: Verifica completa** con emulatori e server di prova fermati prima (le porte 8181/9099/3000 servono ai test; chiudere il java rimasto sulla 8181): `npm test`, `npm run test:rules`, `npm run test:users-api`, `npx tsc --noEmit`, `npm run lint`, `npm run build` → tutti verdi.
- [ ] **Step 3: Rilanciare** emulatori e server di prova per le prove dell'utente.
- [ ] **Step 4: Commit** `git commit -m "Roadmap: barra laterale del pannello"`

### Task 6: La spiga al posto del "200" (aggiunta del 7/12)

Scelta B dell'anteprima https://claude.ai/artifact/EGL2jJxwEYWjZjm4QKfm3K: simbolo della spiga verde salvia, senza riquadro, in alto nella barra e nell'intestazione del menu del telefono. Scartati: niente (menu del telefono troppo spoglio), spiga sul riquadro (stesso peso di oggi), `logo.jpg` intero (a 34px la scritta non si legge).

**Files:**
- Create: `public/assets/admin-spiga.png` — `logo1_hq.png` ritagliato ai bordi trasparenti e ridotto a 48×96 (circa 9 KB) con sharp; resta `logo1_hq.png` intatto per il sito pubblico.
- Modify: `src/components/admin-sidebar.tsx`, `src/components/admin-mobile-nav.tsx` — lo `<span className="admin-mark" aria-hidden>` resta, senza il testo "200".
- Modify: `src/app/globals.css` — `.admin-mark`: 24×34px, niente riquadro né testo, `background: var(--accent)` con `mask: url(/assets/admin-spiga.png) center / contain no-repeat` (e `-webkit-mask`); nella barra `margin-bottom` tale che la prima voce resti circa alla stessa altezza di prima.

- [ ] **Step 1: Implement** immagine, componenti e CSS come sopra.
- [ ] **Step 2: Verificare** con Chrome headless sugli emulatori a 1280px e 390px (menu aperto): spiga verde nitida, allineata al centro della barra, nessun "200" rimasto.
- [ ] **Step 3: Run** `npm test`, `npx tsc --noEmit`, `npm run lint` → verdi.
- [ ] **Step 4: Commit** `git commit -m "Pannello: la spiga al posto del 200"`
