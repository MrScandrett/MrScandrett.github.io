import test from "node:test";
import assert from "node:assert/strict";
import { bindToken, forgetToken, token, whoAmI, listFiles } from "../assets/js/drive-sync/google-drive.mjs";

const storage = () => {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: (key) => values.delete(key) };
};
test("Drive tokens are bound to a verified account and browser connection and cannot revive after logout", async (t) => {
  const ls = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const ss = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const realFetch = globalThis.fetch;
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage() });
  Object.defineProperty(globalThis, "sessionStorage", { configurable: true, value: storage() });
  t.after(() => {
    forgetToken();
    if (ls) Object.defineProperty(globalThis, "localStorage", ls); else delete globalThis.localStorage;
    if (ss) Object.defineProperty(globalThis, "sessionStorage", ss); else delete globalThis.sessionStorage;
    globalThis.fetch = realFetch;
  });
  const account = (id, connection) => ({ account: id, connection });
  const activate = (value) => localStorage.setItem("classroomos:drive", JSON.stringify(value));
  const a = account("student-a", "connection-one"), b = account("student-b", "connection-two");
  const auth = { value: "test-token-a", until: Date.now() + 10000 };
  activate(a);
  sessionStorage.setItem("classroomos:drive:token", JSON.stringify(auth)); // old pre-binding format
  assert.equal(token(), "");
  let calls = 0;
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(options.headers.Authorization, "Bearer test-token-a");
    return Response.json(String(url).includes("/about") ? { user: { permissionId: "student-a" } } : { files: [] });
  };
  assert.deepEqual(await whoAmI(auth), { account: "student-a", email: "" });
  assert.equal(token(), ""); // identity lookup doesn't enable sync
  bindToken(auth, a);
  assert.equal(token(), auth.value);
  await listFiles();
  assert.equal(calls, 2);
  activate(b); // another tab signed in as another student
  assert.equal(token(), "");
  await assert.rejects(listFiles(), { code: "signin" });
  assert.equal(calls, 2); // no request can reach the previous student's Drive
  localStorage.removeItem("classroomos:drive");
  assert.equal(token(), "");
  activate(account("student-a", "new-connection")); // sign in again elsewhere
  assert.equal(token(), "");
  assert.throws(() => bindToken({ ...auth, until: Date.now() - 1 }, a), { code: "signin" });
});
