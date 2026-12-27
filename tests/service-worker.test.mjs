import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const TEMPLATE = fs.readFileSync(new URL('../scripts/build/sw-template.js', import.meta.url), 'utf8');

function createHarness({ manifest, deployHash = 'abcd1234', initialCaches = {}, fetchImpl }) {
  const stores = new Map();
  for (const [name, entries] of Object.entries(initialCaches)) {
    stores.set(name, new Map(Object.entries(entries)));
  }

  function makeCache(map) {
    return {
      async match(req) {
        const key = typeof req === 'string' ? req : req.url;
        return map.get(key) || undefined;
      },
      async put(req, res) {
        const key = typeof req === 'string' ? req : req.url;
        map.set(key, res);
      },
      async add(req) {
        const res = await fetchFn(req);
        if (!res.ok) throw new Error('bad status');
        const key = typeof req === 'string' ? req : req.url;
        map.set(key, res);
      },
      async keys() {
        return [...map.keys()].map((url) => ({ url }));
      },
      async delete(req) {
        const key = typeof req === 'string' ? req : req.url;
        return map.delete(key);
      },
    };
  }

  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      return makeCache(stores.get(name));
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
  };

  function makeResponse(body, { status = 200, type = 'basic', headers = {} } = {}) {
    return {
      ok: status >= 200 && status < 300,
      status,
      type,
      headers: new Map(Object.entries(headers)),
      body,
      clone() {
        return makeResponse(body, { status, type, headers });
      },
    };
  }

  const listeners = {};
  let skipped = false;
  let claimed = false;

  const selfObj = {
    location: { origin: 'https://example.test', href: 'https://example.test/sw.js' },
    skipWaiting() { skipped = true; },
    clients: { async claim() { claimed = true; } },
    addEventListener(type, fn) { (listeners[type] ||= []).push(fn); },
  };

  async function fetchFn(req) {
    if (fetchImpl) return fetchImpl(req, makeResponse);
    const url = typeof req === 'string' ? req : req.url;
    return makeResponse(`net:${url}`);
  }

  class MockRequest {
    constructor(input, opts = {}) {
      this.url = new URL(typeof input === 'string' ? input : input.url, selfObj.location.origin).href;
      this.method = opts.method || 'GET';
      this.mode = opts.mode || 'cors';
      this.headers = new Map(Object.entries(opts.headers || {}));
    }
  }

  class MockResponse {
    constructor(body, init = {}) {
      this.body = body;
      this.status = init.status ?? 200;
      this.ok = this.status >= 200 && this.status < 300;
      this.type = 'basic';
      this.headers = new Map(Object.entries(init.headers || {}));
    }
    clone() {
      return new MockResponse(this.body, { status: this.status, headers: Object.fromEntries(this.headers) });
    }
  }

  const code = TEMPLATE
    .replace('__MANIFEST__', JSON.stringify(manifest))
    .replace('__DEPLOY_HASH__', deployHash);

  vm.runInNewContext(code, {
    self: selfObj,
    caches,
    fetch: fetchFn,
    Request: MockRequest,
    Response: MockResponse,
    URL,
  });

  return {
    stores,
    makeResponse,
    didSkip: () => skipped,
    didClaim: () => claimed,
    async dispatch(type, props = {}) {
      const waits = [];
      let responded = null;
      const event = {
        ...props,
        waitUntil(p) { waits.push(Promise.resolve(p)); },
        respondWith(p) { responded = Promise.resolve(p); },
      };
      for (const fn of listeners[type] || []) fn(event);
      await Promise.all(waits);
      return responded ? await responded : undefined;
    },
    makeRequest(url, opts) {
      return new MockRequest(url, opts);
    },
  };
}

test('install precaches homepage and activate cleans stale assets and old page caches', async () => {
  const h = createHarness({
    manifest: { 'assets/js/': { 'app.js': 'new11111' } },
    deployHash: 'dep22222',
    initialCaches: {
      'classroomos-assets-v1': {
        'https://example.test/assets/js/app.js?sw=old00000': { ok: true },
        'https://example.test/assets/js/app.js?sw=new11111': { ok: true },
      },
      'classroomos-pages-old00000': {
        'https://example.test/': { ok: true },
      },
    },
  });

  await h.dispatch('install');
  assert.equal(h.didSkip(), true);
  assert.ok(h.stores.get('classroomos-pages-dep22222')?.has('https://example.test/'));

  await h.dispatch('activate');
  assert.equal(h.didClaim(), true);
  assert.equal(h.stores.has('classroomos-pages-old00000'), false);
  const assets = h.stores.get('classroomos-assets-v1');
  assert.equal(assets.has('https://example.test/assets/js/app.js?sw=old00000'), false);
  assert.equal(assets.has('https://example.test/assets/js/app.js?sw=new11111'), true);
});

