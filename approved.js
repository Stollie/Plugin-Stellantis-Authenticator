// Home Assistant addresses (origins) that the user approved to receive codes.
// Kept in local extension storage; nothing else is stored.

const KEY = "approvedOrigins";

export async function getApproved() {
  const { [KEY]: origins } = await chrome.storage.local.get(KEY);
  return Array.isArray(origins) ? origins : [];
}

export async function isApproved(origin) {
  return (await getApproved()).includes(origin);
}

export async function approve(origin) {
  const origins = await getApproved();
  if (!origins.includes(origin)) {
    await chrome.storage.local.set({ [KEY]: [...origins, origin] });
  }
}

export async function forget(origin) {
  const origins = await getApproved();
  await chrome.storage.local.set({ [KEY]: origins.filter((o) => o !== origin) });
}
