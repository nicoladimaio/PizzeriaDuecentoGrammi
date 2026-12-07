# Utenti: permessi nella riga — design (breve)

Data: 7 dicembre 2026. Anteprima approvata (versione A):
https://claude.ai/artifact/JJKiFXxGfFLA9cAguJjBWW

## Perché

La sezione Utenti sembra antiquata: ogni riga ha quattro pulsanti di testo
(Modifica, Rimanda invito, Disattiva, Elimina) e per cambiare un permesso
bisogna aprire Modifica. Chi la userà (lo zio, titolare dal 2026-11) farà
soprattutto due cose: aggiungere persone e cambiare i loro permessi.

## Obiettivi

- Permessi accesi/spenti direttamente nella riga, con un tocco.
- Righe pulite: un solo tasto ⋯ per il resto.
- Aggiungere una persona in pochi tocchi.

Non obiettivi: cambiare permessi, API, regole Firebase o protezioni del
server. Anti-obiettivo: togliere per sbaglio un permesso senza poter tornare
indietro, o lasciare qualcuno senza permessi per errore.

## Approcci considerati

- **A · Pastiglie nella riga (scelta).** Ogni permesso è una pastiglia con
  icona e nome breve, verde se acceso. Leggibile senza legenda, sul telefono
  va sotto il nome.
- B · Griglia con interruttori: ordinata sul computer, stretta e poco chiara
  sul telefono.
- Scheda di dettaglio laterale (stile Impostazioni di iPhone): resta un
  passaggio in più, cioè quello che dà fastidio oggi. Scartata.

## Come sarà

- Riga: cerchio con l'iniziale, nome (+ "(tu)"), email, stato (ultimo
  accesso / pastiglia "Invito in attesa" + link **Rimanda invito** solo lì /
  pastiglia "Disattivato"), quattro pastiglie dei permessi, tasto ⋯.
- Nomi brevi sulle pastiglie: Prenotazioni, **Orari** (= "Impostazioni
  prenotazioni"), Menu, Utenti; icone delle sezioni della barra. Il nome
  lungo resta per email e didascalie.
- Tocco su una pastiglia: salva subito (PATCH esistente con `perms`); durante
  il salvataggio la riga è bloccata; poi avviso in basso "Anna: aggiunto
  Menu. Lo vedrà al prossimo accesso." con **Annulla** per 6 secondi (rimette
  i permessi di prima con un'altra PATCH). Se il server rifiuta (es. ultimo
  con il permesso Utenti), l'errore compare e la riga resta com'era.
- L'ultimo permesso acceso non si spegne: avviso "Serve almeno un permesso:
  per toglierle l'accesso usa ⋯ › Disattiva."
- La propria riga: pastiglie bloccate, nota col lucchetto "I tuoi permessi
  li cambia un altro utente con il permesso Utenti". Niente ⋯ (nome proprio:
  vedi sotto).
- Riga disattivata: attenuata, pastiglie bloccate; ⋯ offre Riattiva.
- Tasto ⋯: Cambia nome (piccola finestra col solo nome), Disattiva/Riattiva,
  Elimina… (conferma esistente). Chiude con clic fuori ed Esc.
- **Aggiungi persona** (al posto di "Nuovo utente"): nome, email, ruoli
  veloci **Sala** (Prenotazioni), **Cucina** (Menu), **Gestione** (tutto),
  poi le stesse pastiglie per ritoccare; il ruolo si evidenzia da solo se le
  pastiglie corrispondono. Pulsante "Invia invito".

## Lasciato a chi costruisce

Cambiare il proprio nome: oggi si fa da Modifica; resta possibile con un ⋯
anche sulla propria riga con la sola voce Cambia nome (scelta di Claude).