test('assets use content-hashed cache-first while HTML navigations use network-first with offline fallback', async () => {
  let offline = false;
  const h = createHarness({
    manifest: { 'assets/js/': { 'app.js': 'hash1234' } },
    deployHash: 'dep11111',
    fetchImpl(req, makeResponse) {
      if (offline) return Promise.reject(new Error('offline'));
      const url = typeof req === 'string' ? req : req.url;
      return Promise.resolve(makeResponse(`live:${url}`));
    },
  });

  await h.dispatch('install');
  await h.dispatch('activate');

  // Asset fetch populates cache, then hits cache even offline.
  const asset1 = await h.dispatch('fetch', { request: h.makeRequest('https://example.test/assets/js/app.js') });
  assert.equal(asset1.body, 'live:https://example.test/assets/js/app.js');

  // Visit a lesson online with ?sw=on -> cached under normalized URL without query.
  const page1 = await h.dispatch('fetch', {
    request: h.makeRequest('https://example.test/lessons/demo.html?sw=on', { mode: 'navigate' }),
  });
  assert.equal(page1.body, 'live:https://example.test/lessons/demo.html?sw=on');

  offline = true;
  const assetOffline = await h.dispatch('fetch', { request: h.makeRequest('https://example.test/assets/js/app.js') });
  assert.equal(assetOffline.body, 'live:https://example.test/assets/js/app.js');

  const visitedOffline = await h.dispatch('fetch', {
    request: h.makeRequest('https://example.test/lessons/demo.html', { mode: 'navigate' }),
  });
  assert.equal(visitedOffline.body, 'live:https://example.test/lessons/demo.html?sw=on');

  // Unvisited HTML page offline falls back to pre-cached homepage.
  const unvisitedOffline = await h.dispatch('fetch', {
    request: h.makeRequest('https://example.test/lessons/unvisited.html', { mode: 'navigate' }),
  });
  assert.equal(unvisitedOffline.body, 'live:https://example.test/');

  // If homepage cache was cleared too, returns clean 503 offline fallback page.
  h.stores.get('classroomos-pages-dep11111').clear();
  const coldOffline = await h.dispatch('fetch', {
    request: h.makeRequest('https://example.test/lessons/unvisited.html', { mode: 'navigate' }),
  });
  assert.equal(coldOffline.status, 503);
  assert.match(coldOffline.body, /You are offline/);
});

test('non-GET, range requests, and cross-origin requests bypass the worker', async () => {
  const h = createHarness({ manifest: { 'assets/js/': { 'app.js': 'hash1234' } } });
  assert.equal(await h.dispatch('fetch', { request: h.makeRequest('https://example.test/assets/js/app.js', { method: 'POST' }) }), undefined);
  assert.equal(await h.dispatch('fetch', { request: h.makeRequest('https://example.test/assets/js/app.js', { headers: { range: 'bytes=0-10' } }) }), undefined);
  assert.equal(await h.dispatch('fetch', { request: h.makeRequest('https://other.example/foo.html', { mode: 'navigate' }) }), undefined);
});

test('My Work preparation is opt-in and reopens project URLs offline without caching private routes', async () => {
  const manifest = {};
  for (const path of fs.readdirSync(new URL('../assets/', import.meta.url), {recursive:true})) {
    const split = path.lastIndexOf('/') + 1;
    (manifest['assets/' + path.slice(0,split)] ||= {})[path.slice(split)] = 'hash';
  }
  const fetched = [];
  let offline = false;
  const h = createHarness({manifest, fetchImpl(req, respond) {
    if (offline) throw Error('offline');
    fetched.push(req.url);
    return respond(req.url);
  }});
  async function send(data) {
    let result;
    await h.dispatch('message', {data, ports:[{postMessage(value){result=value;}}]});
    return result;
  }
  assert.equal(await send('work-check'),false);
  assert.equal(fetched.length,0);
  assert.equal(await send('work-prepare'),true);
  assert.ok(fetched.every(url => !/teacher|\/api\/|\/class\/|\?project/.test(url)));
  offline=true;
  assert.equal(await send('work-check'),true);
  for (const path of ['my-work.html','creative-portfolio.html','lessons/web-design/web-studio.html']) {
    const res=await h.dispatch('fetch',{request:h.makeRequest('/'+path+'?project=private',{mode:'navigate'})});
    assert.equal(res.body,'https://example.test/'+path);
  }
  for(const path of ['js/work-device.mjs','js/drive-sync/hub.mjs','js/web-studio/studio.mjs','js/assignments.mjs']) {
    const res=await h.dispatch('fetch',{request:h.makeRequest('/assets/'+path)});
    assert.equal(res.body,'https://example.test/assets/'+path);
  }
  h.stores.get('classroomos-assets-v1').clear();
  assert.equal(await send('work-check'),false);
  assert.equal(await send('work-prepare'),false);
});
