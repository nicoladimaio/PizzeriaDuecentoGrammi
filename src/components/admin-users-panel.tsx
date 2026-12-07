"use client";

import { useCallback, useEffect, useState } from "react";
import { getClientAuth } from "@/lib/firebase-auth";
import {
  ADMIN_PERMISSIONS,
  ADMIN_PERMISSION_LABELS,
  type AdminPermission,
} from "@/lib/admin-permissions";
import type { StaffUser } from "@/lib/admin-users";

// Sezione Utenti: il titolare aggiunge persone all'area riservata, sceglie
// cosa può fare ciascuna e può disattivarle. Le protezioni (non togliere il
// permesso Utenti all'ultimo che ce l'ha, ecc.) sono anche sul server.

type Draft = { uid: string | null; name: string; email: string; perms: AdminPermission[] };

const emptyDraft = (): Draft => ({ uid: null, name: "", email: "", perms: ["reservations"] });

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

export function AdminUsersPanel() {
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<StaffUser | null>(null);
  const currentUid = getClientAuth().currentUser?.uid ?? null;

  const loadUsers = useCallback(async () => {
    try {
      const data = await callApi<{ users: StaffUser[] }>("/api/admin/users");
      setUsers(data.users);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore inatteso.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Caricamento iniziale dal server: lo stato si aggiorna a risposta arrivata.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadUsers();
  }, [loadUsers]);

  const runAction = async (uid: string, action: () => Promise<string>) => {
    setBusyUid(uid);
    setError(null);
    setNotice(null);
    try {
      setNotice(await action());
      await loadUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Errore inatteso.");
    } finally {
      setBusyUid(null);
    }
  };

  const togglePermission = (permission: AdminPermission) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            perms: current.perms.includes(permission)
              ? current.perms.filter((entry) => entry !== permission)
              : ADMIN_PERMISSIONS.filter(
                  (entry) => entry === permission || current.perms.includes(entry),
                ),
          }
        : current,
    );
  };

  const saveDraft = async () => {
    if (!draft) return;
    if (!draft.name.trim() || (!draft.uid && !draft.email.trim())) {
      setDraftError("Inserisci nome ed email.");
      return;
    }
    if (draft.perms.length === 0) {
      setDraftError("Scegli almeno un permesso.");
      return;
    }

    setSaving(true);
    setDraftError(null);
    try {
      if (draft.uid) {
        await callApi(`/api/admin/users/${draft.uid}`, {
          method: "PATCH",
          // I propri permessi non si cambiano (lo blocca anche il server):
          // mandarli farebbe solo uscire e rientrare per un cambio di nome.
          body: JSON.stringify(
            draft.uid === currentUid
              ? { name: draft.name }
              : { name: draft.name, perms: draft.perms },
          ),
        });
        setNotice(
          draft.uid === currentUid
            ? "Modifiche salvate."
            : "Modifiche salvate. L'utente dovrà rientrare per vederle.",
        );
      } else {
        const data = await callApi<{ inviteSent: boolean }>("/api/admin/users", {
          method: "POST",
          body: JSON.stringify({
            name: draft.name,
            email: draft.email,
            perms: draft.perms,
          }),
        });
        setNotice(
          data.inviteSent
            ? `Utente creato: ${draft.email} riceverà un'email per scegliere la password.`
            : "Utente creato, ma l'email di invito non è partita: usa \"Rimanda invito\".",
        );
      }
      setDraft(null);
      await loadUsers();
    } catch (err) {
      setDraftError(err instanceof Error ? err.message : "Errore inatteso.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-card admin-users-panel">
      <div className="admin-reservations-head">
        <div className="admin-settings-head-copy">
          <h3>Utenti</h3>
          <p className="admin-settings-head-note">
            Chi può entrare nell&apos;area riservata e cosa può fare.
          </p>
        </div>
        <div className="admin-reservations-head-actions">
          <button
            type="button"
            className="btn-primary admin-modal-btn"
            onClick={() => {
              setDraft(emptyDraft());
              setDraftError(null);
            }}
          >
            Nuovo utente
          </button>
        </div>
      </div>

      {notice ? <p className="success-text">{notice}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}
      {loading ? <p className="section-subtitle">Caricamento utenti...</p> : null}

      <ul className="admin-users-list">
        {users.map((user) => {
          const isSelf = user.uid === currentUid;
          const busy = busyUid === user.uid;
          return (
            <li key={user.uid} className="admin-user-row">
              <div className="admin-user-main">
                <strong>
                  {user.name || user.email}
                  {isSelf ? <span className="admin-user-self"> (tu)</span> : null}
                </strong>
                <span className="admin-user-email">{user.email}</span>
                <span
                  className={
                    user.disabled
                      ? "admin-user-status is-off"
                      : user.invitePending
                        ? "admin-user-status is-pending"
                        : "admin-user-status"
                  }
                >
                  {user.disabled
                    ? "Disattivato"
                    : user.invitePending
                      ? "Invito in attesa"
                      : `Attivo · ultimo accesso ${formatLastSignIn(user.lastSignInAt)}`}
                </span>
                <span className="admin-user-perms">
                  {user.perms.length > 0
                    ? user.perms
                        .map((permission) => ADMIN_PERMISSION_LABELS[permission].label)
                        .join(" · ")
                    : "Nessun permesso"}
                </span>
              </div>
              <div className="admin-user-actions">
                <button
                  type="button"
                  className="admin-mini-btn"
                  disabled={busy}
                  onClick={() => {
                    setDraft({
                      uid: user.uid,
                      name: user.name,
                      email: user.email,
                      perms: user.perms,
                    });
                    setDraftError(null);
                  }}
                >
                  Modifica
                </button>
                {!user.disabled ? (
                  <button
                    type="button"
                    className="admin-mini-btn"
                    disabled={busy}
                    onClick={() =>
                      void runAction(user.uid, async () => {
                        await callApi(`/api/admin/users/${user.uid}/invite`, {
                          method: "POST",
                        });
                        return `Email per la password inviata a ${user.email}.`;
                      })
                    }
                  >
                    Rimanda invito
                  </button>
                ) : null}
                {!isSelf ? (
                  <button
                    type="button"
                    className="admin-mini-btn"
                    disabled={busy}
                    onClick={() =>
                      void runAction(user.uid, async () => {
                        await callApi(`/api/admin/users/${user.uid}`, {
                          method: "PATCH",
                          body: JSON.stringify({ disabled: !user.disabled }),
                        });
                        return user.disabled
                          ? `${user.name || user.email} può di nuovo entrare.`
                          : `${user.name || user.email} non può più entrare.`;
                      })
                    }
                  >
                    {user.disabled ? "Riattiva" : "Disattiva"}
                  </button>
                ) : null}
                {!isSelf ? (
                  <button
                    type="button"
                    className="admin-mini-btn admin-user-delete"
                    disabled={busy}
                    onClick={() => setConfirmDelete(user)}
                  >
                    Elimina
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>

      {draft ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal admin-user-modal">
            <div className="admin-modal-head">
              <h3>{draft.uid ? "Modifica utente" : "Nuovo utente"}</h3>
              <button
                type="button"
                className="btn-secondary admin-modal-btn"
                onClick={() => setDraft(null)}
                disabled={saving}
              >
                Chiudi
              </button>
            </div>

            <div className="booking-form">
              <label>
                Nome
                <input
                  value={draft.name}
                  maxLength={60}
                  onChange={(event) =>
                    setDraft((current) =>
                      current ? { ...current, name: event.target.value } : current,
                    )
                  }
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  value={draft.email}
                  disabled={Boolean(draft.uid)}
                  onChange={(event) =>
                    setDraft((current) =>
                      current ? { ...current, email: event.target.value } : current,
                    )
                  }
                />
              </label>

              <fieldset
                className="admin-user-perm-options"
                disabled={Boolean(draft.uid) && draft.uid === currentUid}
              >
                <legend>Cosa può fare</legend>
                {draft.uid && draft.uid === currentUid ? (
                  <p className="admin-settings-head-note">
                    I tuoi permessi può cambiarli solo un altro utente con il
                    permesso Utenti.
                  </p>
                ) : null}
                {ADMIN_PERMISSIONS.map((permission) => (
                  <label key={permission} className="admin-user-perm-option">
                    <input
                      type="checkbox"
                      checked={draft.perms.includes(permission)}
                      onChange={() => togglePermission(permission)}
                    />
                    <span>
                      <strong>{ADMIN_PERMISSION_LABELS[permission].label}</strong>
                      <small>{ADMIN_PERMISSION_LABELS[permission].description}</small>
                    </span>
                  </label>
                ))}
              </fieldset>

              {!draft.uid ? (
                <p className="admin-settings-head-note">
                  Riceverà un&apos;email con il link per scegliere la password.
                </p>
              ) : null}
              {draftError ? <p className="error-text">{draftError}</p> : null}

              <div className="booking-step-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => void saveDraft()}
                  disabled={saving}
                >
                  {saving ? "Salvataggio..." : draft.uid ? "Salva" : "Crea e invia invito"}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {confirmDelete ? (
        <div className="admin-modal-backdrop" role="dialog" aria-modal="true">
          <div className="admin-modal admin-user-modal">
            <div className="admin-modal-head">
              <h3>Eliminare {confirmDelete.name || confirmDelete.email}?</h3>
            </div>
            <p>
              L&apos;account viene cancellato e non potrà più entrare. Se vuoi
              solo sospenderlo usa &quot;Disattiva&quot;.
            </p>
            <div className="booking-step-actions two-buttons">
              <button
                type="button"
                className="btn-secondary admin-modal-btn"
                onClick={() => setConfirmDelete(null)}
              >
                Annulla
              </button>
              <button
                type="button"
                className="btn-primary admin-user-delete-confirm"
                onClick={() => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  void runAction(target.uid, async () => {
                    await callApi(`/api/admin/users/${target.uid}`, {
                      method: "DELETE",
                    });
                    return `${target.name || target.email} eliminato.`;
                  });
                }}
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
