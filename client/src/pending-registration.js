const storageKey = "ethioDev.pendingRegistration";

export function readPendingRegistration() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(storageKey) ?? "null");
    if (typeof value?.email !== "string" || !value.email) return null;

    return {
      email: value.email,
      resendAvailableAt:
        typeof value.resendAvailableAt === "number" &&
        Number.isFinite(value.resendAvailableAt)
          ? value.resendAvailableAt
          : 0,
    };
  } catch {
    return null;
  }
}

export function savePendingRegistration(email, resendAfterSeconds) {
  try {
    window.sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        email,
        resendAvailableAt: Date.now() + resendAfterSeconds * 1000,
      }),
    );
  } catch {
    // Verification still works when browser storage is unavailable.
  }
}

export function clearPendingRegistration() {
  try {
    window.sessionStorage.removeItem(storageKey);
  } catch {
    // Ignore storage restrictions; the pending code remains server-side.
  }
}
