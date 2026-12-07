import { AdminRowMenu } from "@/components/admin-row-menu";
import { AllergenIcon } from "@/components/admin-menu/icons";
import type { AllergenDef, MenuIngredient } from "@/components/admin-menu/types";

type MenuIngredientsViewProps = {
  allergenMap: Record<string, AllergenDef>;
  filteredIngredients: MenuIngredient[];
  openIngredientEdit: (ingredient: MenuIngredient) => void;
  removeIngredient: (ingredientId: string) => Promise<void>;
  savingId: string | null;
  /** In quanti piatti è usato ogni ingrediente (per id). */
  usageCounts: Record<string, number>;
};

const usageLabel = (count: number) =>
  count === 0 ? "non usato" : count === 1 ? "in 1 piatto" : `in ${count} piatti`;

/** Ingredienti in elenco: tocco = Modifica, Elimina nel tasto ⋯. */
export function MenuIngredientsView({
  allergenMap,
  filteredIngredients,
  openIngredientEdit,
  removeIngredient,
  savingId,
  usageCounts,
}: MenuIngredientsViewProps) {
  if (filteredIngredients.length === 0) {
    return (
      <div className="admin-list-card">
        <p className="admin-list-empty">Nessun ingrediente trovato.</p>
      </div>
    );
  }

  return (
    <div className="admin-list-card">
      <ul className="admin-list">
        {filteredIngredients.map((ingredient) => {
          const busy = savingId === ingredient.id;
          const used = usageCounts[ingredient.id] ?? 0;
          return (
            <li
              key={ingredient.id}
              className={busy ? "admin-list-clickable admin-ingredient-row is-busy" : "admin-list-clickable admin-ingredient-row"}
              role="button"
              tabIndex={0}
              aria-label={`Modifica ${ingredient.name}`}
              onClick={() => openIngredientEdit(ingredient)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openIngredientEdit(ingredient);
                }
              }}
            >
              <div className="admin-list-grow">
                <span className="admin-list-title">{ingredient.name}</span>
                <span className="admin-list-sub">{usageLabel(used)}</span>
              </div>
              {ingredient.allergeni.length > 0 ? (
                <span className="admin-ingredient-allergens">
                  {ingredient.allergeni.map((key) => (
                    <span className="allergen-chip" key={key}>
                      <span className="allergen-mini-icon" aria-hidden>
                        <AllergenIcon type={key} />
                      </span>
                      <span>{allergenMap[key]?.label ?? key}</span>
                    </span>
                  ))}
                </span>
              ) : null}
              <AdminRowMenu
                label={`Altro su ${ingredient.name}`}
                disabled={busy}
                items={[
                  { label: "Modifica", onSelect: () => openIngredientEdit(ingredient) },
                  {
                    label: "Elimina",
                    danger: true,
                    onSelect: () => {
                      if (
                        window.confirm(
                          `Eliminare l'ingrediente "${ingredient.name}"? Non si può annullare.`,
                        )
                      ) {
                        void removeIngredient(ingredient.id);
                      }
                    },
                  },
                ]}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
