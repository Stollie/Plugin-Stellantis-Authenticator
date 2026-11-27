import { extractCode, handoff } from "./parse.js";
import { isApproved } from "./approved.js";

// Same hosts as host_permissions: the official Stellantis login pages.
const filter = {
  urls: [
    "https://idpcvs.peugeot.com/*",
    "https://idpcvs.citroen.com/*",
    "https://idpcvs.driveds.com/*",
    "https://idpcvs.opel.com/*",
    "https://idpcvs.vauxhall.co.uk/*",
  ],
};

const handled = new Set(); // requestIds; both listeners can fire for one redirect

async function show(details, url) {
  if (!extractCode(url) || details.tabId < 0 || handled.has(details.requestId)) return;
  handled.add(details.requestId);

  // A login that Home Assistant started (browser extension option): send the
  // code straight to a Home Assistant address that the user approved.
  const target = handoff(url);
  if (target && (await isApproved(target.origin))) {
    chrome.tabs.update(details.tabId, { url: target.url });
    return;
  }

  // Otherwise the code page. It shows the code and, for a new Home Assistant
  // address, asks to approve it. It parses the redirect URL again itself.
  chrome.tabs.update(details.tabId, { url: chrome.runtime.getURL("code.html#" + encodeURIComponent(url)) });
}

chrome.webRequest.onBeforeRedirect.addListener((d) => show(d, d.redirectUrl), filter);

// Fallback when the browser drops the redirect to an unknown scheme before onBeforeRedirect.
chrome.webRequest.onHeadersReceived.addListener(
  (d) => {
    const location = d.responseHeaders?.find((h) => h.name.toLowerCase() === "location");
    if (location) show(d, location.value);
  },
  filter,
  ["responseHeaders"],
);
