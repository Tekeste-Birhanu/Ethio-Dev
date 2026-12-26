import { useSyncExternalStore } from "react";

const mobileQuery = "(max-width: 600px)";
function subscribeToMobile(callback) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}
export function useMobileActionSheet() {
  return useSyncExternalStore(subscribeToMobile, () => window.matchMedia(mobileQuery).matches, () => false);
}

