# Utenti con permessi, francese e sicurezza — design

Data: 2026-12-07

## Perché

- Il titolare (lo zio) vuole far lavorare altre persone nell'area riservata
  dando a ciascuno solo quello che gli serve (es. un cameriere che gestisce
  solo le prenotazioni), e vuole poter aggiungere/togliere utenti e permessi
  da solo, dal pannello.
- Oggi chi è admin si decide con un'email scritta in tre posti
  (`NEXT_PUBLIC_ADMIN_EMAILS`, `firestore.rules`, `storage.rules`): va
  eliminata questa duplicazione.
- Aggiungere il francese come quinta lingua del sito pubblico.
- Controllo di sicurezza del sito, con correzione dei punti trovati.

## Obiettivi

1. Utenti multipli con permessi a caselle, gestiti dal titolare nella nuova
   sezione **Utenti** del pannello.
2. Nessuna email admin scritta nel codice o nelle regole.
3. I permessi valgono davvero: pannello, API **e** regole Firebase (il
   pannello scrive su Firestore/Storage direttamente dal browser).
4. Sito, email ai clienti e menu disponibili in francese.
5. Correzioni di sicurezza elencate più sotto.

## Non obiettivi

- Registro di "chi ha fatto cosa" sulle prenotazioni (possibile in futuro).
- Spostare tutte le scritture del pannello sul server (approccio C scartato).
- Privacy e termini di prenotazione in francese (restano in italiano, come
  per le altre lingue).
- Content-Security-Policy completa (rischio di rompere Turnstile, Firebase,
  video e immagini; si mettono solo gli header sicuri).
- Autenticazione a due fattori (richiede Identity Platform a pagamento).

## Anti-obiettivi (sarebbe un fallimento anche se "funziona")

- Il titolare resta chiuso fuori dal pannello (nessuno con permesso Utenti).
- Un utente con solo "Prenotazioni" riesce a modificare il menu passando
  dalla console del browser.
- Il deploy rompe l'accesso attuale dello zio anche per pochi minuti.
- Prove fatte scrivendo su Firebase/Resend di produzione da localhost.

## Vincoli

- `.env` locale = produzione: prove su emulatori Firebase, mai scritture di
  prova in produzione senza chiedere.
- Un solo push su GitHub alla fine di tutto (piano Netlify gratuito).
- `firebase-admin` resta alla 13 (la 14 manda in crash le funzioni Netlify):
  quindi `npm audit fix` **senza** `--force`.
- Next.js 16 con API diverse dal solito: leggere `node_modules/next/dist/docs/`
  prima di toccare config/header.

## Approcci considerati

| | Approccio | Pro | Contro |
|---|---|---|---|
| **A (scelto)** | Permessi come *custom claims* Firebase sull'account | niente email nel codice; regole senza letture extra (gratis); poche modifiche al codice esistente | un permesso tolto vale nelle regole Firestore fino alla scadenza del token (max 1 ora) |
| B | Collezione `staff/{uid}` letta dalle regole con `get()` | modifiche istantanee | una lettura in più per ogni operazione; ruolo in due posti da tenere allineati |
| C | Tutte le operazioni del pannello passano da API server | il più blindato | riscrittura di gran parte del pannello, settimane |

Scelto **A** dall'utente: elimina le tre liste, costa zero, il limite di
un'ora è coperto revocando le sessioni (vedi sotto).

## Parte 1 — Utenti e permessi

### Permessi (decisi con l'utente)

| Chiave | Nome nel pannello | Sblocca |
|---|---|---|
| `reservations` | Prenotazioni | lista richieste, accetta/rifiuta/proponi orario, prenotazioni manuali, arrivi, pulizia vecchie |
| `settings` | Impostazioni prenotazioni | orari, capienza, giorni di chiusura, eccezioni |
| `menu` | Menu | piatti, categorie, ingredienti, foto, traduzioni |
| `users` | Utenti | crea/modifica/disattiva utenti e permessi |

Claim sull'account: `{ perms: ["reservations", "settings", "menu", "users"] }`
(solo quelli concessi). Un account senza `perms` o con lista vuota non entra.

