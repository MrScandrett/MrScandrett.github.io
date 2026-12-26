// The desktop app (software/pcb-maker-studio) is made from the lesson page. This fails when a lesson change would break it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildApp } from '../software/pcb-maker-studio/tools/build-app.mjs';

test('the desktop page is whole: every part the studio asks for, and nothing from the website', async () => {
  const out = await mkdtemp(path.join(tmpdir(), 'pcb-app-'));
  try {
    const scripts = await buildApp(out);
    const html = await readFile(path.join(out, 'index.html'), 'utf8');
    for (const file of scripts) await access(path.join(out, file));
    for (const needed of ['pcb-maker-3d.mjs', 'pcb-maker-shell.mjs', 'three-bundle.min.js']) assert.ok(scripts.some((s) => s.endsWith(needed)), needed);

    assert.doesNotMatch(html, /https?:|\.\.\/|data-web-only|<img|<iframe/);
    for (const [, file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) await access(path.join(out, file));

    const host = await readFile(path.join(out, 'software/pcb-maker-studio/app/host.js'), 'utf8');
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    for (const [, id] of host.matchAll(/(?:press|getElementById)\('([^']+)'\)/g)) assert.ok(ids.has(id), `host.js uses #${id}`);
    for (const tab of ['board', 'inspect', 'drc', 'mfg', 'shell']) assert.ok(ids.has(`pcb-tab-${tab}`), tab);
  } finally {
    await rm(out, { recursive: true, force: true });
  }
});

test('every menu item in the Mac app has a command behind it', async () => {
  const menus = await readFile('software/pcb-maker-studio/mac/AppDelegate.swift', 'utf8');
  const host = await readFile('software/pcb-maker-studio/app/host.js', 'utf8');
  const known = new Set([...host.matchAll(/^ {2}(\w+)(?::|\()/gm)].map((m) => m[1]));
  for (const [, id] of menus.matchAll(/command[^\n]*value: "([\w-]+)"/g)) assert.ok(known.has(id), id);
});
