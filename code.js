import { extractCode, handoff } from "./parse.js";
import { approve } from "./approved.js";

const t = (key, substitutions) => chrome.i18n.getMessage(key, substitutions);
const $ = (id) => document.getElementById(id);

// The hash holds the app redirect URL (mymap://...?code=...&state=...).
let redirect = "";
try {
  redirect = decodeURIComponent(location.hash.slice(1));
} catch {
  // A malformed hash: show "no code".
}
// Keep the code out of the history entry.
history.replaceState(null, "", location.pathname);

const code = extractCode(redirect);
const target = handoff(redirect);

$("title").textContent = t("extName");
$("intro").textContent = t(code ? (target ? "pageIntroHandoff" : "pageIntro") : "pageNoCode");

if (target) {
  // A login that Home Assistant started, for an address not approved yet.
  $("origin").textContent = target.origin;
  $("handoffWarning").textContent = t("handoffWarning");
  const send = async (always) => {
    if (always) await approve(target.origin);
    location.replace(target.url);
  };
  $("sendAlways").textContent = t("sendAlways");
  $("sendAlways").addEventListener("click", () => send(true));
  $("sendOnce").textContent = t("sendOnce");
  $("sendOnce").addEventListener("click", () => send(false));
  $("handoff").hidden = false;
}

if (code) {
  $("code").textContent = code;
  $("code").hidden = false;
  $("hint").textContent = t(target ? "pageHintHandoff" : "pageHint");
  const button = $("copy");
  button.textContent = t("copy");
  button.hidden = false;
  button.addEventListener("click", async () => {
    await navigator.clipboard.writeText(code);
    button.textContent = t("copied");
  });
}
