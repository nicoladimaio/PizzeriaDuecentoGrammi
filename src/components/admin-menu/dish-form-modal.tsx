"use client";

import {
  useState,
  type Dispatch,
  type FormEvent,
  type RefObject,
  type SetStateAction,
} from "react";
import { AdminSegmented } from "@/components/admin-segmented";
import { MENU_DESCRIPTION_MAX_LENGTH } from "@/components/admin-menu/constants";
import {
  formatPriceDraft,
  reorderIds,
  toggleInArray,
} from "@/components/admin-menu/helpers";
import { AllergenIcon } from "@/components/admin-menu/icons";
import type {
  AllergenDef,
  MenuCategory,
  MenuIngredient,
} from "@/components/admin-menu/types";
import type { MenuImageFit } from "@/types/menu-app";

export type DishFormModalProps = {
  title: string;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;

  name: string;
  setName: (value: string) => void;
  price: string;
  setPrice: (value: string) => void;
  category: string;
  setCategory: (value: string) => void;
  categories: MenuCategory[];
  description: string;
  setDescription: (value: string) => void;
  spiceLevel: number;
  setSpiceLevel: (value: number) => void;
  /** Solo in modifica: «Le nostre firme». */
  special?: { value: boolean; set: (value: boolean) => void };

  allergenMap: Record<string, AllergenDef>;
  ingredientMap: Record<string, MenuIngredient>;
  ingredientIds: string[];
  setIngredientIds: Dispatch<SetStateAction<string[]>>;
  ingredientSearch: string;
  setIngredientSearch: (value: string) => void;
  showIngredientResults: boolean;
  setShowIngredientResults: (value: boolean) => void;
  ingredientOptions: MenuIngredient[];
  ingredientExactMatch: MenuIngredient | null;
  draggingIngredientId: string | null;
  setDraggingIngredientId: (value: string | null) => void;
  detectedAllergenKeys: string[];
  extraAllergens: string[];
  setExtraAllergens: Dispatch<SetStateAction<string[]>>;
  selectableExtraAllergens: AllergenDef[];
  addIngredientFromQuery: (query: string) => "added" | "create" | "noop";
  quickCreateIngredient: (name: string) => void;

  imageInputRef: RefObject<HTMLInputElement | null>;
  /** Indirizzo della foto da mostrare; vuoto se non c'è. */
  imageUrl: string;
  imageFit: MenuImageFit;
  setImageFit: (value: MenuImageFit) => void;
  onImageChange: (file: File | null) => void;
  imageWarning?: string | null;
  imageDragActive: boolean;
  setImageDragActive: (value: boolean) => void;
};

const SPICE_OPTIONS = [
  { value: "0", label: "No" },
  { value: "1", label: "Poco" },
  { value: "2", label: "Medio" },
  { value: "3", label: "Molto" },
] as const;

type SpiceValue = (typeof SPICE_OPTIONS)[number]["value"];

const SPICE_WORDS = ["", "poco piccante", "piccante", "molto piccante"];

/** Riassunto del blocco «Altro» quando è chiuso. */
function otherSummary(
  spiceLevel: number,
  special: boolean | undefined,
  extras: number,
) {
  const parts: string[] = [];
  if (spiceLevel > 0) parts.push(SPICE_WORDS[spiceLevel] ?? "piccante");
  if (special) parts.push("tra le firme");
  if (extras > 0) parts.push(extras === 1 ? "1 allergene extra" : `${extras} allergeni extra`);
  return parts.length > 0
    ? parts.join(" · ")
    : special === undefined
      ? "Piccantezza, allergeni extra"
      : "Piccantezza, «Le nostre firme», allergeni extra";
}

/**
 * Finestra del piatto (nuovo e modifica): una sola pagina, nell'ordine in cui
 * si compila. Le cose rare stanno chiuse in «Altro».
 */
