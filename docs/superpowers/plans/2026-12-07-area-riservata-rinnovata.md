# Area riservata rinnovata — piano

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** stesso linguaggio calmo in tutto il pannello e azioni frequenti a un tocco (home, prenotazioni, menu, impostazioni), come nell'anteprima approvata.

**Architecture:** stato e chiamate restano nei pannelli esistenti; cambiano markup delle viste e CSS. Logica nuova pura (formati, riepilogo della home, ricerca piatti) in `src/lib/` con test `node --test`. Due componenti comuni: `AdminPageHead`, `AdminSegmented`.

**Tech Stack:** Next.js 16 client components, Firebase client, CSS in `src/app/globals.css`.

**Spec:** `docs/superpowers/specs/2026-12-07-area-riservata-rinnovata-design.md`

## Global Constraints

- Nessun cambio a API, dati, regole Firebase, sito pubblico.
- Nessuna dipendenza nuova; i file in `src/lib/` provati da `node --test` importano a runtime solo con estensione `.ts`.
- Regole CSS vecchie non più usate: tolte, non sovrascritte. Regole nuove con prefisso `admin-` o sotto `.admin-page-main`.
- Prove solo sugli emulatori; Accetta solo su un server di prova con chiavi finte di Resend/Telegram.
- Un solo push alla fine di tutto (non in questo piano).

## Review Focus

- Permessi: cucina (solo Menu) non vede tile, liste o scorciatoie delle prenotazioni; cameriere (solo Prenotazioni) non vede la scorciatoia "Chiudi un giorno" se non ha Impostazioni.
- Doppio tocco su Accetta: una sola chiamata (riga bloccata).
- Impostazioni: barra Salva compare/scompare in base alle modifiche; la conferma uscendo dalla pagina funziona ancora.
- Ricerca piatti con accenti e maiuscole ("crocche" trova "Crocchè").
- Telefono 390px: nessuno scorrimento orizzontale in nessuna pagina.

---

### Task 1: Regole comuni

**Files:** Create `src/lib/admin-format.ts`, `tests/admin-format.test.ts`, `src/components/admin-page-head.tsx`, `src/components/admin-segmented.tsx`; Modify `src/components/admin-dashboard.tsx`, `src/components/admin-users-panel.tsx`, `src/components/admin-reservations-panel.tsx`, `src/components/admin-menu-panel.tsx`, `src/app/globals.css`.

**Produces:**
- `formatDayLabel(dateKey: string, today: string): string` — "Oggi" / "Domani" / "Ieri" / "Mer 9 dic" (giorno con iniziale maiuscola, mese abbreviato senza punto), con " 2027" se l'anno è diverso da quello di `today`.
- `formatLongDate(dateKey: string): string` — "gio 24 dicembre 2026".
- `formatPrice(value: number): string` — "3,50 €".
- `AdminPageHead({ title, subtitle?, actions? }: { title: string; subtitle?: ReactNode; actions?: ReactNode })` — `<header className="admin-page-head">` con `h2` (nascosto sotto 768px), `p`, contenitore azioni.
- `AdminSegmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: ReactNode; count?: number }[]; onChange: (v: T) => void })` — `role="tablist"`, frecce ←/→.
- CSS comuni: `.admin-page-head`, `.admin-segmented`, `.admin-list` (+ righe), `.admin-pill` (`is-new`, `is-wait`, `is-ok`), `.admin-content` max 1040px.

- [ ] Step 1: test di `formatDayLabel` (oggi/domani/ieri/altro giorno/anno diverso), `formatLongDate`, `formatPrice(3.5)==="3,50 €"`, `formatPrice(12)==="12,00 €"`.
- [ ] Step 2: `npm test` → falliscono; implementare; `npm test` → verdi.
- [ ] Step 3: componenti e CSS; dashboard: `.admin-topbar` sostituita da `AdminPageHead` per la home (le sezioni la mettono da sé); Utenti: intestazione con `AdminPageHead` (azione "Aggiungi persona"); Prenotazioni/Menu/Impostazioni: `AdminPageHead` col solo titolo (il resto nei task loro); contenuto in `.admin-content`.
- [ ] Step 4: `npx tsc --noEmit`, `npm run lint`; foto 1280/390 delle cinque sezioni sugli emulatori.
- [ ] Step 5: commit "Pannello: intestazione di pagina, interruttore a segmenti e formati comuni".

