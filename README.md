# Duecento Grammi

Sito della pizzeria Duecento Grammi (Marcianise) con menu digitale, prenotazioni online e area riservata per gestire menu e prenotazioni.

Stack: Next.js 16 (App Router), React 19, TypeScript, Firebase (Auth, Firestore, Storage), Resend per le email, next-intl per le traduzioni. Deploy su Netlify (`netlify.toml`).

## Funzionalità

- **Home** con video e piatti in evidenza.
- **Menu** (`/menu`; `/en/menu`, `/es/menu`, `/de/menu`): preparato sul server da Firestore e tenuto in cache ([src/lib/public-menu.ts](src/lib/public-menu.ts)), con ricerca, filtro allergeni e piccantezza e dati strutturati schema.org per Google. Si aggiorna subito a ogni salvataggio dal pannello admin e comunque ogni 10 minuti; lo stesso vale per i piatti in evidenza della home.
- **Prenotazioni** (`/prenotazioni` e le versioni `/en`, `/es`, `/de`): wizard in 3 passaggi con disponibilità reale per giorno e orario, protezione anti-spam (Cloudflare Turnstile + campo trappola). Il cliente riceve le email nella lingua in cui ha prenotato: riepilogo, esito (conferma, rifiuto o proposta di un altro orario, accettabile via link firmato) e, se attivo, un promemoria la mattina del giorno prenotato. Dalle email può annullare la prenotazione (link firmato, con pagina di conferma): in area riservata risulta "Annullata dal cliente" e il posto torna libero.
- **Tema natalizio** dall'8 dicembre al 6 gennaio, automatico ogni anno ([src/lib/festive-season.ts](src/lib/festive-season.ts)): neve e auguri in home, rosso bacca, cappello sui titoli di Menu e Prenotazioni, auguri nelle email ai clienti, tessere «Orari delle feste» in home dopo la conferma nel pannello (promemoria dal 1° dicembre). In locale `?festa=1` / `?festa=0` lo forza.
- **Area riservata** (`/riservato/accesso-200g` → `/riservato/dashboard`): home con i numeri del giorno e le richieste da accettare, gestione prenotazioni, impostazioni del servizio (orari, fasce in griglia settimanale, capienza, date speciali dal calendario; si salvano da sole con Annulla), gestione menu (piatti, categorie, ingredienti, foto) e traduzioni del menu. Pezzi comuni delle pagine: `admin-page-head`, `admin-segmented`, `admin-row-menu` (tasto ⋯), `admin-ui-icon`; formati di date e prezzi in `src/lib/admin-format.ts`.

## Avvio locale

```bash
cp .env.example .env.local   # poi compila le variabili (vedi sotto)
npm install
npm run dev                  # http://localhost:3000
```

> Attenzione: se `.env.local` punta al progetto Firebase e al Resend di produzione, le prenotazioni di prova finiscono nel database vero e partono email vere.

## Variabili d'ambiente

Tutte elencate con commenti in [.env.example](.env.example). In sintesi:

