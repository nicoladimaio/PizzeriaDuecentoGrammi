"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminNavIcon } from "@/components/admin-nav-icon";
import { getClientAuth } from "@/lib/firebase-auth";
import {
  ADMIN_PERMISSIONS,
  ADMIN_PERMISSION_LABELS,
  type AdminPermission,
} from "@/lib/admin-permissions";
import {
  roleForPerms,
  STAFF_ROLES,
  toggleStaffPermission,
  type StaffUser,
} from "@/lib/admin-users";
import { AdminPageHead } from "@/components/admin-page-head";

// Sezione Utenti: i permessi si accendono e spengono direttamente nella riga
// (salvataggio subito, con Annulla per qualche secondo); il resto sta nel
// tasto ⋯. Le protezioni (non togliere il permesso Utenti all'ultimo che ce
// l'ha, non cambiare i propri permessi) sono anche sul server.

type NewUser = { name: string; email: string; perms: AdminPermission[] };
type Toast = {
  id: number;
  message: string;
  tone: "ok" | "error";
  undo?: { uid: string; perms: AdminPermission[] };
};

const TOAST_MS = 6000;

const formatLastSignIn = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat("it-IT", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(value))
    : "mai";

const callApi = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
  const token = await getClientAuth().currentUser?.getIdToken();
  if (!token) throw new Error("Sessione scaduta: rientra nell'area riservata.");
  const response = await fetch(path, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "Operazione non riuscita.");
  return data;
};

const errorText = (err: unknown) =>
  err instanceof Error ? err.message : "Errore inatteso.";

const displayName = (user: StaffUser) => user.name || user.email;

function PermissionChips({
  perms,
  disabled,
  onToggle,
  ownerName,
}: {
  perms: readonly AdminPermission[];
  disabled?: boolean;
  onToggle: (permission: AdminPermission) => void;
  ownerName?: string;
}) {
  return (
    <div className="admin-perm-chips">
      {ADMIN_PERMISSIONS.map((permission) => {
        const { label, short } = ADMIN_PERMISSION_LABELS[permission];
        return (
          <button
            key={permission}
            type="button"
            className="admin-perm-chip"
            aria-pressed={perms.includes(permission)}
            aria-label={ownerName ? `${label} per ${ownerName}` : label}
            title={label}
            disabled={disabled}
            onClick={() => onToggle(permission)}
          >
            <AdminNavIcon icon={permission} />
            <span>{short}</span>
          </button>
        );
      })}
    </div>
  );
}

