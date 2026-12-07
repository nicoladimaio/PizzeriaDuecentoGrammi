# Pannello riservato: barra laterale, stile e tasto Esci — design

Data: 7 dicembre 2026. Anteprima approvata:
https://claude.ai/artifact/MfFCoFYNqTJTKduDjNHCP6 (scelte: **A** sul computer,
**2** sul telefono).

## Perché

La barra di navigazione in basso del pannello (`.admin-bottom-nav`, quattro o
cinque grossi pulsanti con sfumature) non piace: è pesante e occupa il fondo
dello schermo. L'utente vuole una barra laterale molto sobria, come quella di
Libra, e uno stile di pagina più calmo. Nella stessa occasione si sistema il
tasto **Esci**, che oggi c'è solo nella home e "non funziona sempre".

## Obiettivi

- Sul computer e sul tablet (≥ 768px): barra laterale sottile a sole icone
  (variante A), come Libra.
- Sul telefono (< 768px): barra in alto con titolo della sezione; il tasto a
  sinistra apre un menu che scorre da sinistra con icone e nomi (variante 2).
- Esci sempre raggiungibile da ogni sezione e affidabile.
- Stile della pagina ripulito ("Apple style"): poche cose, molta cura.

## Non obiettivi

- Cambiare cosa fanno le sezioni (prenotazioni, menu, impostazioni, utenti):
  stessi dati, stesse azioni.
- Rifare da capo l'aspetto interno di ogni sezione: si tocca il guscio
  (barra, intestazione, home) e gli elementi condivisi (schede, pulsanti,
  etichette di stato, finestre). Il resto eredita da lì.
- La bandiera della lingua sul sito pubblico: è un lavoro a parte, dopo.

## Anti-obiettivi

- Una barra che nasconde funzioni a chi ha pochi permessi in modo diverso da
  oggi: le voci restano quelle concesse dai permessi (`canOpenSection`).
- Perdere il controllo "modifiche non salvate" delle Impostazioni: cambiare
  sezione o uscire dalla barra nuova deve passare da `attemptLeaveSettings`
  come oggi.
- Un'uscita che a volte porta in un posto e a volte in un altro.

## Approcci considerati

Mostrati nell'anteprima, scelti dall'utente:

- **Computer.** A: sottile, sole icone (scelta). B: con i nomi, 220px (toglie
  spazio alle liste). C: icone con didascalia, 92px (via di mezzo, meno sobria).
- **Telefono.** 1: barra sottile fissa (toglie 50px a ogni lista). 2: barra
  in alto e menu che scorre (scelta). 3: schede in alto (le sezioni scorrono
  di lato, Esci nascosto nel cerchio).

## Come sarà

### Barra A (≥ 768px)

- Colonna fissa a sinistra, larga 60px, a tutta altezza, sul fondo della
  pagina, separata da un filo sottile. Il contenuto si sposta a destra.
- In alto il simbolo della spiga (da `logo1_hq.png`), verde salvia, senza
  riquadro (scelta B dell'anteprima del 7/12,
  https://claude.ai/artifact/EGL2jJxwEYWjZjm4QKfm3K; prima c'era il segno
  "200"); lo stesso simbolo apre l'intestazione del menu del telefono. Poi le
  voci concesse:
  Home, Prenotazioni, Menu, Impostazioni, Utenti, con le icone a linea di oggi
  (`AdminNavIcon`).
- Voce attiva: foglietto bianco con ombra leggerissima, icona verde salvia e
  filo verde di 3px a sinistra (`aria-current="page"`).
- Il nome della voce compare in un'etichetta scura accanto all'icona al
  passaggio del mouse o con il fuoco da tastiera (non dopo un clic).
- Su Prenotazioni il numero da gestire (`reservationsAttentionCount`) in un
  bollino rosso.
- In fondo, sopra il cerchio, **Vai al sito** (icona con freccia che esce,
  etichetta "Vai al sito"): porta alla home pubblica `/` nella stessa scheda,
  senza uscire dall'account (richiesta dell'utente dopo l'anteprima). Se ci
  sono modifiche non salvate nelle Impostazioni chiede conferma come gli
  altri cambi.
