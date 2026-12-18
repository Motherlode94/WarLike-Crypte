// The security policy of the site, and what the pages must respect for it to hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const pages = ["index.html"];
const policy = read('_headers').match(/Content-Security-Policy: (.+)/)[1];
const directive = name => policy.match(new RegExp(`(?:^|; )${name} ([^;]+)`))?.[1] ?? null;

test('the policy only runs scripts served by this site', () => {
  assert.equal(directive('default-src'), "'none'");
  assert.doesNotMatch(directive('script-src'), /unsafe|https?:|\*/);
  assert.equal(directive('object-src'), "'none'");
});

test('no page writes a handler in its HTML, and a script written in a page is allowed by its hash only', () => {
  for (const page of pages) {
    const html = read(page);
    assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/, page);
    for (const [, body] of html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([^]*?)<\/script>/g)) {
      const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`;
      assert.ok(directive('script-src').includes(hash), `${page}: a script written in the page is not allowed by the policy. Move it to a file, or add ${hash} to _headers.`);
    }
  }
});

test('no page loads a script or a stylesheet from another site', () => {
  for (const page of pages) assert.doesNotMatch(read(page), /<(script|link)[^>]+(src|href)=["']https?:/, page);
});

test('the vault cannot talk to any server: no network call in the code, none allowed by the policy', () => {
  assert.equal(directive('connect-src'), "'none'");
  assert.equal(directive('form-action'), "'none'");
  assert.equal(directive('frame-ancestors'), "'none'");
  for (const file of ['app.js', 'vault-tools.js']) assert.doesNotMatch(read(file), /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/, file);
});

test('the key derivation and cipher announced in the README are the ones in the code', () => {
  const app = read('app.js');
  assert.match(app, /PBKDF2/);
  assert.match(app, /600[_]?000/);
  assert.match(app, /AES-GCM/);
});

test('the version is declared', () => {
  assert.match(JSON.parse(read('package.json')).version, /^\d+\.\d+\.\d+$/);
});
