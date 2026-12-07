# Area riservata rinnovata — design

Data: 7 dicembre 2026. Anteprima approvata ("Mi piace tutto"):
https://claude.ai/artifact/YD9cG1xjcPVmafWTBGDdfQ

## Perché

L'aspetto generale del pannello non convince: tre riquadri uguali con grandi
pulsanti verdi in home, schede-pulsante enormi (DA GESTIRE / CONFERMATE),
emoji al posto delle icone, MAIUSCOLO, date come "2026-12-09", prezzi come
"3.50 EUR", piatti in schede grandi con quattro tastini, impostazioni come
modulo con menu a tendina. Chi lo userà ogni giorno (lo zio, titolare) deve
capire al volo cosa c'è da fare e farlo con un tocco.

## Obiettivi

- Stesso linguaggio visivo in tutte le pagine, calmo, "stile Apple".
- Le azioni più frequenti a un tocco: accettare una richiesta, nascondere un
  piatto, segnare un cliente arrivato.
- Le informazioni utili in vista: data, coperti, conteggi.

Non obiettivi: nuove funzioni (tranne la ricerca piatti, piccola, inclusa
nell'anteprima approvata), cambi alle API, ai dati, alle regole Firebase o al
sito pubblico. Restyling delle finestre (dettaglio prenotazione, modifica
piatto, ecc.): solo quanto viene dalle regole comuni.

Anti-obiettivi: perdere funzioni che esistono oggi (Arrivato, Rifiuta con
messaggio, Proponi altro orario, Elimina, azioni del menu, Duplica
configurazione, aperture straordinarie); cambiare il sito pubblico; rompere
la conferma "Modifiche non salvate" delle Impostazioni.

## Approcci considerati

- **Rifare le quattro pagine sopra i componenti esistenti, con poche parti
  comuni nuove (scelto).** Logica, stato e chiamate restano dove sono
  (`admin-dashboard.tsx`, `admin-reservations-panel.tsx`,
  `admin-menu-panel.tsx`); cambiano il markup dei gruppi/viste e il CSS.
  Rischio basso, si procede pagina per pagina.
- Riscrivere i pannelli da zero con nuovi componenti e nuovo stato: più
  pulito ma molto più rischioso (1.600-1.700 righe a pannello con casi
  delicati: guardia delle impostazioni, proposte, calendari). Scartato.
- Solo CSS (stesso markup): non basta per accetta nella riga, liste
  compatte, interruttori, righe delle impostazioni. Scartato.

## Ordine (approvato)

1. Regole comuni. 2. Home. 3. Prenotazioni. 4. Menu. 5. Impostazioni.
Ogni pezzo: commit proprio, prova sugli emulatori a 1280 e 390 px.

## 1. Regole comuni

- **Intestazione di pagina** `AdminPageHead`: titolo (28px, Manrope 800) e
  sotto una riga utile in `var(--muted)`; a destra le azioni della pagina.
  Sul telefono il titolo non si ripete (c'è già nella barra in alto): resta
  solo la riga sotto e le azioni. Sostituisce `.admin-topbar` e i titoli
  doppi dentro le schede (Utenti, "Impostazioni Prenotazioni").
- **Interruttore a segmenti** `AdminSegmented` (stile iPhone): fondo grigio
  `#e7eded`, scelta bianca con ombra leggera, numero rosso opzionale. Al
  posto delle schede-pulsante (Da gestire / Confermate, Piatti / Ingredienti
  / Traduzioni, schede delle Impostazioni). `role="tablist"` / `tab`, frecce
  sinistra/destra per spostarsi.
- **Colore**: verde pieno solo per l'azione principale di una zona; il resto
  pulsanti chiari. Pastiglie di stato tenui: Nuova (rosso tenue), In attesa
  (blu tenue), Arrivato (verde tenue).
- **Testi**: niente MAIUSCOLO; icone a linea al posto delle emoji; date
  `formatDayLabel` ("Oggi", "Domani", "Ieri", "Mer 9 dic"; con l'anno se non
  è quello in corso); prezzi `formatPrice` ("3,50 €").
- **Larghezza**: contenuto al massimo 1040px, centrato.
- **Liste**: scheda bianca con righe separate da un filo (`.admin-list`),
  righe alte almeno 52px, toccabili.
- **Avviso in basso** (`.admin-toast`, già usato in Utenti) per conferme ed
  errori delle azioni a un tocco.

## 2. Home

Visibile secondo i permessi (cucina vede solo la parte Menu).

- Intestazione: "Ciao {nome}" e sotto "lunedì 7 dicembre · aperti stasera
  dalle 19:00 alle 23:30" (o "oggi chiuso" se non è giorno lavorativo /
  è una chiusura).
- Quattro numeri (tile): **Da gestire** (pending + proposed da oggi in poi;
  tile rossa tenue se > 0), **Coperti stasera** (confermati di oggi; sotto
  "su {capienza} per fascia"), **Primo tavolo** (ora e nome del primo
  confermato di oggi; "—" se nessuno), **Piatti online** (sotto "{n}
  nascosti"). Senza permesso Prenotazioni: solo Piatti online.
- **Da gestire**: le prime 5 richieste ordinate per data/ora, riga come in
  Prenotazioni (giorno, ora, nome, persone, nota, stato), con **Accetta**
  (solo per le "Nuova", cioè pending) e ⋯ che apre Prenotazioni sulla
  richiesta. "Vedi tutte" apre Prenotazioni.
- **Stasera**: confermate di oggi raggruppate per ora: ora, nomi, coperti.
  "Apri" porta a Prenotazioni › Confermate.
- **Scorciatoie** (secondo i permessi): Nuova prenotazione (apre
  Prenotazioni con la finestra Nuova prenotazione aperta), Chiudi un giorno
  (Impostazioni › Date speciali), Nascondi un piatto (Menu), Vai al sito.
- Accetta in home: stessa chiamata di oggi (`POST
  /api/reservations/{code}/decision` con `action: "confirmed"`), spostata in
  una funzione condivisa; riga bloccata durante l'invio; avviso "{nome}:
  confermata, email inviata." o l'errore (anche "email non partita").

## 3. Prenotazioni

- Intestazione: "Prenotazioni"; sotto, in Da gestire "Accetta con un tocco;
  Rifiuta e Proponi un altro orario stanno in ⋯", in Confermate il giorno
  scelto con coperti e tavoli. A destra l'interruttore Da gestire (con
  numero) / Confermate e, sul computer, **Nuova**. Il + rotondo resta solo
  sul telefono.
- **Da gestire**: righe con giorno ("Oggi") e ora, nome, persone e nota,
  pastiglia di stato, **Accetta** (solo pending) e ⋯ con: Rifiuta…,
  Proponi un altro orario…, Dettagli, Elimina. Tocco sulla riga = Dettagli.
  Rifiuta/Proponi aprono la stessa finestra di oggi. La riga evidenziata da
  link (`highlightedCode`) resta evidenziata.
- **Confermate**: riga del giorno con ‹ › e interruttore Ieri / Oggi /
  Domani (+ eventuale giorno scelto dal calendario) / Calendario; poi una
  scheda con i gruppi per ora ("20:00 · 6 coperti"), righe con nome, persone
  e nota, tasto **Chiama** (`tel:`) se c'è il telefono, tasto **Arrivato**
  (cerchio con spunta, verde quando arrivato), tocco sulla riga = Dettagli.
  L'ora in corso resta evidenziata. Stato vuoto come oggi, senza emoji.
- Il caricamento a tutto schermo resta solo per le azioni dalla finestra di
  dettaglio; Accetta nella riga usa lo stato "occupato" della riga.

## 4. Menu

- Intestazione: "Menu"; sotto "{n} piatti online in {m} categorie"; a
  destra interruttore Piatti / Ingredienti / Traduzioni, il tasto ⋯ delle
  azioni di oggi (categorie, riordina, ecc.) e, sul computer, **Nuovo
  piatto**.
- **Cerca**: campo in alto; con testo cerca nome, descrizione e ingredienti
  in tutte le categorie (le categorie si nascondono finché si cerca).
- Categorie come etichette leggere che scorrono; la scelta è scura. Restano
  trascinabili per l'ordine e mostrano "(nascosta)".
- **Piatti** in elenco: foto 52px (o segnaposto con il logo), nome con ★
  se in evidenza, sotto descrizione/ingredienti su una riga (con "Nascosto ·"
  davanti se nascosto), prezzo "3,50 €", **interruttore** online/nascosto,
  ⋯ con Modifica, Metti/Togli in evidenza, Elimina. Tocco sulla riga =
  Modifica. Allergeni, piccante e qualità foto restano nella finestra di
  modifica, non nella riga.
- Ingredienti e Traduzioni: solo regole comuni (intestazione, liste).

## 5. Impostazioni

- Intestazione: "Impostazioni"; sotto "Come funzionano le prenotazioni dal
  sito."; a destra interruttore **Orari / Fasce orarie / Date speciali**
  ("Date speciali" e non "Chiusure" come nell'anteprima: contiene anche le
  aperture straordinarie).
- **Orari**: gruppi a righe come nelle Impostazioni dell'iPhone. Servizio:
  Apertura, Chiusura, "Un turno ogni" (menu a tendina nativi dentro la riga,
  valore a destra). Capienza: "Coperti per fascia oraria" con − / + (passo
  5, tra 1 e 500) e numero scrivibile. Giorni di apertura: sette cerchi
  L M M G V S D (nome intero per gli screen reader).
- **Fasce orarie**: interruttore dei giorni della settimana, poi elenco
  delle fasce con interruttore aperta/chiusa e "già prenotato" se ci sono
  prenotazioni; ⋯ con Duplica configurazione e Ripristina configurazione
  standard (oggi "Rigenera slot" e "Ripristina" fanno la stessa cosa: una
  sola voce).
- **Date speciali**: due gruppi, "Chiusure" e "Aperture straordinarie",
  righe con la data scritta per esteso ("gio 24 dicembre 2026") e tasto
  per togliere; "Aggiungi" apre il calendario di oggi.
- **Salva**: barra scura in basso, fissa, che compare solo con modifiche non
  salvate ("Modifiche non salvate · Annulla · Salva"). La conferma uscendo
  dalla pagina resta.

## Vincoli

- Next.js 16 (leggere la guida in `node_modules/next/dist/docs/` se si usa
  qualcosa di nuovo), Firebase client già in uso, nessuna dipendenza nuova.
- Solo emulatori per le prove; le azioni che mandano email/Telegram
  (Accetta) si provano con un server di prova con chiavi finte.
- Un solo push alla fine di tutto il lavoro.

## Lasciato a chi costruisce

- Nomi interni di componenti e classi CSS, purché le regole vecchie non più
  usate vengano tolte e il sito pubblico resti identico.
- Come spostare la chiamata di decisione in una funzione condivisa.
