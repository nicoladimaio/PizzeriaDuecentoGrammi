# Pannello sul telefono: barra in basso, app sulla schermata Home, WhatsApp

Data: 8 dicembre 2026. Anteprima approvata (scelta **B** e tutto il resto):
https://claude.ai/artifact/4ozXTMm755osEJd3LUjPxW

## Perché

Lo zio usa il pannello da un telefono **Android** ed è poco pratico: il menu ☰
nasconde le sezioni e va ricordato. Il 7 dicembre la vecchia barra in basso era
stata tolta perché pesante (pulsanti grossi con sfumature): la nuova è bianca e
sottile, con le icone fini della barra laterale e il nome sotto.

## Cosa cambia

- **Barra in basso** (sotto 768px): Home, Prenotazioni (con il numerino delle
  richieste da gestire), Menu, Impostazioni, secondo i permessi. In alto la
  spiga, il titolo e il cerchio con l'iniziale. Utenti e Vai al sito passano nel
  cerchio con l'iniziale, sopra Cambia password ed Esci. Se resta solo la Home
  la barra non c'è (`phoneNav` in `src/lib/admin-nav.ts`). Il cameriere, con le
  sole Prenotazioni, ha Home e Prenotazioni.
- **App sulla schermata Home**: l'area riservata ha un manifest suo
  (`public/pannello.webmanifest`, collegato da `src/app/riservato/layout.tsx`):
  nome «Pannello 200g», icona con il logo verde Duecento Grammi
  (`public/assets/pannello-192.png`, `-512.png`, anche "maskable"), si apre su
  `/riservato/dashboard` a tutto schermo. Chrome la considera installabile.
- **Chiama e WhatsApp** nei dettagli di una prenotazione
  (`src/lib/phone-links.ts`): WhatsApp apre solo la chat; numeri senza prefisso
  sono intesi italiani (+39).
- Sul telefono, nome, orario e persone delle prenotazioni un po' più grandi.

## Installare l'app sul telefono Android dello zio

1. Aprire Chrome e andare su `duecentogrammi…/riservato/accesso-200g`, entrare.
2. Menu ⋮ in alto a destra › «Aggiungi a schermata Home» (o «Installa app»).
3. Confermare «Installa»: compare l'icona verde «Pannello 200g».

## Notifiche delle nuove prenotazioni (aggiunta dell'8 dicembre)

Anteprima approvata: https://claude.ai/artifact/XXTa9Ws9vwo5y55GNeu9mj

- Nel cerchio con l'iniziale, per chi ha il permesso Prenotazioni:
  «Avvisami su questo telefono» (poi «Avvisi attivi su questo telefono ✓»,
  toccando si tolgono; «bloccati» se l'utente ha negato il permesso, con la
  spiegazione per sbloccarli in Chrome).
- Firebase Cloud Messaging, gratuito. Chiave pubblica Web Push in
  `src/lib/push-config.ts` (sovrascrivibile con `NEXT_PUBLIC_FIREBASE_VAPID_KEY`).
- Telefono: `src/lib/admin-push-client.ts` registra `public/pannello-sw.js`
  (scope `/riservato/`), ottiene il token e lo manda a `POST /api/admin/push`;
  a ogni apertura del pannello il token si rinnova in silenzio.
- Server: token in `admin_push_tokens` (solo server, le regole Firestore non lo
  espongono). `sendNewReservationPush` (in `POST /api/reservations`, dopo
  Telegram) avvisa solo utenti attivi che hanno ancora il permesso; i token non
  più validi si cancellano; gli errori finiscono nel log senza fermare nulla.
- Notifica: «Nuova prenotazione» · «Rossi · domani alle 20:30 · 4 persone», con
  il logo verde; al tocco apre Prenotazioni.
- Verifica in locale: voce del menu, service worker, notifica simulata (titolo,
  testo, logo, link), registrazione e permessi dell'API. L'invio vero a Google
  si prova solo sul sito pubblicato.
