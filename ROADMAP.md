# Lavori da fare - Duecento Grammi

Lista delle attività aperte sul sito. Si aggiorna man mano che si chiudono i punti.

## Regole di lavoro

- Il file `.env` locale punta a Firebase e Resend di **produzione**: niente prenotazioni di prova, salvataggi dal pannello o altre scritture da localhost senza chiedere.
- Ogni push su GitHub fa partire un deploy su Netlify (piano gratuito, crediti limitati): commit locali quanti servono, **un solo push alla fine** di tutto il lavoro, dopo averlo concordato.
- Prima di pubblicare un deploy nuovo, controllare il permalink (`https://<id-deploy>--duecentogrammi.netlify.app/api/reservations/availability?guests=2`) e solo dopo pubblicarlo.
- Aggiornare le librerie una alla volta. `firebase-admin` resta alla 13: la 14 manda in crash le funzioni di Netlify.

## Da fare subito

1. **Prove sul sito vero** (le fa l'utente). Già fatte: prenotazione in inglese con email di riepilogo, conferma/altro orario/rifiuto dal pannello con relative email, modifica di un piatto e menu pubblico, anteprima su WhatsApp. Restano:
   - link "Cancel booking" nell'email;
   - salvataggio delle impostazioni prenotazioni e controllo degli orari nel footer;
   - dopo il prossimo deploy: bottoni delle categorie nel menu su Android e iPhone (corretto lo scroll che si bloccava o tornava alla prima categoria).
2. **Regole Firestore**: la modifica è già in `firestore.rules` (non committata). `menu_items`, `menu_categories` e `menu_ingredients` leggibili solo dall'admin; il sito pubblico legge il menu dal server con firebase-admin, che ignora le regole. Pubblicare con `firebase deploy --only firestore:rules` (non passa da Netlify) dopo le prove, poi controllare menu pubblico e pannello.

## Tema natalizio (14 dicembre 2026, pronto in locale, push da concordare)

Si accende da solo dall'8 dicembre al 6 gennaio (ora italiana), ogni anno, solo sulle pagine pubbliche ([src/lib/festive-season.ts](src/lib/festive-season.ts), stili in fondo a `globals.css` sotto «Tema natalizio»). Cosa cambia nel periodo:
- **Home**: neve leggera sul video (ferma con «riduci movimento»), «Buone feste da Duecento Grammi» al posto del motto.
- **Rosso bacca** su pulsanti principali e scelte attive (categoria del menu, persone, mese, giorno, orario).
- **Menu**: cappello di Babbo Natale sulla «M» di MENU e fiocchi chiarissimi nella barra in alto.
- **Prenotazioni**: cappello sulla «P» del titolo, «Per le feste i tavoli vanno via presto: prenota per tempo», puntino rosso sotto 24, 25, 26, 31 dicembre, 1 e 6 gennaio.
- **Richiesta inviata**: ghirlanda di lucine e «Buone feste!».
- **Email ai clienti**: «A presto, e buone feste!» sotto i contatti (le email al locale non cambiano).
- **Orari delle feste**: dal 1° dicembre la home del pannello mostra a chi ha il permesso Impostazioni il promemoria «Le feste si avvicinano: controlla gli orari» (Apri le eccezioni / Sono giuste, mostrale / Non quest'anno; scelta salvata per stagione in `reservation_settings/default.festiveHours`). Solo dopo «Sono giuste» la home del sito mostra «Orari delle feste»: una fila di tessere a calendario (mese, giorno, giorno della settimana, Aperti/Chiusi) dal 20 dicembre al 6 gennaio, centrata sul computer, che sul telefono scorre di lato.
- **Tutto l'anno, in fondo alla home**: le eccezioni sotto «Orari» non sono più etichette con frasi lunghe ma l'elenco «Prossime date speciali» (prossimi 30 giorni, al massimo 5 righe), in ordine di data, giorni vicini uniti («24–25 dic», «31 dic – 1 gen») e «Aperti»/«Chiusi» a destra (`listUpcomingExceptions` in [src/lib/opening-hours.ts](src/lib/opening-hours.ts)).

Per le prove in locale: `?festa=1` / `?festa=0` forza il tema acceso o spento (solo con `next dev`). Provato sugli emulatori su computer e telefono (foto), con il tema acceso e spento, in italiano e tedesco. L'email l'ho controllata solo leggendo il codice. Dopo il push: aprire la home del pannello sul telefono dello zio, controllare le date speciali e premere «Sono giuste, mostrale».

## Secondo rilascio di dicembre 2026 (pronto in locale, push da concordare)

Cosa cambia:
- **Lingue**: bandierina in alto a destra su tutte le pagine del sito (menu a tendina con le 5 lingue); la home ora è tradotta (`/en`, `/fr`, `/es`, `/de`), orari compresi. Tolte le sigle dal modulo di prenotazione.
- **Home del sito**: tra le firme, un piatto senza ingredienti mostra la descrizione (es. La Zucca Nobile).
- **Password**: l'invito e il recupero portano a una pagina del sito (`/riservato/password`) e non più a quella di Firebase; finito, si torna all'accesso con l'email già scritta. **Password dimenticata?** nella pagina di accesso (l'email parte solo per gli account dello staff). **Cambia password** nel cerchio con l'iniziale.
- **Accesso su Safari**: chi entrava veniva rimandato all'accesso quando il browser non salva i dati del sito; corretto.
- **Pannello**: niente pizza durante il caricamento (solo un cerchio discreto) e niente lampo della pagina di accesso se si è già dentro; il menu si apre sulla prima categoria e non più su Amari; il menu ⋯ accanto a Traduzioni non finisce sotto la ricerca; fasce orarie e tutte le sezioni controllate sul telefono.
- **Home del pannello** più semplice: solo «Da gestire» e «Stasera · N coperti» (chi non gestisce prenotazioni vede i tasti delle sue sezioni).
- **Prenotazioni** in una sola pagina: in alto «Da gestire» (solo se c'è qualcosa), sotto le confermate del giorno.
- **Sei ritocchi** (vedi `docs/superpowers/specs/2026-12-07-pannello-sei-ritocchi-design.md`): finestra del piatto in una sola pagina (foto, nome, prezzo, categoria; ingredienti con allergeni; descrizione; «Altro» chiuso); Prenotazioni e Impostazioni in una colonna stretta sul computer; Impostazioni › Orari con riepilogo in cima e una sola scheda; nel Menu Piatti | Ingredienti fermi sotto il titolo, un solo pulsante Nuovo piatto / Nuovo ingrediente e Traduzioni nel ⋯.
- **Impostazioni che si salvano da sole** (vedi `docs/superpowers/specs/2026-12-08-fasce-date-speciali-design.md`): niente più tasto Salva; ogni modifica si salva subito e compare in basso un avviso che dice cosa è cambiato, con **Annulla**. **Fasce orarie** in una griglia orari × giorni della settimana (un tocco apre o chiude; tocco sull'orario per cambiarlo in tutti i giorni, con conferma). **Date speciali** con il calendario nella pagina: tocco su un giorno per chiuderlo, riaprirlo o aprirlo in via straordinaria (avviso se ci sono prenotazioni); **Chiudi più giorni** per le ferie (primo giorno, ultimo giorno, conferma); sotto, le prossime date speciali con × per toglierle.
- **Colori dei giorni e Prenotazioni più chiare**: nel calendario ogni giorno speciale ha colore pieno e una parola sotto il numero (grigio «riposo», rosso «chiuso», verde «aperto»), giorni passati appena accennati; gli stessi colori nelle Fasce orarie (fascia chiusa rosa, riposo grigio). Pulsante «Chiudi più giorni (ferie)» sotto il calendario; da un giorno con prenotazioni, «Vedi le prenotazioni di quel giorno». In Prenotazioni: «Accetta» scritto anche sul telefono, «Aspetta la risposta del cliente» per gli orari proposti, data e «N tavoli · N coperti» sopra l'elenco del giorno, numerini dei giorni in grigio, «+ Nuova» con la scritta, «Siamo chiusi» nei giorni di riposo o chiusura. Corretto: in Impostazioni le prenotazioni non venivano lette, quindi pallini e avvisi non comparivano.
- **Telefono** (vedi `docs/superpowers/specs/2026-12-08-telefono-barra-app-design.md`): barra delle sezioni in basso, bianca e sottile, al posto del menu ☰ (Utenti e Vai al sito nel cerchio con l'iniziale); il pannello si installa come app «Pannello 200g» con il logo verde (Chrome su Android: ⋮ › Aggiungi a schermata Home); Chiama e WhatsApp nei dettagli della prenotazione; testo delle prenotazioni un po' più grande. **Dettaglio della prenotazione** rifatto: nome e stato in alto, data per esteso («Mercoledì 9 dicembre alle 19:30»), persone, telefono con Chiama e WhatsApp, note, l'orario proposto in evidenza; Accetta / Proponi un altro orario / Rifiuta, Elimina con conferma. **Nuova prenotazione** (giorno con un tocco, orari pieni barrati, persone con − e +), **Proponi un altro orario** (giorno e ora prima, il tasto dice cosa propone) e **Rifiuta** (tasto rosso) più semplici. **Notifiche sul telefono** per le nuove richieste: «Avvisami su questo telefono» nel cerchio con l'iniziale.

Dopo il push: controllare il permalink, pubblicare, poi provare (1) un invito vero: il link dell'email deve aprire la pagina del sito; (2) Password dimenticata? con la propria email; (3) l'accesso da Safari sull'iPhone con l'utente invitato; (4) in Impostazioni chiudere e riaprire un giorno di prova e una fascia, controllando che sul sito cambi la disponibilità. (5) sul telefono Android dello zio installare l'app «Pannello 200g» da Chrome. (6) dall'app, cerchio con l'iniziale › «Avvisami su questo telefono» › Consenti; poi una prenotazione di prova dal sito: deve arrivare la notifica (se non arriva, controllare nei log di Netlify la riga «Notifiche: …»).

## Rilascio utenti, francese e sicurezza (dicembre 2026) — fatto

Codice pronto (vedi `docs/superpowers/specs/2026-12-07-utenti-francese-sicurezza-design.md`). Ordine del rilascio, senza interruzioni per lo zio:

1. `npm run admin:bootstrap -- <email dello zio> --dry`, poi senza `--dry`: gli dà tutti i permessi (il codice attuale li ignora, si può fare prima del deploy).
2. Traduzioni francesi del menu: `menu:i18n:export`, traduzione, `menu:i18n:import -- fr <file>`.
3. Push unico, controllo del permalink, pubblicazione.
4. Subito dopo: `firebase deploy --only firestore:rules,storage` (regole a permessi, senza email).
5. Togliere `NEXT_PUBLIC_ADMIN_EMAILS` dalle variabili di Netlify (non serve più).
6. Prove dell'utente: login dello zio; sezione Utenti: aggiungere una persona col ruolo Sala (solo Prenotazioni) con un'email personale, ricevere l'invito, scegliere la password, entrare e vedere solo Prenotazioni; sito in francese con una prenotazione di prova.

Nello stesso rilascio, il pannello rinnovato (vedi `docs/superpowers/specs/2026-12-07-pannello-barra-laterale-design.md`):
- barra laterale sottile a sole icone sul computer e sul tablet (da 768px), barra in alto con menu che scorre sul telefono, al posto della barra in basso;
- in fondo alla barra **Vai al sito** (home pubblica, si resta collegati) e il cerchio con l'iniziale che apre nome, permessi ed **Esci**;
- Esci porta sempre alla pagina di accesso (prima a volte alla home del sito, a volte all'accesso); tolto il tasto "Logout" dentro le Impostazioni;
- stile più calmo: schede bianche senza sfumature, un solo colore d'azione, titoli in Manrope;
- nessuno può cambiare i propri permessi: li cambia solo un altro utente con il permesso Utenti.
- in alto nella barra e nel menu del telefono la spiga della pizzeria al posto del "200";
- sezione Utenti più semplice (vedi `docs/superpowers/specs/2026-12-07-utenti-permessi-in-riga-design.md`): i permessi si accendono e spengono con un tocco sulle pastiglie della riga, salvataggio subito con Annulla; Rimanda invito solo per chi non è ancora entrato; Cambia nome, Disattiva ed Elimina nel tasto ⋯; **Aggiungi persona** con i ruoli veloci Sala, Cucina, Gestione.
- tutte le pagine dell'area riservata rinnovate (vedi `docs/superpowers/specs/2026-12-07-area-riservata-rinnovata-design.md`): intestazione con titolo e interruttore a segmenti, elenchi a righe con le azioni rare nel tasto ⋯, niente maiuscolo né emoji;
  - **Home**: quattro numeri del giorno (da gestire, coperti stasera, primo tavolo, piatti online), le richieste da gestire con **Accetta** in un tocco, i tavoli di stasera per orario e le scorciatoie (Nuova prenotazione, Chiudi un giorno, Nascondi un piatto, Vai al sito) secondo i permessi;
  - **Prenotazioni**: Da gestire con Accetta nella riga e Rifiuta / Proponi un altro orario / Elimina nel ⋯; Confermate con frecce, Ieri / Oggi / Domani / Calendario, gruppi per orario con Chiama e Arrivato; la finestra aperta da un link email ora si può chiudere;
  - **Menu**: ricerca in tutte le categorie, piatti in elenco con interruttore online/nascosto, In evidenza ed Elimina (con conferma) nel ⋯, Nuovo piatto anche dal telefono; Ingredienti in elenco con allergeni e "in N piatti", Elimina con conferma nel ⋯;
  - **Impostazioni**: Orari / Fasce orarie / Date speciali a righe, capienza con − e +, giorni a cerchi, barra Salva scura in basso solo quando ci sono modifiche.

Controlli nelle console (non nel codice):
- Netlify: `TURNSTILE_SECRET_KEY` e `NEXT_PUBLIC_TURNSTILE_SITE_KEY` impostate (se mancano il server non verifica il captcha).
- Firebase Authentication → Impostazioni → Azioni utente: disattivare la creazione di account dall'esterno (gli account li crea solo la sezione Utenti).
- Restano due avvisi di sicurezza su librerie interne di `firebase-admin` (`@grpc/grpc-js`, `uuid`): si risolvono solo con firebase-admin 14, che oggi manda in crash Netlify. Riprovare quando Netlify lo supporta.

Prove in locale senza toccare la produzione: `npm test`, `npm run test:rules`, `npm run test:users-api` (emulatori Firebase; su Windows a volte il processo java dell'emulatore resta aperto sulla porta 8181 e va chiuso a mano).

## Manutenzione

3. ~~Dividere i pannelli admin e correggere i 13 errori di lint~~: fatto. Dopo il deploy l'utente prova bene il pannello (menu e prenotazioni).
4. **Unificare le collezioni `reservations` e `reservation_status`**:
   - Fase A, fatta (esce col deploy del 21): le API leggono solo `reservations` (ricerca per codice, `src/lib/reservation-store.ts`); `reservation_status` resta come copia di compatibilità, riscritta dalla prenotazione nella stessa transazione, così si può tornare alla versione precedente. Confronto prima del lavoro (`scripts/check-reservation-collections.mjs`): 35/35, nessuna differenza. Provata su emulatore Firestore in tutti i passaggi. Dopo il deploy: prenotazione di prova completa sul sito vero (proposta, accetta, annulla).
   - Fase B, a un deploy successivo, quando la A ha funzionato per qualche settimana: togliere la copia (`writeLegacyStatusCopy`/`deleteLegacyStatusCopy`), eliminare la collezione `reservation_status` con uno script (prima a secco) e la sua regola in `firestore.rules`.
5. ~~Foto inutilizzate~~: eliminate birre, bibite, birra_spina, crocchè e logo1.png. Frittatina e montanare restano (usate da piatti del menu).

## Migliorie future

Poco lavoro, molto utili (consigliate per prime: 6, 7, 10):

6. ~~Email di richiesta recensione su Google il giorno dopo la cena~~: fatta (funzione pianificata alle 12, prenotazioni confermate di ieri). Si attiva con il prossimo deploy.
7. Notifica Telegram al titolare per ogni nuova prenotazione: codice pronto. Manca: creare il bot con @BotFather, gruppo privato con bot e titolare, `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` su Netlify e nel `.env`.
8. Interruttore "esaurito oggi" sui piatti nel pannello, per nasconderli al volo senza cancellarli.
9. Avviso in cima al sito per chiusure, ferie o eventi, gestito dal pannello.
10. Copia di sicurezza automatica del database (es. settimanale).

Lavoro medio:

11. Clienti che non si presentano: pulsante "non si è presentato" nel pannello e storico per cliente.
12. Statistiche nel pannello: coperti per giorno, fasce più piene, prenotazioni online e manuali.
13. Filtri nel menu per allergeni e piatti vegetariani.
14. Statistiche delle visite al sito senza banner dei cookie (es. Plausible).

Lavoro più grande:

15. Lista d'attesa quando una fascia è piena, con avviso se si libera un posto.
16. Ordini da asporto online con ritiro a orario scelto.

Per evitare incidenti:

17. Controllo automatico dopo ogni deploy che avvisa se le prenotazioni non rispondono.

## In sospeso per scelta

- Telefono obbligatorio nel modulo di prenotazione: per ora no.
- Barra fissa "Chiama/Prenota": scartata.
