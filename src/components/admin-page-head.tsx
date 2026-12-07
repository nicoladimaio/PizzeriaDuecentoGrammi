import type { ReactNode } from "react";

type AdminPageHeadProps = {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
};

/**
 * Intestazione di ogni pagina del pannello: titolo, una riga utile sotto e
 * le azioni a destra. Sul telefono il titolo sta già nella barra in alto,
 * quindi qui si nasconde (resta per gli screen reader).
 */
export function AdminPageHead({ title, subtitle, actions }: AdminPageHeadProps) {
  return (
    <header className="admin-page-head">
      <div className="admin-page-head-copy">
        <h2>{title}</h2>
        {subtitle ? <p>{subtitle}</p> : null}
      </div>
      {actions ? <div className="admin-page-head-actions">{actions}</div> : null}
    </header>
  );
}