- In fondo il cerchio con l'iniziale del nome: apre un riquadro con nome,
  email, riassunto dei permessi ("Tutti i permessi" o l'elenco) e **Esci**.
  Si chiude con un clic fuori o con Esc.

### Barra 2 (< 768px)

- Barra in alto, fissa: tasto menu a sinistra, titolo della sezione al centro
  o a sinistra, cerchio con l'iniziale a destra (stesso riquadro con Esci).
- Il tasto menu apre da sinistra un pannello largo circa 240px con il segno e
  "Duecento Grammi · Area riservata", le voci con icona, nome e conteggio, e in
  fondo Vai al sito, nome, permessi ed Esci. Fondo scurito dietro; si chiude toccando fuori,
  scegliendo una voce o con Esc.
- La barra azioni del Menu sul telefono (`admin-menu-mobile-dock`: Categoria,
  Nuovo piatto, Riordina) **resta** in basso: sono azioni, non navigazione. Si
  abbassa al fondo dello schermo perché sotto non c'è più la barra.

### Stile della pagina

- Fondo unico chiaro (`--bg`), niente aloni radiali né sfumature nelle schede.
- Schede bianche, bordo 1px leggero, raggio 16px, ombra quasi nulla.
- Titolo della sezione in Manrope 800, ~26px, data o sottotitolo in grigio
  sotto; numeri grandi con cifre allineate.
- Un solo colore d'azione, il verde salvia del sito (`--accent`), su ciò che è
  attivo o si preme; il rosso solo per ciò che aspetta una risposta.
- Pulsanti: l'azione principale piena, le altre leggere (testo o contorno
  appena visibile). Etichette di stato come pastiglie a tinta tenue.
- La home tiene le tre schede di oggi (Prenotazioni, Menu, Servizio) con gli
  stessi dati; cambia solo l'aspetto. (I contenuti dell'anteprima erano
  d'esempio.)

### Tasto Esci

Oggi `onLogout` chiama `signOut` e poi porta alla home del sito, mentre il
controllo della sessione (`onIdTokenChanged` → `leave()`) nello stesso momento
porta alla pagina di accesso: vince l'una o l'altra. Prima si **riproduce** il
problema (sugli emulatori), poi si corregge:

- un solo percorso d'uscita: chi preme Esci segna che sta uscendo, il
  controllo della sessione non naviga, e si va **sempre alla pagina di
  accesso** (`/riservato/accesso-200g`), con `replace` (Indietro non riporta
  nel pannello);
- Esci passa da `attemptLeaveSettings({ logout: true })` se ci sono
  modifiche non salvate nelle Impostazioni;
- se `signOut` fallisce, si mostra un errore invece di non fare nulla.

## Vincoli

- Next.js 16 del progetto: leggere le guide in `node_modules/next/dist/docs/`
  prima di toccare layout o routing.
- Le sezioni restano dentro `AdminDashboard` (`?tab=`), niente nuove pagine.
- Prove solo sugli emulatori (il `.env` punta alla produzione); un solo push
  alla fine.
- Movimento morbido e sobrio (pannello che scorre, riquadro che compare),
  spento con `prefers-reduced-motion`.

## Lasciato a chi costruisce

- Struttura dei componenti (per esempio `admin-sidebar.tsx`,
  `admin-mobile-nav.tsx`, `admin-profile-menu.tsx`) e un elenco delle voci
  ricavato dai permessi in un modulo puro, provato con `node --test`.
- Quali regole CSS `admin-*` esistenti si sostituiscono e quali si tolgono
  (la barra in basso e i suoi spazi `padding-bottom` vanno via).
- Trappola del fuoco nel pannello del telefono e ritorno del fuoco al tasto
  che l'ha aperto.

## Verifica

- Test unitari sull'elenco delle voci per permesso; `npm test`, `tsc`,
  `lint`, `build`.
- Sugli emulatori, a 1280px e 390px: ogni utente di prova vede solo le sue
  voci; conteggio sulle prenotazioni; Impostazioni con modifiche non salvate →
  cambio sezione ed Esci chiedono conferma; Esci da ogni sezione porta sempre
  alla pagina di accesso, dieci volte di fila.
