# Pannello: sei ritocchi — piano

**Spec:** `docs/superpowers/specs/2026-12-07-pannello-sei-ritocchi-design.md`

## Vincoli
- `.env` locale = produzione: prove solo sull'anteprima con emulatori (porta 3001).
- Nessun push fino alla conferma finale dell'utente.
- Test: `npm test` (node --test, import relativi `./x.ts`).

## Task 1 — Riepilogo impostazioni (logica pura)
- Test `tests/settings-summary.test.ts`: `describeServiceSummary({workingDays:[0..6], openTime:"19:00", closeTime:"23:30", slotMinutes:30, capacityPerSlot:100})` → `{ title: "Aperti tutti i giorni, 19:00 – 23:30", detail: "Un turno ogni 30 minuti · 100 coperti per fascia" }`; `[2,3,4,5,6,0]` → title inizia con "Aperti Mar - Dom"; `[]` → "Chiusi tutti i giorni".
- `src/lib/settings-summary.ts` usa `describeWorkingDays` di `opening-hours.ts`.

## Task 2 — Impostazioni › Orari compatta + colonna stretta
- `settings-general-tab.tsx`: riepilogo in cima, una sola `admin-list-card` con Giorni / Orario (due select) / Un turno ogni / Coperti.
- CSS: `.admin-narrow { max-width: 720px; margin-inline: auto }` sull'`article.admin-reservations-layout` (vale per Prenotazioni e Impostazioni).

## Task 3 — Intestazione del Menu
- `AdminSegmented` Piatti | Ingredienti sotto il titolo (nuova prop `below` di `AdminPageHead` o blocco subito dopo).
- Azioni a destra: ⋯ (Piatti: Categorie, Riordina i piatti, Traduzioni; Ingredienti: Filtra allergeni, Traduzioni) + pulsante Nuovo piatto / Nuovo ingrediente sempre visibile (sul telefono compatto).
- Vista Traduzioni: pulsante «← Menu».
- `html { scrollbar-gutter: stable }` nel pannello.

## Task 4 — Finestra piatto unica
- Nuovo `src/components/admin-menu/dish-form-modal.tsx` (presentazionale) usato da `new-dish-modal.tsx` e `edit-dish-modal.tsx`, che diventano adattatori.
- Rimuovere dal pannello gli stati di schede/sezioni/scelta foto non più usati.
- CSS nuovo `.dish-form*` nello stile del pannello.

## Verifica
lint, tsc, `npm test`, prova con Chrome headless su 3001 (computer e telefono): creare un piatto con ingredienti e foto, modificarlo, schede ferme, Traduzioni dal ⋯, Impostazioni e Prenotazioni strette. Commit per task.
