/**
 * App params - supports standalone and Base44 mode.
 * Base44 mode: set VITE_BASE44_APP_ID (and optionally VITE_BASE44_APP_BASE_URL, VITE_BASE44_ACCESS_TOKEN).
 */
const isNode = typeof window === "undefined";
const storage = isNode ? { getItem: () => null, setItem: () => {} } : window.localStorage;

const appId = import.meta.env?.VITE_BASE44_APP_ID || "kliq365";
const baseUrl = import.meta.env?.VITE_BASE44_APP_BASE_URL || (typeof window !== "undefined" ? window.location.origin : "");
const token = storage.getItem("auth_token") || import.meta.env?.VITE_BASE44_ACCESS_TOKEN || null;

/** True when Base44 env vars are configured */
export const isBase44Mode = !!(import.meta.env?.VITE_BASE44_APP_ID);

export const appParams = {
  appId,
  token,
  appBaseUrl: baseUrl,
  fromUrl: typeof window !== "undefined" ? window.location.href : "",
  functionsVersion: import.meta.env?.VITE_BASE44_FUNCTIONS_VERSION || null,
  isBase44Mode,
};
