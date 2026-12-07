# Fasce orarie, Date speciali e salvataggio automatico

Data: 8 dicembre 2026. Anteprima approvata: https://claude.ai/artifact/2MUFfKnRW4m4XA6WFNcFgB

## Perché

Lo zio usa il pannello dal telefono e ha poca dimestichezza con la tecnologia. In Date speciali il calendario restava aperto dopo aver scelto un giorno e bisognava poi premere Salva: troppi passaggi e il rischio di dimenticare di salvare. Le fasce orarie, un giorno alla volta, non facevano vedere la settimana intera.

## Obiettivi

- Ogni modifica si salva da sola, subito; nessun tasto Salva da ricordare.
- Ogni modifica si può annullare: avviso in basso che dice a parole cosa è cambiato, con **Annulla** (5 secondi).
- Fasce orarie: tutta la settimana in un colpo d'occhio.
- Date speciali: il calendario sta nella pagina; un tocco su un giorno, una scelta, fatto.
- Per le ferie, una procedura guidata (primo giorno, ultimo giorno, conferma).

Non obiettivi: cambiare le regole di disponibilità o il formato dei dati salvati (stessi campi di prima).

## Approcci considerati

1. **Ritocchi all'esistente** (calendario che si chiude da solo, Salva più evidente): poco lavoro, ma restano due passaggi e il rischio di non salvare.
2. **Calendario nella pagina + griglia + salvataggio automatico** (scelto): più lavoro, ma ogni azione è un tocco e si vede subito il risultato.
3. **Procedura a domande** ("Vuoi chiudere un giorno?"): semplicissima per un'azione, lenta per guardare la settimana.

## Come funziona

- **Salvataggio**: le modifiche vengono inviate 600 ms dopo l'ultimo tocco (anche uscendo dalla sezione); se il salvataggio fallisce compare l'errore e non si riprova all'infinito. Annulla rimette lo stato precedente e lo salva.
- **Fasce orarie**: tabella orari (righe) × lunedì–domenica (colonne). Quadrato pieno = prenotabile, chiaro = chiusa, a righe = giorno di riposo (non si tocca; si cambia in Orari), pallino rosso = ci sono prenotazioni. Tocco sull'orario: foglio con «Chiudi le X tutti i giorni» / «Apri le X tutti i giorni».
- **Date speciali**: calendario del mese, giorni passati spenti. Tocco su un giorno: foglio con lo stato e l'azione giusta (Chiudi questo giorno, Riapri, Torna giorno di riposo, Apri in via straordinaria) e l'avviso se ci sono prenotazioni. «Chiudi più giorni»: striscia guida in cima al calendario, poi conferma «Chiudere dal X al Y? N giorni». Sotto, «Prossime date speciali» con i periodi raggruppati e × per toglierli.
- **Foglio** (`AdminSheet`): dal basso sul telefono, al centro sul computer; si chiude con Annulla, Esc o toccando fuori.

## Codice

- `src/lib/special-dates.ts` (+ `tests/special-dates.test.ts`): griglia del mese, stato del giorno, intervalli, azioni sui giorni, elenco dei prossimi periodi, fascia in tutti i giorni.
- `src/components/admin-sheet.tsx`, `settings-availability-tab.tsx`, `settings-exceptions-tab.tsx` riscritti; `admin-reservations-panel.tsx` con `changeSettings` / `autoSaveSettings` / `undoLastSettingsChange`.
- Tolti `copy-settings-modal.tsx` e `settings-calendar-picker-modal.tsx`, la barra Salva e l'avviso di uscita con modifiche non salvate.
