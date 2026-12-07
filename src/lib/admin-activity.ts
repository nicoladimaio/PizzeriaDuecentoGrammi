// Ora dell'ultima attività nell'area riservata, per far uscire chi resta
// inattivo troppo a lungo. Si salva nel browser, così il limite vale anche se
// la scheda viene chiusa; se il browser non salva i dati del sito (impostazioni
// che bloccano i cookie, browser dentro alcune app) resta in memoria, che vale
// finché la pagina non viene ricaricata. Niente import con alias "@/": il file
// gira anche sotto `node --test`.

export const ADMIN_INACTIVITY_LIMIT_MS = 2 * 60 * 60 * 1000;

const STORAGE_KEY = "dg-admin-last-activity";
// mousemove e scroll scattano di continuo: basta aggiornare ogni tanto.
const WRITE_THROTTLE_MS = 30 * 1000;

type ActivityStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const createActivityStore = (
  getStorage: () => ActivityStorage,
  now: () => number = Date.now,
) => {
  let lastWrite = 0;
  let inMemory: number | null = null;

  const withStorage = (action: (storage: ActivityStorage) => void) => {
    try {
      action(getStorage());
    } catch {
      // Archiviazione non disponibile: vale il valore in memoria.
    }
  };

  const read = (): number | null => {
    let stored: number | null = null;
    withStorage((storage) => {
      const value = Number(storage.getItem(STORAGE_KEY));
      stored = Number.isFinite(value) && value > 0 ? value : null;
    });
    if (stored === null) return inMemory;
    return inMemory === null ? stored : Math.max(stored, inMemory);
  };

  return {
    mark(force = false) {
      const current = now();
      if (!force && current - lastWrite < WRITE_THROTTLE_MS) return;
      lastWrite = current;
      inMemory = current;
      withStorage((storage) => storage.setItem(STORAGE_KEY, String(current)));
    },
    /** Vero se non c'è attività registrata o se l'ultima è troppo vecchia. */
    isExpired() {
      const last = read();
      return last === null || now() - last > ADMIN_INACTIVITY_LIMIT_MS;
    },
    clear() {
      lastWrite = 0;
      inMemory = null;
      withStorage((storage) => storage.removeItem(STORAGE_KEY));
    },
  };
};
