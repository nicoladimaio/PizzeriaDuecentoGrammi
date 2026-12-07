// Ricerca dei piatti nel pannello: senza accenti né maiuscole, tutte le parole
// devono comparire in nome, descrizione o ingredienti.

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export const searchDishes = <
  T extends { nome: string; descrizione?: string; ingredienti?: string },
>(
  items: T[],
  query: string,
): T[] => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items;
  return items.filter((item) => {
    const haystack = normalize(
      [item.nome, item.descrizione ?? "", item.ingredienti ?? ""].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
};
