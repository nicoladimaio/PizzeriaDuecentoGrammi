# Pannello: sei ritocchi (piatto, prenotazioni, menu, impostazioni)

Approvato dall'utente il 7/12/2026 sull'anteprima https://claude.ai/artifact/Lr8SmHZsqqej5sHtXcPxaD ("Va bene tutto, per il 2 la A").

## Perché
Il pannello lo usano lo zio (telefono) e il cameriere; il titolare a volte dal computer. Sul computer alcune pagine sono larghe 1040px con poco contenuto e danno senso di dispersione; la finestra del piatto è l'ultimo pezzo nello stile vecchio; l'intestazione del Menu si sposta cambiando scheda.

## Decisioni
1. **Finestra piatto (nuovo e modifica)**: una sola pagina, niente schede. Ordine: foto (riquadro piccolo, tocca per sceglierla, trascina sul computer) accanto a Nome, Prezzo e Categoria; Ingredienti con ricerca e pastiglie, allergeni rilevati subito sotto; Descrizione facoltativa; in fondo un blocco chiuso «Altro» con piccantezza, «Le nostre firme» (solo modifica, come oggi) e allergeni extra. Annulla e Salva in basso a destra, nello stile del pannello. Con la foto: Zoomata / Intera e l'eventuale avviso di qualità; niente testi tecnici. Un solo selettore file (sul telefono il sistema offre già fotocamera o galleria).
2. **Prenotazioni sul computer**: colonna stretta e centrata (circa 720px). Il telefono non cambia.
3. **Nuovo piatto** solo come pulsante, non più nel ⋯. Sul telefono il pulsante resta visibile (compatto, "+").
4. **Schede del Menu ferme**: Piatti | Ingredienti sotto il titolo, sempre nello stesso punto; a destra ⋯ e un pulsante che cambia (Nuovo piatto / Nuovo ingrediente). Pagina con barra di scorrimento sempre riservata (`scrollbar-gutter: stable`) così nulla scivola.
5. **Traduzioni nel ⋯** (sia in Piatti sia in Ingredienti); la vista Traduzioni ha in alto «← Menu» per tornare.
6. **Impostazioni**: stessa colonna stretta; in Orari una frase di riepilogo in cima («Aperti tutti i giorni, 19:00 – 23:30» · «Un turno ogni 30 minuti · 100 coperti per fascia») e una sola scheda con Giorni, Orario (apertura – chiusura sulla stessa riga), Turno, Coperti. Fasce orarie e Date speciali invariate, nella colonna stretta.

## Fuori
Niente cambi a salvataggi, dati o API. Nessuna modifica al sito pubblico.

## Approcci considerati
- Prenotazioni: A colonna stretta (scelta) / B due colonne (scartata: sul portatile i nomi si tagliano).
- Finestra piatto: rifarla (scelta) / lasciarla (scartata: stile vecchio, tre schede da attraversare).
