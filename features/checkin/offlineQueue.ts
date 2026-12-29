/** Scans made without internet wait here until the connection returns. */
export type QueuedScan = { eventId: string; sessionId: string; code: string; mode: string; at: string };
const KEY = "gp-offline-scans";
export const QUEUE_EVENT = "gp:queue";

export function readQueue(): QueuedScan[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
}
export function writeQueue(list: QueuedScan[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {}
  window.dispatchEvent(new Event(QUEUE_EVENT));
}
export const isOffline = (message: string | undefined) => !navigator.onLine || /fetch|network/i.test(message ?? "");