### Dove si controllano

- **Regole Firestore**: funzione `can(p)` =
  `request.auth != null && request.auth.token.perms is list && p in request.auth.token.perms`.
  - `reservations`, `reservation_status` → `can('reservations')`
  - `menu_items`, `menu_categories`, `menu_ingredients` → `can('menu')`
  - (`reservation_settings` è letta/scritta solo dal server: resta chiusa.)
- **Regole Storage**: scrittura su `menu-items/**` → `can('menu')`.
- **API**: `requireAdmin(request)` diventa `requirePermission(request, perm | perm[])`
  (basta uno dei permessi elencati). Verifica il token con
  `verifyIdToken(token, true)` (controlla anche le sessioni revocate).
  - `reservations/[code]/decision`, `admin/reservations/manual`,
    `admin/reservations/[code]`, `admin/reservations/cleanup` → `reservations`
  - `admin/reservations/settings` GET → `reservations` **o** `settings`
    (il pannello prenotazioni legge gli orari); PUT → `settings`
  - `admin/menu/revalidate`, `admin/menu/translate` → `menu`
  - nuove `admin/users/*` → `users`
- **Pannello**: legge i permessi da `user.getIdTokenResult()`; mostra solo le
  sezioni concesse (barra in basso e home). La home si abbona solo alle
  collezioni consentite (altrimenti Firestore dà errore di permesso): i
  contatori del menu compaiono solo con `menu`, quelli delle prenotazioni
  solo con `reservations`. Se l'URL chiede una sezione non concessa si apre
  la prima consentita.
- **Login**: entra chi ha almeno un permesso; altrimenti messaggio "Account
  senza permessi, chiedi al titolare" e logout.
- Si eliminano `src/lib/auth.ts`, `NEXT_PUBLIC_ADMIN_EMAILS` (anche da
  `.env.example`) e le liste email nelle regole.

### Sezione Utenti (nuova voce del pannello, solo con `users`)

- Elenco: nome, email, permessi (spunte), stato (attivo / disattivato /
  invito non ancora accettato), ultimo accesso.
- **Nuovo utente**: nome, email, spunte. Il server crea l'account Firebase
  senza password, assegna i permessi e manda via Resend un'email in italiano
  "Sei stato aggiunto all'area riservata di Duecento Grammi" con il link per
  scegliere la password (link di reimpostazione password generato da
  Firebase Admin). Lo zio non conosce mai le password altrui.
  Se l'email esiste già come account Firebase: si aggiornano i permessi di
  quell'account invece di crearne un altro.
- **Modifica**: spunte e nome. Al salvataggio il server aggiorna i claim e
  **revoca le sessioni** dell'utente: alla prossima chiamata API o entro
  un'ora al massimo (regole Firestore) deve rientrare con i permessi nuovi.
  Il pannello di chi è stato modificato, se è aperto, se ne accorge al
  prossimo errore di autorizzazione e lo riporta al login.
