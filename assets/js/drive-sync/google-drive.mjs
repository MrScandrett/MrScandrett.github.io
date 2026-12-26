// Google sign-in and the few Google Drive calls the site needs.
// The permission asked for (drive.file) only reaches files this site made, never the rest of a Drive.

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const FILES = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const TOKEN_KEY = "classroomos:drive:token"; // sessionStorage: gone when the tab closes
const FOLDER = "application/vnd.google-apps.folder";

export class DriveError extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

/* ── Signing in ─────────────────────────────────────── */

// A tab's access token must be bound to the exact account and connection remembered
// by this browser. If another tab signs out or switches accounts, stale tokens stop working.
const ACCOUNT_KEY = "classroomos:drive";
let memoryToken = null;
function activeAccount() {
  try { return JSON.parse(localStorage.getItem(ACCOUNT_KEY)); } catch { return null; }
}
function sessionRecord() {
  if (memoryToken) return memoryToken;
  try { return JSON.parse(sessionStorage.getItem(TOKEN_KEY)); } catch { return null; }
}
export function token(account = activeAccount()) {
  const saved = sessionRecord();
  return account?.account && account?.connection && saved?.account === account.account &&
    saved.connection === account.connection && saved.until > Date.now() && typeof saved.value === "string" ? saved.value : "";
}
export function forgetToken() {
  memoryToken = null;
  try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ }
}
/** Only called after Google's account ID has been verified using this fresh token. */
export function bindToken(auth, account) {
  if (!auth?.value || !(auth.until > Date.now()) || !account?.account || !account?.connection) throw new DriveError("signin");
  const saved = { ...auth, account: account.account, connection: account.connection };
  memoryToken = saved;
  try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(saved)); } catch { /* memory lasts only for this page */ }
}

let loading = null;
/** Load Google's sign-in code ahead of the click: Safari only lets a click itself open the window. */
export function loadGoogle() {
  return (loading ||= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = resolve;
    s.onerror = () => { loading = null; s.remove(); reject(new DriveError("offline")); };
    document.head.append(s);
  }));
}
/** Call straight from a click, after loadGoogle() has finished. */
export function signIn(clientId, email) {
  forgetToken();
  return new Promise((resolve, reject) => {
    const oauth = globalThis.google?.accounts?.oauth2;
    if (!oauth) return reject(new DriveError("offline"));
    oauth.initTokenClient({
      client_id: clientId, scope: SCOPE, login_hint: email || undefined,
      callback: (reply) => {
        if (reply.error || !reply.access_token) return reject(new DriveError(reply.error === "access_denied" ? "cancelled" : "blocked", reply.error));
        if (!oauth.hasGrantedAllScopes(reply, SCOPE)) return reject(new DriveError("permission"));
        const saved = { value: reply.access_token, until: Date.now() + (Number(reply.expires_in) - 60) * 1000 };
        // Do not make this token available for project sync before whoAmI verifies its owner.
        resolve(saved);
      },
      error_callback: (err) => reject(new DriveError(err?.type === "popup_failed_to_open" ? "popup" : "cancelled", err?.type)),
    }).requestAccessToken({ prompt: "" });
  });
}

/* ── Drive ──────────────────────────────────────────── */

async function call(url, options = {}, freshAuth = null) {
  const key = freshAuth?.until > Date.now() ? freshAuth.value : token();
  if (!key) throw new DriveError("signin");
  let res;
  try {
    res = await fetch(url, { ...options, headers: { ...options.headers, Authorization: `Bearer ${key}` } });
  } catch { throw new DriveError("offline"); }
  if (res.ok) return res;
  const detail = await res.json().catch(() => null);
  const reason = detail?.error?.errors?.[0]?.reason || "";
  if (res.status === 401) { forgetToken(); throw new DriveError("signin"); }
  if (reason === "storageQuotaExceeded") throw new DriveError("full");
  if (res.status === 404) throw new DriveError("missing");
  throw new DriveError("drive", `${res.status} ${reason}`);
}
const json = (body) => ({ headers: { "Content-Type": "application/json; charset=UTF-8" }, body: JSON.stringify(body) });

export async function whoAmI(freshAuth) {
  if (!freshAuth?.value || !(freshAuth.until > Date.now())) throw new DriveError("signin");
  const { user } = await (await call("https://www.googleapis.com/drive/v3/about?fields=user(permissionId,emailAddress)", {}, freshAuth)).json();
  if (!user?.permissionId) throw new DriveError("drive", "no account id");
  return { account: user.permissionId, email: user.emailAddress || "" };
}

/** Everything this site keeps in the Drive, oldest first. `cos` marks what each file is. */
export async function listFiles() {
  const files = [];
  let pageToken = "";
  do {
    const query = new URLSearchParams({
      q: "trashed = false and appProperties has { key='cosApp' and value='classroomos' }",
      fields: "nextPageToken,files(id,name,size,md5Checksum,createdTime,appProperties)", pageSize: "1000", spaces: "drive",
    });
    if (pageToken) query.set("pageToken", pageToken);
    const page = await (await call(`${FILES}?${query}`)).json();
    files.push(...(page.files || []));
    pageToken = page.nextPageToken || "";
  } while (pageToken);
  // Two devices can each make the folder at the same moment; everyone then settles on the oldest.
  files.sort((a, b) => (a.createdTime + a.id < b.createdTime + b.id ? -1 : 1));
  const is = (type) => files.filter((f) => f.appProperties?.cosType === type);
  return {
    folder: is("folder")[0]?.id || "", states: is("places").map((f) => f.id), books: is("book"),
    workFolder: is("work-folder")[0]?.id || "", tools: is("tool"), packs: is("pack"), copies: is("copy"),
  };
}
export async function makeFolder(name = "ClassroomOS", type = "folder", parent = "") {
  const body = { name, mimeType: FOLDER, ...(parent ? { parents: [parent] } : {}), appProperties: { cosApp: "classroomos", cosType: type } };
  return (await (await call(`${FILES}?fields=id`, { method: "POST", ...json(body) })).json()).id;
}
/** Google's resumable upload: describe the file, then send it to the address that comes back. */
export async function addFile({ folder, name, blob, type, properties }) {
  const start = await call(`${UPLOAD}?uploadType=resumable&fields=id`, {
    method: "POST", ...json({ name, mimeType: blob.type, parents: [folder], appProperties: { cosApp: "classroomos", cosType: type, ...properties } }),
  });
  const address = start.headers.get("Location");
  if (!address || new URL(address).hostname !== "www.googleapis.com") throw new DriveError("drive", "no upload address");
  return (await (await call(address, { method: "PUT", headers: { "Content-Type": blob.type }, body: blob })).json()).id;
}
export const replaceFile = (id, blob) => call(`${UPLOAD}/${encodeURIComponent(id)}?uploadType=media&fields=id`, { method: "PATCH", headers: { "Content-Type": blob.type }, body: blob });
export const readFile = async (id) => (await call(`${FILES}/${encodeURIComponent(id)}?alt=media`)).blob();
/** A fingerprint of what is in a file now, to notice another device's save. */
export const contentsOf = async (id) => (await (await call(`${FILES}/${encodeURIComponent(id)}?fields=md5Checksum`)).json()).md5Checksum;
export const trashFile = (id) => call(`${FILES}/${encodeURIComponent(id)}?fields=id`, { method: "PATCH", ...json({ trashed: true }) });
