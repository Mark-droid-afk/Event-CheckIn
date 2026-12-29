/** How long a person may be away before GatePass signs them out. Chosen per device. */
export const IDLE_CHOICES = [15, 20, 30];
const CHOICE = "gp-idle-minutes";
export const ACTIVE_EVENT = "gp:active";

export function idleMinutes() {
  try {
    const n = Number(localStorage.getItem(CHOICE));
    return IDLE_CHOICES.includes(n) ? n : 15;
  } catch {
    return 15;
  }
}
export function setIdleMinutes(n: number) {
  try {
    localStorage.setItem(CHOICE, String(n));
  } catch {}
}