export function DishFormModal(props: DishFormModalProps) {
  const {
    title,
    onClose,
    onSubmit,
    saving,
    name,
    setName,
    price,
    setPrice,
    category,
    setCategory,
    categories,
    description,
    setDescription,
    spiceLevel,
    setSpiceLevel,
    special,
    allergenMap,
    ingredientMap,
    ingredientIds,
    setIngredientIds,
    ingredientSearch,
    setIngredientSearch,
    showIngredientResults,
    setShowIngredientResults,
    ingredientOptions,
    ingredientExactMatch,
    draggingIngredientId,
    setDraggingIngredientId,
    detectedAllergenKeys,
    extraAllergens,
    setExtraAllergens,
    selectableExtraAllergens,
    addIngredientFromQuery,
    quickCreateIngredient,
    imageInputRef,
    imageUrl,
    imageFit,
    setImageFit,
    onImageChange,
    imageWarning,
    imageDragActive,
    setImageDragActive,
  } = props;

  const [otherOpen, setOtherOpen] = useState(
    () => spiceLevel > 0 || Boolean(special?.value) || extraAllergens.length > 0,
  );
  const query = ingredientSearch.trim();
  const hasImage = Boolean(imageUrl);

  const pickIngredient = (id: string) => {
    setIngredientIds((prev) => toggleInArray(prev, id));
    setShowIngredientResults(false);
    setIngredientSearch("");
  };

  return (
    <div className="admin-modal-backdrop" role="presentation">
      <div
        className="admin-modal dish-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-modal-title"
      >
        <div className="dish-modal-head">
          <h3 id="dish-modal-title">{title}</h3>
          <button
            type="button"
            className="dish-modal-close"
            onClick={onClose}
            aria-label="Chiudi"
          >
            ×
          </button>
        </div>

        <form className="booking-form dish-form" onSubmit={onSubmit}>
          <div className="dish-form-top">
            <input
              ref={imageInputRef}
              className="menu-item-hidden-file-input"
              type="file"
              accept="image/*"
              onChange={(event) => {
                onImageChange(event.currentTarget.files?.[0] ?? null);
                event.currentTarget.value = "";
              }}
            />
            <button
              type="button"
              className={imageDragActive ? "dish-photo is-drag" : "dish-photo"}
              aria-label={hasImage ? "Cambia foto" : "Aggiungi foto"}
              onClick={() => imageInputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setImageDragActive(true);
              }}
              onDragLeave={(event) => {
                event.preventDefault();
                setImageDragActive(false);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setImageDragActive(false);
                onImageChange(event.dataTransfer.files?.[0] ?? null);
              }}
            >
              {hasImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt="" style={{ objectFit: imageFit }} />
              ) : (
                <span>
                  <b aria-hidden>+</b>
                  Foto
                </span>
              )}
            </button>

            <div className="dish-form-main">
              <label>
                Nome
                <input
                  value={name}
                  onChange={(event) => setName(event.currentTarget.value)}
                  required
                />
              </label>
              <div className="dish-form-pair">
                <label>
                  Prezzo
                  <span className="dish-form-price">
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={price}
                      onChange={(event) =>
                        setPrice(formatPriceDraft(event.currentTarget.value))
                      }
                      required
                    />
                    <span aria-hidden>€</span>
                  </span>
                </label>
                <label>
                  Categoria
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.currentTarget.value)}
                    required
                  >
                    {categories.map((item) => (
                      <option key={item.id} value={item.name}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          </div>

          {hasImage ? (
            <div className="dish-photo-tools">
              <span>Foto</span>
              <AdminSegmented
                label="Come mostrare la foto"
                value={imageFit}
                options={[
                  { value: "cover", label: "Zoomata" },
                  { value: "contain", label: "Intera" },
                ]}
                onChange={setImageFit}
              />
              <button
                type="button"
                className="admin-link-btn"
                onClick={() => imageInputRef.current?.click()}
              >
                Cambia
              </button>
            </div>
          ) : null}
          {imageWarning ? <p className="dish-photo-warning">{imageWarning}</p> : null}

          <div className="dish-form-block">
            <label htmlFor="dish-ingredient-search">Ingredienti</label>
            <div className="ingredient-picker-wrap">
              <input
                id="dish-ingredient-search"
                className="ingredient-search-input"
                value={ingredientSearch}
                autoComplete="off"
                placeholder="Cerca o aggiungi un ingrediente"
                onFocus={() => setShowIngredientResults(query.length >= 2)}
                onBlur={() => setShowIngredientResults(false)}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setIngredientSearch(value);
                  setShowIngredientResults(value.trim().length >= 2);
                }}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  const result = addIngredientFromQuery(ingredientSearch);
                  if (result === "added" || result === "create") {
                    setIngredientSearch("");
                    setShowIngredientResults(false);
                  }
                }}
              />
              {showIngredientResults && query.length >= 2 ? (
                <div className="ingredient-search-dropdown">
                  {ingredientOptions.slice(0, 8).map((ingredient) => (
                    <button
                      type="button"
                      key={ingredient.id}
                      className={
                        ingredientIds.includes(ingredient.id)
                          ? "ingredient-search-item active"
                          : "ingredient-search-item"
                      }
                      onMouseDown={(event) => {
                        event.preventDefault();
                        pickIngredient(ingredient.id);
                      }}
                    >
                      <strong>{ingredient.name}</strong>
                    </button>
                  ))}
                  {!ingredientExactMatch ? (
                    <button
                      type="button"
                      className="ingredient-search-item create-item"
                      onMouseDown={(event) => {
                        event.preventDefault();
                        quickCreateIngredient(ingredientSearch);
                        setShowIngredientResults(false);
                        setIngredientSearch("");
                      }}
                    >
                      + Crea «{query}»
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {ingredientIds.length > 0 ? (
              <div className="dish-chips" aria-label="Ingredienti scelti">
                {ingredientIds.map((id) => {
                  const ingredient = ingredientMap[id];
                  if (!ingredient) return null;
                  return (
                    <button
                      type="button"
                      key={id}
                      className="dish-chip"
                      draggable
                      title="Trascina per riordinare, tocca per togliere"
                      aria-label={`Togli ${ingredient.name}`}
                      onDragStart={() => setDraggingIngredientId(id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={() => {
                        if (!draggingIngredientId) return;
                        setIngredientIds((prev) =>
                          reorderIds(prev, draggingIngredientId, id),
                        );
                        setDraggingIngredientId(null);
                      }}
                      onDragEnd={() => setDraggingIngredientId(null)}
                      onClick={() =>
                        setIngredientIds((prev) => prev.filter((value) => value !== id))
                      }
                    >
                      {ingredient.name}
                      <span aria-hidden>×</span>
                    </button>
                  );
                })}
              </div>
            ) : null}

            <p className="dish-allergens">
              <span>Allergeni</span>
              {detectedAllergenKeys.length === 0 && extraAllergens.length === 0 ? (
                <em>nessuno</em>
              ) : (
                [...new Set([...detectedAllergenKeys, ...extraAllergens])].map((key) => (
                  <span className="allergen-chip" key={key}>
                    <span className="allergen-mini-icon" aria-hidden>
                      <AllergenIcon type={key} />
                    </span>
                    <span>{allergenMap[key]?.label ?? key}</span>
                  </span>
                ))
              )}
            </p>
          </div>

          <label>
            <span>
              Descrizione <small className="dish-hint">facoltativa</small>
            </span>
            <textarea
              rows={2}
              maxLength={MENU_DESCRIPTION_MAX_LENGTH}
              value={description}
              onChange={(event) => setDescription(event.currentTarget.value)}
              placeholder="Si vede nel menu, e al posto degli ingredienti se non ce ne sono."
            />
          </label>

          <div className="dish-other">
            <button
              type="button"
              className="dish-other-toggle"
              aria-expanded={otherOpen}
              onClick={() => setOtherOpen((open) => !open)}
            >
              <span>Altro</span>
              <small>{otherSummary(spiceLevel, special?.value, extraAllergens.length)}</small>
              <span className="dish-other-chevron" aria-hidden>
                ▾
              </span>
            </button>
            {otherOpen ? (
              <div className="dish-other-body">
                <div className="dish-other-row">
                  <span>Piccante</span>
                  <AdminSegmented<SpiceValue>
                    label="Piccantezza"
                    value={String(Math.min(3, Math.max(0, spiceLevel))) as SpiceValue}
                    options={SPICE_OPTIONS.map((option) => ({ ...option }))}
                    onChange={(value) => setSpiceLevel(Number(value))}
                  />
                </div>
                {special ? (
                  <div className="dish-other-row">
                    <span id="dish-special-label">In «Le nostre firme»</span>
                    <button
                      type="button"
                      role="switch"
                      className="admin-switch"
                      aria-checked={special.value}
                      aria-labelledby="dish-special-label"
                      onClick={() => special.set(!special.value)}
                    />
                  </div>
                ) : null}
                <div className="dish-other-extra">
                  <span>Allergeni extra</span>
                  <small>Quelli non dovuti agli ingredienti (per esempio tracce).</small>
                  <div className="allergen-picker compact">
                    {selectableExtraAllergens.map((allergen) => {
                      const active = extraAllergens.includes(allergen.key);
                      return (
                        <button
                          key={allergen.key}
                          type="button"
                          aria-pressed={active}
                          className={active ? "allergen-toggle active" : "allergen-toggle"}
                          onClick={() =>
                            setExtraAllergens((prev) => toggleInArray(prev, allergen.key))
                          }
                        >
                          <span className="allergen-mini-icon" aria-hidden>
                            <AllergenIcon type={allergen.key} />
                          </span>
                          <span>{allergen.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          <div className="dish-form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Annulla
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "Salvataggio..." : "Salva"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
