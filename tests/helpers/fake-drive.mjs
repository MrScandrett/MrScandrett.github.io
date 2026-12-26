import { createHash } from 'node:crypto';

// A stand-in for Google sign-in and Google Drive, for tests. One FakeDrive shared by several browser
// contexts is one person's Drive seen from several devices. It answers the same addresses as Google.
const md5 = (body) => createHash('md5').update(body).digest('hex');
const HEADERS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'Location' };

export class FakeDrive {
  files = new Map(); // id → { id, name, mimeType, appProperties, createdTime, trashed, body }
  tokens = new Map(); // token → account
  calls = [];
  account = 'student-1'; // who Google's window signs in
  full = false;
  down = false;
  #n = 0;

  of(type) { return [...this.files.values()].filter((f) => !f.trashed && f.appProperties?.cosType === type); }
  places() { return JSON.parse(this.of('places')[0].body.toString()); }
  expireAll() { this.tokens.clear(); }

  async attach(context, clientId = 'test-client') {
    await context.route('**/drive-sync/config.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: `export const GOOGLE_CLIENT_ID = ${JSON.stringify(clientId)};` }));
    await context.exposeFunction('fakeGoogleToken', () => { const t = `token-${++this.#n}`; this.tokens.set(t, this.account); return t; });
    await context.route('https://accounts.google.com/gsi/client', (r) => r.fulfill({ contentType: 'text/javascript', body: `
      window.google = { accounts: { oauth2: {
        hasGrantedAllScopes: (reply, scope) => reply.scope === scope,
        initTokenClient: (options) => ({ requestAccessToken: async () => {
          if (!navigator.userActivation.isActive) return options.error_callback({ type: 'popup_failed_to_open' });
          options.callback({ access_token: await window.fakeGoogleToken(), expires_in: 3599, scope: options.scope });
        } }),
      } } };` }));
    await context.route('https://www.googleapis.com/**', (r) => this.#answer(r));
  }

  async #answer(route) {
    const req = route.request();
    const url = new URL(req.url());
    const send = (status, body, headers = {}) => route.fulfill({ status, headers: { ...HEADERS, ...headers }, contentType: Buffer.isBuffer(body) ? 'application/octet-stream' : 'application/json', body: Buffer.isBuffer(body) ? body : JSON.stringify(body) });
    const fail = (status, reason) => send(status, { error: { code: status, errors: [{ reason }] } });
    if (req.method() === 'OPTIONS') return send(200, {});
    if (this.down) return route.abort();
    this.calls.push(`${req.method()} ${url.pathname}`);
    const owner = this.tokens.get((await req.headerValue('authorization') || '').replace('Bearer ', ''));
    if (!owner) return fail(401, 'authError');
    if (url.pathname === '/drive/v3/about') return send(200, { user: { permissionId: owner, emailAddress: `${owner}@example.com` } });

    const upload = url.pathname.startsWith('/upload/');
    const id = url.pathname.match(/\/files\/([^/]+)$/)?.[1];
    if (id) {
      const file = this.files.get(id);
      if (!file || file.owner !== owner) return fail(404, 'notFound');
      if (req.method() === 'GET') return url.searchParams.get('alt') === 'media' ? send(200, file.body) : send(200, { md5Checksum: md5(file.body) });
      if (upload) file.body = req.postDataBuffer();
      else Object.assign(file, req.postDataJSON());
      return send(200, { id });
    }
    if (upload && req.method() === 'PUT') {
      const file = this.files.get(url.searchParams.get('upload_id'));
      if (this.full && file.appProperties.cosType === 'book') return fail(403, 'storageQuotaExceeded');
      file.body = req.postDataBuffer();
      file.size = String(file.body.length);
      file.trashed = false;
      return send(200, { id: file.id });
    }
    if (req.method() === 'POST') {
      const made = `file-${++this.#n}`;
      this.files.set(made, { ...req.postDataJSON(), id: made, owner, createdTime: new Date(1.7e12 + this.#n * 1000).toISOString(), trashed: upload, body: Buffer.alloc(0) });
      return send(200, { id: made }, upload ? { Location: `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${made}` } : {});
    }
    const found = [...this.files.values()].filter((f) => f.owner === owner && !f.trashed && f.appProperties?.cosApp === 'classroomos');
    return send(200, { files: found.map(({ body, owner: _, ...f }) => ({ ...f, md5Checksum: md5(body) })) });
  }
}
