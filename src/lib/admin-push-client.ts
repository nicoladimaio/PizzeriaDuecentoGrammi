"use client";

import { deleteToken, getMessaging, getToken, isSupported } from "firebase/messaging";
import { getClientApp } from "@/lib/firebase";
import { getClientAuth } from "@/lib/firebase-auth";
import { FIREBASE_VAPID_KEY } from "@/lib/push-config";

// «Avvisami su questo telefono»: permesso del telefono, iscrizione a Firebase
// Cloud Messaging e registrazione sul server. Il service worker è
// public/pannello-sw.js (scope /riservato/).

const SW_URL = "/pannello-sw.js";
const SW_SCOPE = "/riservato/";
const FLAG = "pannello-push-on";

export type PushState = "unsupported" | "blocked" | "off" | "on";

export const readPushState = async (): Promise<PushState> => {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("Notification" in window) ||
    !(await isSupported().catch(() => false))
  ) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  return Notification.permission === "granted" && localStorage.getItem(FLAG) === "1" ? "on" : "off";
};

const callServer = async (method: "POST" | "DELETE", token: string) => {
  const user = getClientAuth().currentUser;
  if (!user) throw new Error("Sessione scaduta: entra di nuovo.");
  const response = await fetch("/api/admin/push", {
    method,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
    body: JSON.stringify({ token }),
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Qualcosa non è andato, riprova.");
  }
};

const currentToken = async () => {
  const registration = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  await navigator.serviceWorker.ready;
  return getToken(getMessaging(getClientApp()), {
    vapidKey: FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
};

/** Chiede il permesso (se serve) e registra questo telefono. */
export const enablePush = async (): Promise<PushState> => {
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";
  const token = await currentToken();
  await callServer("POST", token);
  localStorage.setItem(FLAG, "1");
  return "on";
};

/** Smette di avvisare questo telefono. */
export const disablePush = async (): Promise<PushState> => {
  try {
    const token = await currentToken();
    await callServer("DELETE", token);
    await deleteToken(getMessaging(getClientApp()));
  } finally {
    localStorage.removeItem(FLAG);
  }
  return "off";
};

/**
 * Se gli avvisi sono attivi, rinnova la registrazione (il token di Firebase
 * può cambiare nel tempo). Silenziosa: in caso di errore non fa nulla.
 */
export const refreshPush = async () => {
  try {
    if ((await readPushState()) !== "on") return;
    await callServer("POST", await currentToken());
  } catch {
    // si riproverà alla prossima apertura
  }
};
