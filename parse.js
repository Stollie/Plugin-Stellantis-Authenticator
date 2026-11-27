// Redirect schemes of the Stellantis mobile apps (client/psa/configs.json upstream):
// Peugeot, Citroën, DS, Opel, Vauxhall.
const REDIRECT = /^(mymap|mymacsdk|mymdssdk|mymopsdk|mymvxsdk):\/\/oauth2redirect\/[^?#]*\?(.*)$/;
// Kept percent-encoded on purpose: the integration puts the code into a query
// string as pasted (utils.extract_oauth_code upstream).
const CODE = /^[A-Za-z0-9._~%-]{8,4096}$/;
// The state that Home Assistant puts in the login link is a JWT.
const STATE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
// The Home Assistant view that takes the code (oauth_extension.py upstream).
export const CALLBACK_PATH = "/api/stellantis_vehicles/oauth_callback";

/** The value of a query parameter in a Stellantis app redirect URL, or null. */
function param(url, name) {
  const m = REDIRECT.exec(url || "");
  if (!m) return null;
  for (const part of m[2].split(/[&#]/)) {
    if (part.startsWith(name + "=")) return part.slice(name.length + 1);
  }
  return null;
}

/** The OAuth code from a Stellantis app redirect URL, or null for anything else. */
export function extractCode(url) {
  const code = param(url, "code");
  return code !== null && CODE.test(code) ? code : null;
}

/** The JWT state from a Stellantis app redirect URL, or null. */
export function extractState(url) {
  const state = param(url, "state");
  return state !== null && state.length <= 4096 && STATE.test(state) ? state : null;
}

/** The payload of a JWT, without checking the signature (Home Assistant does that). */
function jwtPayload(jwt) {
  try {
    let base64 = jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    base64 += "=".repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(atob(base64));
    return payload && typeof payload === "object" ? payload : null;
  } catch {
    return null;
  }
}

/**
 * Where to send the code, for a login that Home Assistant started with the
 * browser extension option: { origin, url } with the Home Assistant callback
 * URL from the state, plus the code and the state. Null for a manual-mode login.
 *
 * Anyone can put any address in a state, so the caller must only send the
 * code to an origin that the user approved.
 */
export function handoff(url) {
  const code = extractCode(url);
  const state = extractState(url);
  if (!code || !state) return null;
  const payload = jwtPayload(state);
  if (!payload || typeof payload.redirect !== "string") return null;
  let target;
  try {
    target = new URL(payload.redirect);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(target.protocol) || target.pathname !== CALLBACK_PATH
      || target.search || target.hash || target.username || target.password) {
    return null;
  }
  target.searchParams.set("code", code);
  target.searchParams.set("state", state);
  return { origin: target.origin, url: target.href };
}
