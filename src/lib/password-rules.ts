// Regole della password dell'area riservata, uguali nella pagina per sceglierla
// e in "Cambia password". Niente import: il file gira anche sotto `node --test`.

export const MIN_PASSWORD_LENGTH = 8;

/** Il primo problema da mostrare, o null se la password va bene. */
export const passwordProblem = (password: string, confirm: string): string | null => {
  if (password.trim().length < MIN_PASSWORD_LENGTH) {
    return `Usa almeno ${MIN_PASSWORD_LENGTH} caratteri.`;
  }
  if (password !== confirm) return "Le due password non coincidono.";
  return null;
};