- **Rimanda invito**: nuova email con link password (anche come "password
  dimenticata" gestita dal titolare).
- **Disattiva / Riattiva**: account Firebase `disabled` + revoca sessioni.
- **Elimina**: con conferma; cancella l'account Firebase.
- Protezioni (lato server, non solo interfaccia):
  - non si può togliere `users` all'ultimo utente attivo che ce l'ha, né
    disattivarlo o eliminarlo;
  - non si può disattivare o eliminare se stessi né togliersi `users`.
- L'elenco mostra solo gli account Firebase con claim `perms` oppure creati
  dalla sezione Utenti (account registrati da fuori non compaiono).

API: `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/[uid]`,
`POST /api/admin/users/[uid]/invite`. Validazione con zod; email
normalizzata minuscola; nome max 60 caratteri.

### Passaggio dal vecchio al nuovo (senza interruzioni)

1. Script `scripts/admin-users-bootstrap.mjs <email>` (prima a secco, poi
   vero): dà tutti e quattro i permessi all'account attuale dello zio. Il
   vecchio codice ignora i claim, quindi si può lanciare prima del deploy.
2. Push unico → controllo del permalink Netlify → pubblicazione.
3. Subito dopo: `firebase deploy --only firestore:rules,storage` (nuove
   regole a permessi). Tra 2 e 3 lo zio funziona con entrambe le versioni
   perché ha sia l'email sia i claim.
4. Lo zio esce e rientra una volta (o aspetta il rinnovo del token).
5. Togliere `NEXT_PUBLIC_ADMIN_EMAILS` da Netlify (senza nuovo deploy: al
   prossimo build sparisce comunque).

## Parte 2 — Francese

- `messages/fr.json` completo (tradotto da Claude), stesse chiavi di `it.json`.
- `fr` aggiunto in: `routing.locales`, matcher di `src/proxy.ts`, schema
  `locale` di `POST /api/reservations` (derivato da `routing.locales` invece
  che scritto a mano), `reservation-i18n.ts` (messaggi + `fr-FR`),
  `CONTENT_LOCALES`, selettore lingua (Français, bandiera `fr.svg` da
  aggiungere in `public/assets/flags/`), `seo.ts`/sitemap (hreflang),
  `menu-translator.ts`, pannello traduzioni menu.
- Menu: dopo il deploy del codice o subito prima, Claude esporta i piatti con
  `npm run menu:i18n:export`, li traduce e li importa con
  `npm run menu:i18n:import -- fr <file>` (scrive su Firestore di produzione:
  è il flusso già concordato per le traduzioni). Finché un piatto non è
  tradotto il menu francese mostra l'italiano, come per le altre lingue.

## Parte 3 — Sicurezza

Trovati nel controllo del 2026-12-07:

| # | Problema | Correzione |
|---|---|---|
| S1 | Dipendenze con vulnerabilità note, tra cui **Next.js critica** (16.0–16.4.4), zod, websocket-driver | `npm audit fix` (senza `--force`), verifica che `firebase-admin` resti 13 e `next` 16.x; build e lint |
| S2 | Regole basate sull'email senza controllo che sia verificata | risolto dalla Parte 1 (claim) |
| S3 | Token admin non controllati contro sessioni revocate | `verifyIdToken(token, true)` (Parte 1) |
| S4 | Nessun header di sicurezza | in `next.config.ts`: `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` + `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimale |
| S5 | Chiunque può far partire email di riepilogo a indirizzi altrui prenotando a raffica (fermato solo da Turnstile) | massimo **3 prenotazioni attive future per email** (pending/confirmed/proposed); oltre: errore tradotto "hai già troppe prenotazioni attive, chiamaci" |
| S6 | Input admin poco limitati: prenotazione manuale senza lunghezze massime; data/ora proposta non validate | stessi limiti della prenotazione pubblica; regex data/ora sulla proposta |
| S7 | Verifiche da fare nelle console (non nel codice) | Turnstile attivo su Netlify (se manca la chiave il server non verifica nulla); disattivare la registrazione libera di account in Firebase Auth; password robusta per lo zio |

## Lasciato a chi costruisce

- Aspetto della sezione Utenti: seguire lo stile dei pannelli esistenti
  (card, modali `admin-modal`, dock mobile).
- Testi esatti dell'email di invito e dei messaggi di errore (italiano).
- Struttura interna dei file (es. `src/lib/admin-permissions.ts` condiviso
  tra server e client per le chiavi e le etichette dei permessi).

## Verifica

- `tsc`, `npm run lint`, `npm run build`.
- Regole Firestore e Storage provate sull'**emulatore**: per ogni permesso,
  lettura/scrittura consentita e negata sulle collezioni giuste.
- Flusso utenti (crea, modifica, disattiva, protezioni ultimo titolare) con
  emulatori Auth + Firestore, mai sulla produzione.
- Pagine francesi in `next dev` (solo lettura, nessuna prenotazione).
- Dopo il deploy l'utente prova: login dello zio, creazione di un utente
  "solo prenotazioni" con la sua email personale, sito in francese.