### Task 2: Home

**Files:** Create `src/lib/admin-home.ts`, `tests/admin-home.test.ts`, `src/lib/admin-reservation-decision.ts`; Modify `src/components/admin-dashboard.tsx`, `src/components/admin-reservations-panel.tsx` (usa la funzione condivisa; apertura con `openManual`), `src/app/riservato/dashboard/*` solo se serve passare l'intento, `src/app/globals.css` (togliere `.admin-home-*` vecchie).

**Produces:**
- `summarizeHome(rows: HomeReservation[], today: string): { pending: HomeReservation[]; attentionCount: number; tonight: { time: string; names: string[]; guests: number }[]; guestsTonight: number; firstTable: { time: string; name: string } | null }` — `HomeReservation = { code: string; customerName: string; date: string; time: string; guests: number; status: ReservationStatus; notes?: string }`; pending = pending+proposed con `date >= today` ordinate per data/ora; tonight = confermate di oggi per ora.
- `isOpenToday(settings: ReservationSettings, today: string): boolean` — giorno lavorativo e non in `holidays`, oppure in `specialOpenings`.
- `sendReservationDecision({ code, action, ownerResponse?, proposedDate?, proposedTime? }): Promise<{ notificationError?: string }>` — la chiamata di `runDecision` di oggi (token, POST, errori).
- `AdminReservationsPanel` accetta `initialAction?: "new"` (apre la finestra Nuova prenotazione) e `initialView?: "open" | "confirmed"`; Impostazioni accettano `initialTab?: SettingsTab`.

- [ ] Step 1: test di `summarizeHome` (filtra stati e date passate, ordina, raggruppa per ora, primo tavolo, somma coperti) e `isOpenToday` (giorno lavorativo, ferie, apertura straordinaria).
- [ ] Step 2: `npm test` → falliscono; implementare; verdi.
- [ ] Step 3: home secondo la spec (tile, Da gestire con Accetta e ⋯, Stasera, Scorciatoie secondo i permessi; avviso in basso); `runDecision` del pannello usa `sendReservationDecision`.
- [ ] Step 4: `tsc`, `lint`; sugli emulatori (server con chiavi finte): Accetta da home → la richiesta sparisce, avviso; titolare/cameriere/cucina vedono le parti giuste; foto 1280/390.
- [ ] Step 5: commit "Pannello: home con numeri del giorno, richieste da accettare e scorciatoie".

### Task 3: Prenotazioni

**Files:** Modify `src/components/admin-reservations-panel.tsx`, `src/components/admin-reservations/open-reservations-group.tsx`, `confirmed-reservations-group.tsx`, `src/app/globals.css` (togliere regole `admin-reservation-tab*`, `admin-confirmed-day-*`, `admin-reservation-item*` non più usate).

**Consumes:** `AdminPageHead`, `AdminSegmented`, `formatDayLabel`, `sendReservationDecision` (via `runDecision`).

- [ ] Step 1: Da gestire: righe con Accetta (solo pending, chiama `runDecision(row,"confirmed")` senza aprire il dettaglio; riga bloccata con `pendingCode`), ⋯ con Rifiuta…, Proponi un altro orario…, Dettagli, Elimina (apre `openDecisionDialog` dopo `setSelectedCode`); tocco = Dettagli; highlight invariato.
- [ ] Step 2: Confermate: ‹ › + `AdminSegmented` dei giorni + Calendario; gruppi per ora con coperti; righe con Chiama (`tel:`), Arrivato (cerchio con spunta, `aria-pressed`), tocco = Dettagli; stato vuoto senza emoji.
- [ ] Step 3: intestazione con sottotitolo e azioni (interruttore, Nuova solo ≥768px); + rotondo solo <768px; overlay di caricamento solo per azioni dalla finestra.
- [ ] Step 4: `tsc`, `lint`; emulatori: Accetta nella riga, ⋯ › Rifiuta apre la finestra, Arrivato on/off, cambio giorno e calendario; foto 1280/390.
- [ ] Step 5: commit "Pannello: prenotazioni con Accetta nella riga e giornata per orari".

