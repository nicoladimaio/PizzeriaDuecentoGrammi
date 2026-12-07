import { AdminRowMenu } from "@/components/admin-row-menu";
import { DEFAULT_MENU_IMAGE } from "@/components/admin-menu/constants";
import { hasCustomMenuImage } from "@/components/admin-menu/images";
import type { AdminMenuItem } from "@/components/admin-menu/types";
import { formatPrice } from "@/lib/admin-format";

type MenuDishesViewProps = {
  openEditItem: (item: AdminMenuItem) => void;
  removeItem: (itemId: string) => Promise<void>;
  savingId: string | null;
  toggleItemSpecialty: (item: AdminMenuItem) => Promise<void>;
  toggleItemVisibility: (item: AdminMenuItem) => Promise<void>;
  visibleItems: AdminMenuItem[];
  /** Durante la ricerca i piatti vengono da tutte le categorie: si mostra quale. */
  showCategory?: boolean;
  emptyText: string;
};

/** Piatti in elenco: interruttore online/nascosto, il resto nel tasto ⋯. */
export function MenuDishesView({
  openEditItem,
  removeItem,
  savingId,
  toggleItemSpecialty,
  toggleItemVisibility,
  visibleItems,
  showCategory,
  emptyText,
}: MenuDishesViewProps) {
  if (visibleItems.length === 0) {
    return (
      <div className="admin-list-card">
        <p className="admin-list-empty">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="admin-list-card">
      <ul className="admin-list admin-dish-list">
        {visibleItems.map((item) => {
          const busy = savingId === item.id;
          const thumb = item.immagineThumb || item.immagine;
          const detail = [
            showCategory ? item.categoria : "",
            item.visible ? "" : "Nascosto",
            item.descrizione?.trim() || item.ingredienti?.trim() || "",
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <li
              key={item.id}
              className={[
                "admin-list-clickable",
                item.visible ? "" : "is-off",
                busy ? "is-busy" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              role="button"
              tabIndex={0}
              aria-label={`Modifica ${item.nome}`}
              onClick={() => openEditItem(item)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  openEditItem(item);
                }
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura già ottimizzata */}
              <img
                className="admin-dish-thumb"
                src={hasCustomMenuImage(thumb) ? thumb : `/${DEFAULT_MENU_IMAGE}`}
                alt=""
                loading="lazy"
              />
              <div className="admin-list-grow">
                <span className="admin-list-title">
                  {item.nome}
                  {item.specialita ? (
                    <span className="admin-dish-star" title="In evidenza">
                      {" "}★
                    </span>
                  ) : null}
                </span>
                {detail ? <span className="admin-list-sub">{detail}</span> : null}
              </div>
              <span className="admin-dish-price">{formatPrice(item.prezzo)}</span>
              <button
                type="button"
                role="switch"
                className="admin-switch"
                aria-checked={item.visible}
                aria-label={`${item.nome} online`}
                disabled={busy}
                onClick={(event) => {
                  event.stopPropagation();
                  void toggleItemVisibility(item);
                }}
              />
              <span className="admin-hide-phone">
                <AdminRowMenu
                  label={`Altro su ${item.nome}`}
                  disabled={busy}
                  items={[
                    { label: "Modifica", onSelect: () => openEditItem(item) },
                    {
                      label: item.specialita ? "Togli da in evidenza" : "Metti in evidenza",
                      onSelect: () => void toggleItemSpecialty(item),
                    },
                    {
                      label: "Elimina",
                      danger: true,
                      onSelect: () => {
                        if (
                          window.confirm(
                            `Eliminare "${item.nome}" dal menu? Non si può annullare.`,
                          )
                        ) {
                          void removeItem(item.id);
                        }
                      },
                    },
                  ]}
                />
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