| Gruppo | Variabili | Note |
|---|---|---|
| Firebase client | `NEXT_PUBLIC_FIREBASE_*` | Pubbliche per natura. |
| Firebase Admin | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Service account, usato dalle API. |
| Email | `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `OWNER_EMAIL` | |
| Link email | `RESERVATION_ACTION_SECRET` | Firma HMAC dei link nelle email (accetta/rifiuta proposta, annulla prenotazione). Obbligatoria in produzione. |
| Promemoria | `CRON_SECRET` | Attiva l'email di promemoria del giorno, inviata ogni mattina da [netlify/functions/reservation-reminders.mts](netlify/functions/reservation-reminders.mts). Se vuota i promemoria sono spenti. |
| Anti-spam | `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Da [Cloudflare Turnstile](https://dash.cloudflare.com/?to=/:account/turnstile) (gratuito). Se vuote la protezione è disattivata. |
| Traduzioni | `ANTHROPIC_API_KEY` | Serve solo al pulsante "Traduci automaticamente" in area riservata. |

## Traduzioni (next-intl)

- Lingue in [src/i18n/routing.ts](src/i18n/routing.ts): italiano senza prefisso (URL di sempre), inglese, francese, spagnolo e tedesco con prefisso (`/en`, `/fr`, `/es`, `/de`). La lingua si cambia dalla bandierina in alto a destra ([language-menu.tsx](src/components/language-menu.tsx), link calcolati in [locale-path.ts](src/lib/locale-path.ts)): le pagine non tradotte portano alla home nella lingua scelta. Niente rilevamento automatico dal browser.
- Sono tradotte solo le pagine elencate in `LOCALIZED_PATHS` (home, menu e prenotazioni), che stanno sotto `src/app/[locale]/`. Privacy e area riservata restano solo in italiano. Gli orari della home si traducono in [opening-hours.ts](src/lib/opening-hours.ts).
- **Testi dell'interfaccia**: `messages/<lingua>.json` (stesse chiavi in tutti i file).
- **Contenuti del menu** (nomi, descrizioni, ingredienti, categorie): campo `i18n.<lingua>` sui documenti Firestore. Se l'italiano di un piatto cambia, la versione tradotta mostra l'italiano finché non viene ritradotto (per non mostrare ingredienti sbagliati). Dettagli in [src/lib/menu-translations.ts](src/lib/menu-translations.ts).
- **Tradurre piatti nuovi o modificati** (senza servizi a pagamento):
  ```bash
  npm run menu:i18n:export            # scrive menu-i18n-todo.json con ciò che manca, per lingua
  # tradurre il file (un JSON per lingua: { "items": { id: {nome, descrizione, ingredienti} }, "cats": { id: nome } })
  npm run menu:i18n:import -- es traduzioni-es.json --dry   # controlla senza scrivere
  npm run menu:i18n:import -- es traduzioni-es.json         # scrive su Firestore (produzione)
  # il sito mostra le nuove traduzioni entro 10 minuti (cache del menu pubblico)
  ```
  L'import rifiuta il file se un campo vuoto in italiano non lo è nella traduzione (o viceversa) o se il numero di ingredienti non coincide.
- In alternativa, area riservata → Menu → Traduzioni: modifica manuale voce per voce, e il pulsante "Traduci automaticamente" (richiede `ANTHROPIC_API_KEY`, servizio a pagamento).
- Per aggiungere una lingua: aggiungila a `routing.locales`, crea `messages/<lingua>.json`, aggiungila a `CONTENT_LOCALES`, al matcher in [src/proxy.ts](src/proxy.ts), all'enum `locale` in `api/reservations/route.ts`, a `LANGUAGES` in `language-menu.tsx` (con la bandiera in `public/assets/flags/`) e alle frasi degli orari in `opening-hours.ts`.

## Struttura

```
src/
  app/
    [locale]/, [locale]/menu, [locale]/prenotazioni   pagine tradotte (home compresa)
    api/reservations/...                   API pubbliche (disponibilità, nuova prenotazione, risposta a proposta)
    api/admin/...                          API admin (token Firebase + whitelist, vedi lib/admin-auth.ts)
    riservato/...                          area riservata
  components/
    admin-menu/, admin-reservations/       tipi e funzioni di supporto dei pannelli admin
  hooks/                                   hook client (menu live, etichette tradotte)
  i18n/                                    configurazione next-intl
  lib/                                     logica condivisa (Firebase, email, date in ora italiana, traduzioni)
messages/                                  testi dell'interfaccia per lingua
```

Note:
- Tutte le date di calendario lato server usano l'ora italiana ([src/lib/rome-time.ts](src/lib/rome-time.ts)): il server di hosting gira in UTC.
- Le foto del menu possono essere servite solo da Firebase Storage e Cloudinary (`images.remotePatterns` in `next.config.ts`).

## Regole Firebase

Le regole di sicurezza sono in [firestore.rules](firestore.rules) e [storage.rules](storage.rules). Dopo ogni modifica vanno pubblicate:

```bash
firebase deploy --only firestore:rules,storage
```

Prova delle regole sull'emulatore (progetto finto, nessun dato reale): `npm run test:rules`.

## Utenti e permessi dell'area riservata

Ogni account ha nel claim Firebase `perms` i permessi `reservations`, `settings`, `menu`, `users`. Regole, API e pannello leggono solo quelli: nessuna email è scritta nel codice. Gli utenti si gestiscono dalla sezione **Utenti** del pannello (serve il permesso Utenti): il nuovo utente riceve un'email con un link alla pagina del sito `/riservato/password` (non quella di Firebase) per scegliere la password; finito, torna all'accesso con l'email già scritta. Dalla pagina di accesso **Password dimenticata?** manda lo stesso link, ma solo agli account dello staff attivi (risposta sempre uguale, con Turnstile); dentro il pannello, il cerchio con l'iniziale ha **Cambia password** (chiede quella attuale). I permessi si cambiano toccando le pastiglie nella riga di ogni persona (si salvano subito); il resto sta nel tasto ⋯.

Primo titolare (o per recuperare l'accesso): `npm run admin:bootstrap -- <email> --dry`, poi senza `--dry`.

## Prova in locale con dati finti (emulatori)

Il `.env` locale punta alla produzione: per provare pannello e prenotazioni senza toccarla si usano gli emulatori Firebase.

```bash
node scripts/dev-emulator-seed.mjs export <file.json>      # legge (solo lettura) menu e impostazioni
npx firebase emulators:start --only auth,firestore,storage --project demo-dg
# in un altro terminale, con FIRESTORE_EMULATOR_HOST=127.0.0.1:8181 e FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099:
node scripts/dev-emulator-seed.mjs import <file.json>      # menu + utenti e prenotazioni finti
```

Poi `next dev` con `NEXT_PUBLIC_FIREBASE_EMULATORS=1`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-dg`, le tre variabili `*_EMULATOR_HOST` e chiavi finte per Resend/Telegram (le email non partono). Utenti di prova: `titolare@prova.it`, `cameriere@prova.it`, `cucina@prova.it`, password `prova1234`.

## Deploy (Netlify)

Imposta le stesse variabili di `.env.example` nelle impostazioni del sito Netlify. Build: `npm run build`.
