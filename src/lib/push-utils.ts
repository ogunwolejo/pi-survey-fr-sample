import { api } from "./api-client";

export async function fetchVapidKey(): Promise<string | null> {
  try {
    const res = await api.get<{ vapidPublicKey: string }>("/api/push-subscriptions/vapid-key");
    return res.data.vapidPublicKey ?? null;
  } catch {
    return null;
  }
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!("serviceWorker" in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register("/sw-push.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return registration;
  } catch (err) {
    console.warn("[PushUtils] Service worker registration failed", err);
    return null;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}

export async function subscribeToPush(
  registration: ServiceWorkerRegistration,
  vapidKey: string,
): Promise<PushSubscription | null> {
  try {
    const applicationServerKey = urlBase64ToUint8Array(vapidKey).buffer as ArrayBuffer;
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });

    const json = subscription.toJSON();
    await api.post("/api/push-subscriptions", {
      endpoint: subscription.endpoint,
      p256dh: json.keys?.["p256dh"] ?? "",
      auth: json.keys?.["auth"] ?? "",
      userAgent: navigator.userAgent,
    });

    return subscription;
  } catch (err) {
    console.warn("[PushUtils] Subscribe to push failed", err);
    return null;
  }
}

export async function unsubscribeFromPush(subscription: PushSubscription): Promise<void> {
  try {
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await api.delete("/api/push-subscriptions", { data: { endpoint } });
  } catch (err) {
    console.warn("[PushUtils] Unsubscribe from push failed", err);
  }
}
