# Utenti: permessi nella riga — piano

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** sezione Utenti con permessi accendibili nella riga, tasto ⋯ e "Aggiungi persona" con ruoli veloci.

**Architecture:** logica pura (cambio di un permesso, ruoli) in `src/lib/admin-users.ts` provata con `node --test`; il componente `admin-users-panel.tsx` riscritto usando le API esistenti (`PATCH/DELETE /api/admin/users/[uid]`, `POST /api/admin/users`, `POST …/invite`), che non cambiano.

**Tech Stack:** Next.js 16 (client component), CSS in `globals.css`.

**Spec:** `docs/superpowers/specs/2026-12-07-utenti-permessi-in-riga-design.md`

## Global Constraints

- Nessun cambio a API, regole Firebase, `checkUserChange`.
- Solo emulatori per le prove; niente "Rimanda invito" / "Aggiungi persona" di prova se il server non ha chiavi finte di Resend.
- Un solo push alla fine di tutto (non in questo piano).

## Review Focus

- Doppio tocco veloce sulla stessa riga: un solo salvataggio alla volta (riga bloccata finché non risponde).
- Errore del server (ultimo con permesso Utenti): messaggio visibile, pastiglie tornano allo stato del server.
- Annulla dopo che la lista si è ricaricata: rimette i permessi di prima di quel tocco, non uno stato vecchio di altri.
- Tasto ⋯ aperto + Esc / clic fuori: si chiude; il fuoco torna al tasto.
- Telefono 390px: pastiglie sotto il nome, nessuno scorrimento orizzontale.

---

### Task 1: Logica pura

**Files:** Modify `src/lib/admin-permissions.ts`, `src/lib/admin-users.ts`; Test `tests/admin-users.test.ts`, `tests/admin-permissions.test.ts`

**Produces:**
- `ADMIN_PERMISSION_LABELS[p].short: string` — reservations "Prenotazioni", settings "Orari", menu "Menu", users "Utenti".
- `toggleStaffPermission(perms: readonly AdminPermission[], permission: AdminPermission): AdminPermission[] | null` — aggiunge/toglie mantenendo l'ordine di `ADMIN_PERMISSIONS`; `null` se toglierebbe l'ultimo.
- `STAFF_ROLES: readonly { id: "sala" | "cucina" | "gestione"; label: string; hint: string; perms: AdminPermission[] }[]` — Sala/Prenotazioni/["reservations"], Cucina/Menu/["menu"], Gestione/Tutto/tutti.
- `roleForPerms(perms: readonly AdminPermission[]): StaffRoleId | null` — ruolo con gli stessi permessi (ordine indifferente).

- [ ] Step 1: test — toggle aggiunge in ordine (`["menu"]` + reservations → `["reservations","menu"]`), toglie, `null` sull'ultimo; `roleForPerms(["menu"])==="cucina"`, `roleForPerms(["menu","reservations"])===null`, tutti in ordine sparso → "gestione"; `short` di settings è "Orari".
- [ ] Step 2: `npm test` → falliscono.
- [ ] Step 3: implementare.
- [ ] Step 4: `npm test` → verdi.
- [ ] Step 5: commit "Utenti: logica di permessi e ruoli veloci".

### Task 2: Pannello Utenti

**Files:** Modify `src/components/admin-users-panel.tsx`, `src/app/globals.css` (sostituire le regole `.admin-user-*` non più usate)

**Consumes:** Task 1; `AdminNavIcon` con `icon={permission}` (le chiavi dei permessi coincidono con le sezioni).

- [ ] Step 1: implementare secondo la spec: righe, pastiglie (`button` con `aria-pressed`, `aria-label` col nome lungo), avviso con Annulla 6 s (`role="status"`), ⋯ (menu con Esc/clic fuori), finestra Cambia nome, finestra Aggiungi persona con ruoli, conferma Elimina com'è.
- [ ] Step 2: `npx tsc --noEmit`, `npm run lint` → 0 errori.
- [ ] Step 3: sugli emulatori (Chrome headless, titolare): accendere Menu a cucina@prova.it → avviso; Annulla → torna com'era; ricarica pagina → stato salvato; ultimo permesso → avviso; ⋯ si apre e chiude; foto a 1280 e 390px.
- [ ] Step 4: commit "Utenti: permessi nella riga, tasto ⋯ e ruoli veloci".

### Task 3: Documentazione e verifica

- [ ] Step 1: ROADMAP (rilascio di dicembre) e README se descrivono la sezione Utenti.
- [ ] Step 2: `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` → verdi (i test con emulatori alla fine di tutti i punti).
- [ ] Step 3: commit "Roadmap: sezione Utenti più semplice".
