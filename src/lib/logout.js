// Shared sign-out hand-off between the Navbar and dashboard shell.
//
// Protected-route guards redirect to /login as soon as the shared session
// becomes unauthenticated, which can race a client-side router.push("/") and
// strand the user on the login page after logging out. A full navigation to
// the public home page is deterministic; the confirmation toast is carried
// across that navigation with a one-shot sessionStorage value.

export const LOGOUT_FLASH_KEY = "primedoc:logout-flash";
export const LOGOUT_TOAST_MESSAGE = "Signed out of PrimeDoc";

export function flashLogoutToast(message = LOGOUT_TOAST_MESSAGE) {
  try {
    window.sessionStorage.setItem(LOGOUT_FLASH_KEY, message);
  } catch {
    // Storage can be unavailable in private modes; logout still proceeds.
  }
}

export function consumeLogoutToast() {
  try {
    const message = window.sessionStorage.getItem(LOGOUT_FLASH_KEY);
    if (message) window.sessionStorage.removeItem(LOGOUT_FLASH_KEY);
    return message;
  } catch {
    return null;
  }
}

export function navigateHomeAfterSignOut() {
  window.location.assign(new URL("/", window.location.origin).href);
}
