import type { Dispatch, RefObject, SetStateAction, WheelEvent } from "react";
import { AdminUiIcon } from "@/components/admin-ui-icon";
import type { MenuCategory } from "@/components/admin-menu/types";

type MenuPanelHeaderProps = {
  activeCategory: string;
  categories: MenuCategory[];
  categoryScrollRef: RefObject<HTMLDivElement | null>;
  categoryVisibilityByName: Record<string, boolean>;
  dishSearch: string;
  draggingCategoryId: string | null;
  ingredientSearch: string;
  menuSubview: "ingredients" | "dishes" | "translations";
  onCategoryScrollWheel: (event: WheelEvent<HTMLDivElement>) => void;
  reorderCategories: (movingId: string, targetId: string) => Promise<void>;
  setActiveCategory: Dispatch<SetStateAction<string>>;
  setDishSearch: Dispatch<SetStateAction<string>>;
  setDraggingCategoryId: Dispatch<SetStateAction<string | null>>;
  setIngredientSearch: Dispatch<SetStateAction<string>>;
  visibleCategories: string[];
};

/** Sotto l'intestazione del menu: ricerca e categorie (Piatti), ricerca (Ingredienti). */
export function MenuPanelHeader({
  activeCategory,
  categories,
  categoryScrollRef,
  categoryVisibilityByName,
  dishSearch,
  draggingCategoryId,
  ingredientSearch,
  menuSubview,
  onCategoryScrollWheel,
  reorderCategories,
  setActiveCategory,
  setDishSearch,
  setDraggingCategoryId,
  setIngredientSearch,
  visibleCategories,
}: MenuPanelHeaderProps) {
  if (menuSubview === "dishes") {
    return (
      <div className="admin-menu-sticky-header">
        <label className="admin-search">
          <AdminUiIcon name="search" />
          <input
            type="search"
            placeholder="Cerca un piatto o un ingrediente"
            aria-label="Cerca un piatto o un ingrediente"
            value={dishSearch}
            onChange={(event) => setDishSearch(event.currentTarget.value)}
          />
        </label>
        {dishSearch.trim() ? null : (
          <div
            className="category-scroll"
            ref={categoryScrollRef}
            role="tablist"
            aria-label="Categorie menu"
            onWheel={onCategoryScrollWheel}
          >
            {visibleCategories.map((categoryName) => {
              const categoryDoc = categories.find(
                (entry) =>
                  entry.name.toLowerCase() === categoryName.toLowerCase(),
              );
              const categoryId = categoryDoc?.id ?? null;
              const isVisible =
                categoryVisibilityByName[categoryName.toLowerCase()] ?? true;

              return (
                <button
                  key={categoryName}
                  type="button"
                  role="tab"
                  draggable={Boolean(categoryId)}
                  onDragStart={() => {
                    if (categoryId) setDraggingCategoryId(categoryId);
                  }}
                  onDragOver={(event) => {
                    if (categoryId) event.preventDefault();
                  }}
                  onDrop={() => {
                    if (draggingCategoryId && categoryId) {
                      void reorderCategories(draggingCategoryId, categoryId);
                    }
                    setDraggingCategoryId(null);
                  }}
                  onDragEnd={() => {
                    setDraggingCategoryId(null);
                  }}
                  className={
                    activeCategory === categoryName
                      ? "category-pill active"
                      : isVisible
                        ? "category-pill"
                        : "category-pill category-pill-muted"
                  }
                  onClick={() => {
                    setActiveCategory(categoryName);
                  }}
                >
                  {categoryName}
                  {!isVisible ? (
                    <span className="pill-state"> (nascosta)</span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (menuSubview === "ingredients") {
    return (
      <div className="admin-menu-sticky-header">
          <div className="ingredient-search-row">
            <input
              type="search"
              placeholder="Cerca ingrediente..."
              value={ingredientSearch}
              onChange={(event) => {
                setIngredientSearch(event.currentTarget.value);
              }}
            />
          </div>
      </div>
    );
  }

  return null;
}
