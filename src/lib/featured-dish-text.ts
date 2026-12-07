// Testo sotto il nome dei piatti "firma" in home: gli ingredienti, oppure la
// descrizione quando il piatto ha solo quella (es. La Zucca Nobile). Niente
// import con alias "@/": il file gira anche sotto `node --test`.
export const featuredDishText = ({
  ingredients,
  description,
}: {
  ingredients: string;
  description: string;
}): string => ingredients.trim() || description.trim();
