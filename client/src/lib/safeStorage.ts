export function safeGetItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetItem(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function safeRemoveItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function safeSessionGetItem(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSessionSetItem(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Blocked storage: the value simply does not persist.
  }
}

/** False when the browser denies this site either kind of storage, local or session (blocked site data). */
export function canUseSiteStorage(): boolean {
  try {
    localStorage.getItem("");
    sessionStorage.getItem("");
    return true;
  } catch {
    return false;
  }
}