### Task 4: Menu

**Files:** Create `src/lib/admin-menu-search.ts`, `tests/admin-menu-search.test.ts`; Modify `src/components/admin-menu/dishes-view.tsx`, `panel-header.tsx`, `src/components/admin-menu-panel.tsx`, `src/app/globals.css` (togliere `admin-dish-card*`, `dish-square-grid` ecc. non più usate).

**Produces:** `searchDishes<T extends { nome: string; descrizione?: string; ingredienti?: string }>(items: T[], query: string): T[]` — confronto senza accenti e maiuscole, tutte le parole devono comparire; query vuota → tutti.

- [ ] Step 1: test di `searchDishes` ("crocche" trova "Crocchè", più parole, query vuota, spazi).
- [ ] Step 2: `npm test` → falliscono; implementare; verdi.
- [ ] Step 3: intestazione (sottotitolo coi conteggi, `AdminSegmented` Piatti/Ingredienti/Traduzioni, ⋯ azioni di oggi, Nuovo piatto ≥768px), campo Cerca (nei Piatti; con testo cerca in tutte le categorie), categorie leggere (trascinamento e "(nascosta)" invariati), righe piatto (foto, nome ★, descrizione, `formatPrice`, interruttore `toggleItemVisibility`, ⋯ Modifica / In evidenza / Elimina, tocco = Modifica).
- [ ] Step 4: `tsc`, `lint`; emulatori: interruttore, ⋯, cerca, cambio categoria, Ingredienti e Traduzioni ancora usabili; foto 1280/390.
- [ ] Step 5: commit "Pannello: menu in elenco con interruttore, ricerca e azioni in ⋯".

### Task 5: Impostazioni

**Files:** Modify `src/components/admin-reservations-panel.tsx` (parte `settingsOnly`), `settings-general-tab.tsx`, `settings-availability-tab.tsx`, `settings-exceptions-tab.tsx`, `src/app/globals.css` (togliere `admin-settings-tab*`, `admin-settings-slot-chip*` ecc. non più usate).

**Consumes:** `AdminPageHead`, `AdminSegmented`, `formatLongDate`, stato e funzioni di oggi (`setSettings`, `toggleWorkingDay`, `toggleWeeklySlotAvailability`, `saveSettings`, `discardUnsavedSettingsChanges`, `openCalendarPicker`, `removeHoliday`, `removeSpecialOpening`, copia/rigenera).

- [ ] Step 1: Orari a righe (select nativi nella riga; capienza − / + passo 5 tra 1 e 500 con numero scrivibile; sette cerchi dei giorni con `aria-label` intero).
- [ ] Step 2: Fasce orarie: `AdminSegmented` dei giorni, righe fascia con interruttore e "già prenotato", ⋯ con Duplica configurazione e Ripristina configurazione standard.
- [ ] Step 3: Date speciali: gruppi Chiusure e Aperture straordinarie con `formatLongDate`, tasto togli, Aggiungi.
- [ ] Step 4: barra Salva fissa in basso solo con modifiche (Annulla = `discardUnsavedSettingsChanges`, Salva = `saveSettings`); la guardia di uscita invariata.
- [ ] Step 5: `tsc`, `lint`; emulatori: cambio capienza → barra; Annulla la toglie; Salva salva e la toglie; cambio sezione con modifiche → conferma; fasce on/off; aggiungi/togli una chiusura; foto 1280/390.
- [ ] Step 6: commit "Pannello: impostazioni a righe con barra Salva".

### Task 6: Documentazione e verifica finale

- [ ] Step 1: ROADMAP (rilascio di dicembre) e README se descrivono il pannello; registro delle scelte.
- [ ] Step 2: `npm test`, `npm run test:rules`, `npm run test:users-api`, `npx tsc --noEmit`, `npm run lint`, `npm run build` → verdi; chiudere java sulla 8181 e next sulla 3123 se restano aperti.
- [ ] Step 3: commit "Roadmap: area riservata rinnovata".