export function AdminUsersPanel() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [menuUid, setMenuUid] = useState<string | null>(null);
  const [rename, setRename] = useState<{ uid: string; name: string } | null>(null);
  const [newUser, setNewUser] = useState<NewUser | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<StaffUser | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const currentUid = getClientAuth().currentUser?.uid ?? null;

  const loadUsers = useCallback(async () => {
    try {
      const data = await callApi<{ users: StaffUser[] }>("/api/admin/users");
      setUsers(data.users);
      setLoadError(null);
    } catch (err) {
      setLoadError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Caricamento iniziale dal server: lo stato si aggiorna a risposta arrivata.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, [loadUsers]);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const showToast = useCallback((next: Omit<Toast, "id">) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ ...next, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  // Il menu ⋯ si chiude con un clic fuori o con Esc (il fuoco torna al tasto).
  useEffect(() => {
    if (!menuUid) return;
    const onPointer = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuUid(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      menuRef.current?.querySelector<HTMLButtonElement>(".admin-user-more")?.focus();
      setMenuUid(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuUid]);

  const replaceUser = (updated: StaffUser) =>
    setUsers((current) =>
      current.map((user) => (user.uid === updated.uid ? updated : user)),
    );

  /** Una sola operazione per riga alla volta; un errore ricarica lo stato vero. */
  const runOnUser = async (uid: string, action: () => Promise<void>) => {
    if (busyUid) return;
    setBusyUid(uid);
    try {
      await action();
    } catch (err) {
      showToast({ message: errorText(err), tone: "error" });
      await loadUsers();
    } finally {
      setBusyUid(null);
    }
  };

  const savePerms = (user: StaffUser, perms: AdminPermission[]) =>
    callApi<{ user: StaffUser }>(`/api/admin/users/${user.uid}`, {
      method: "PATCH",
      body: JSON.stringify({ perms }),
    }).then((data) => replaceUser(data.user));

  const togglePermission = (user: StaffUser, permission: AdminPermission) => {
    const next = toggleStaffPermission(user.perms, permission);
    if (!next) {
      showToast({
        message: "Serve almeno un permesso. Per togliere l'accesso usa ⋯ › Disattiva.",
        tone: "error",
      });
      return;
    }
    const before = user.perms;
    const added = next.includes(permission);
    const label = ADMIN_PERMISSION_LABELS[permission].short;
    void runOnUser(user.uid, async () => {
      await savePerms(user, next);
      showToast({
        message: `${displayName(user)}: ${added ? "aggiunto" : "tolto"} ${label}. Lo vedrà al prossimo accesso.`,
        tone: "ok",
        undo: { uid: user.uid, perms: before },
      });
    });
  };

  const undoLast = () => {
    const undo = toast?.undo;
    const user = undo ? users.find((entry) => entry.uid === undo.uid) : null;
    if (!undo || !user) return;
    setToast(null);
    void runOnUser(user.uid, async () => {
      await savePerms(user, undo.perms);
      showToast({ message: "Annullato.", tone: "ok" });
    });
  };

  const toggleDisabled = (user: StaffUser) => {
    setMenuUid(null);
    void runOnUser(user.uid, async () => {
      const data = await callApi<{ user: StaffUser }>(`/api/admin/users/${user.uid}`, {
        method: "PATCH",
        body: JSON.stringify({ disabled: !user.disabled }),
      });
      replaceUser(data.user);
      showToast({
        message: user.disabled
          ? `${displayName(user)} può di nuovo entrare.`
          : `${displayName(user)} non può più entrare.`,
        tone: "ok",
      });
    });
  };

  const resendInvite = (user: StaffUser) =>
    void runOnUser(user.uid, async () => {
      await callApi(`/api/admin/users/${user.uid}/invite`, { method: "POST" });
      showToast({ message: `Email per la password inviata a ${user.email}.`, tone: "ok" });
    });

  const saveRename = async () => {
    if (!rename) return;
    const name = rename.name.trim();
    if (!name) {
      setFormError("Scrivi il nome.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const data = await callApi<{ user: StaffUser }>(`/api/admin/users/${rename.uid}`, {
        method: "PATCH",
        body: JSON.stringify({ name }),
      });
      replaceUser(data.user);
      setRename(null);
      showToast({ message: "Nome salvato.", tone: "ok" });
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const createUser = async () => {
    if (!newUser) return;
    const name = newUser.name.trim();
    const email = newUser.email.trim();
    if (!name || !email) {
      setFormError("Scrivi nome ed email.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const data = await callApi<{ inviteSent: boolean }>("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({ name, email, perms: newUser.perms }),
      });
      setNewUser(null);
      await loadUsers();
      showToast(
        data.inviteSent
          ? { message: `Invito inviato a ${email}.`, tone: "ok" }
          : {
              message: "Persona aggiunta, ma l'email di invito non è partita: usa \"Rimanda invito\".",
              tone: "error",
            },
      );
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = (user: StaffUser) => {
    setConfirmDelete(null);
    void runOnUser(user.uid, async () => {
      await callApi(`/api/admin/users/${user.uid}`, { method: "DELETE" });
      setUsers((current) => current.filter((entry) => entry.uid !== user.uid));
      showToast({ message: `${displayName(user)} eliminato.`, tone: "ok" });
    });
  };

  const newUserRole = newUser ? roleForPerms(newUser.perms) : null;

  return (
    <div className="admin-users-panel">
      <AdminPageHead
        title="Utenti"
        subtitle="Chi può entrare nell'area riservata e cosa può fare. Tocca un permesso per accenderlo o spegnerlo."
        actions={
        <button
          type="button"
          className="btn-primary admin-users-add"
          onClick={() => {
            setNewUser({ name: "", email: "", perms: [...STAFF_ROLES[0].perms] });
            setFormError(null);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          Aggiungi persona
        </button>
        }
      />

      <div className="admin-card admin-list-card">
      {loadError ? <p className="error-text">{loadError}</p> : null}
      {loading ? <p className="section-subtitle">Caricamento utenti...</p> : null}

      <ul className="admin-users-list">
        {users.map((user) => {
          const isSelf = user.uid === currentUid;
          const busy = busyUid === user.uid;
          const name = displayName(user);
          return (
            <li
              key={user.uid}
              className={`admin-user-row${user.disabled ? " is-off" : ""}`}
              aria-busy={busy}
            >
              <span className="admin-user-avatar" aria-hidden>
                {(name[0] ?? "?").toUpperCase()}
              </span>
              <div className="admin-user-main">
                <strong>
                  {name}
                  {isSelf ? <span className="admin-user-self"> (tu)</span> : null}
                </strong>
                <span className="admin-user-email">{user.email}</span>
                <span className="admin-user-status">
                  {user.disabled ? (
                    <span className="admin-user-pill is-off">Disattivato</span>
                  ) : user.invitePending ? (
                    <>
                      <span className="admin-user-pill is-pending">Invito in attesa</span>
                      <button
                        type="button"
                        className="admin-user-link"
                        disabled={busy}
                        onClick={() => resendInvite(user)}
                      >
                        Rimanda invito
                      </button>
                    </>
                  ) : (
                    `Ultimo accesso ${formatLastSignIn(user.lastSignInAt)}`
                  )}
                </span>
              </div>

              <PermissionChips
                perms={user.perms}
                disabled={isSelf || user.disabled || busy}
                ownerName={name}
                onToggle={(permission) => togglePermission(user, permission)}
              />

              <div
                className="admin-user-menu-wrap"
                ref={menuUid === user.uid ? menuRef : undefined}
              >
                <button
                  type="button"
                  className="admin-icon-btn admin-user-more"
                  aria-label={`Altre azioni per ${name}`}
                  aria-haspopup="menu"
                  aria-expanded={menuUid === user.uid}
                  disabled={busy}
                  onClick={() => setMenuUid((current) => (current === user.uid ? null : user.uid))}
                >
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <circle cx="5" cy="12" r="1.4" />
                    <circle cx="12" cy="12" r="1.4" />
                    <circle cx="19" cy="12" r="1.4" />
                  </svg>
                </button>
                {menuUid === user.uid ? (
                  <div className="admin-user-menu" role="menu">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuUid(null);
                        setRename({ uid: user.uid, name: user.name });
                        setFormError(null);
                      }}
                    >
                      Cambia nome
                    </button>
                    {!isSelf ? (
                      <>
                        <button type="button" role="menuitem" onClick={() => toggleDisabled(user)}>
                          {user.disabled ? "Riattiva" : "Disattiva"}
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          className="is-danger"
                          onClick={() => {
                            setMenuUid(null);
                            setConfirmDelete(user);
                          }}
                        >
                          Elimina…
                        </button>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {isSelf ? (
                <p className="admin-user-lock">
                  I tuoi permessi li cambia un altro utente con il permesso Utenti.
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      </div>

      {toast ? (
        <div
          key={toast.id}
          className={`admin-toast${toast.tone === "error" ? " is-error" : ""}`}
          role="status"
        >
          <span>{toast.message}</span>
          {toast.undo ? (
            <button type="button" onClick={undoLast} disabled={Boolean(busyUid)}>
              Annulla
            </button>
          ) : null}
        </div>
      ) : null}

      {rename ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-rename-title">
          <div className="admin-modal admin-user-modal">
            <h3 id="admin-rename-title">Cambia nome</h3>
            <form
              className="booking-form"
              onSubmit={(event) => {
                event.preventDefault();
                void saveRename();
              }}
            >
              <label>
                Nome
                <input
                  value={rename.name}
                  maxLength={60}
                  autoFocus
                  onChange={(event) =>
                    setRename((current) =>
                      current ? { ...current, name: event.target.value } : current,
                    )
                  }
                />
              </label>
              {formError ? <p className="error-text">{formError}</p> : null}
              <div className="admin-user-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setRename(null)}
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
      ) : null}

      {newUser ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-new-user-title">
          <div className="admin-modal admin-user-modal">
            <h3 id="admin-new-user-title">Aggiungi persona</h3>
            <form
              className="booking-form"
              onSubmit={(event) => {
                event.preventDefault();
                void createUser();
              }}
            >
              <label>
                Nome
                <input
                  value={newUser.name}
                  maxLength={60}
                  autoFocus
                  onChange={(event) =>
                    setNewUser((current) =>
                      current ? { ...current, name: event.target.value } : current,
                    )
                  }
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={newUser.email}
                  onChange={(event) =>
                    setNewUser((current) =>
                      current ? { ...current, email: event.target.value } : current,
                    )
                  }
                />
              </label>

              <div className="admin-user-field">
                <span className="admin-user-field-label">Che lavoro fa</span>
                <div className="admin-user-roles">
                  {STAFF_ROLES.map((role) => (
                    <button
                      key={role.id}
                      type="button"
                      className="admin-user-role"
                      aria-pressed={newUserRole === role.id}
                      onClick={() =>
                        setNewUser((current) =>
                          current ? { ...current, perms: [...role.perms] } : current,
                        )
                      }
                    >
                      <strong>{role.label}</strong>
                      <small>{role.hint}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="admin-user-field">
                <span className="admin-user-field-label">Cosa può fare</span>
                <PermissionChips
                  perms={newUser.perms}
                  onToggle={(permission) =>
                    setNewUser((current) => {
                      if (!current) return current;
                      const next = toggleStaffPermission(current.perms, permission);
                      return next ? { ...current, perms: next } : current;
                    })
                  }
                />
              </div>

              <p className="admin-settings-head-note">
                Riceverà un&apos;email con il link per scegliere la password.
              </p>
              {formError ? <p className="error-text">{formError}</p> : null}
              <div className="admin-user-modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setNewUser(null)}
                  disabled={saving}
                >
                  Annulla
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Invio..." : "Invia invito"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="admin-delete-title">
          <div className="admin-modal admin-user-modal">
            <h3 id="admin-delete-title">Eliminare {displayName(confirmDelete)}?</h3>
            <p>
              L&apos;account viene cancellato e non potrà più entrare. Se vuoi
              solo sospenderlo usa &quot;Disattiva&quot;.
            </p>
            <div className="admin-user-modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirmDelete(null)}
              >
                Annulla
              </button>
              <button
                type="button"
                className="btn-primary admin-user-delete-confirm"
                onClick={() => deleteUser(confirmDelete)}
              >
                Elimina
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
