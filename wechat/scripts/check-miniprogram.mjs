#!/usr/bin/env node
/**
 * Static checks for the Memoir WeChat Mini Program (zero dependencies).
 *
 *   node scripts/check-miniprogram.mjs           # dev: errors fail, release gaps warn
 *   node scripts/check-miniprogram.mjs --release # release: placeholders also fail
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MP = join(ROOT, 'miniprogram');
const RELEASE = process.argv.includes('--release');
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => (RELEASE ? errors : warnings).push(m);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// ---- 1. app.json pages exist ----
let app;
try {
  app = JSON.parse(readFileSync(join(MP, 'app.json'), 'utf8'));
} catch (e) {
  console.error('app.json invalid:', e.message);
  process.exit(1);
}
for (const page of app.pages || []) {
  for (const ext of ['js', 'wxml']) {
    const f = join(MP, page + '.' + ext);
    if (!existsSync(f)) err('missing page file: ' + page + '.' + ext);
  }
  const json = join(MP, page + '.json');
  if (existsSync(json)) {
    try { JSON.parse(readFileSync(json, 'utf8')); } catch (e) { err('invalid JSON: ' + relative(ROOT, json)); }
  }
}
for (const tab of (app.tabBar && app.tabBar.list) || []) {
  if (!(app.pages || []).includes(tab.pagePath)) err('tabBar page not in pages: ' + tab.pagePath);
}

// ---- 2. all JSON parses ----
const files = walk(MP);
for (const f of files.filter((x) => extname(x) === '.json')) {
  try { JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err('invalid JSON: ' + relative(ROOT, f) + ' (' + e.message + ')'); }
}

// ---- 3. JS syntax ----
for (const f of files.filter((x) => extname(x) === '.js')) {
  const res = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' });
  if (res.status !== 0) err('JS syntax: ' + relative(ROOT, f) + ' ' + (res.stderr || '').split('\n')[0]);
}

// ---- 4. WXML tag balance ----
const VOID = new Set(['image', 'input', 'icon', 'progress', 'checkbox', 'radio', 'slider', 'switch']);
for (const f of files.filter((x) => extname(x) === '.wxml')) {
  const text = readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const stack = [];
  for (const m of text.matchAll(/<\/?([a-zA-Z-]+)([^>]*)>/g)) {
    const closing = m[0].startsWith('</');
    const name = m[1];
    const selfClose = /\/\s*$/.test(m[2]) || VOID.has(name);
    if (closing) {
      const top = stack.pop();
      if (top !== name) { err(`WXML mismatch in ${relative(ROOT, f)}: expected </${top}> got </${name}>`); break; }
    } else if (!selfClose) {
      stack.push(name);
    }
  }
  if (stack.length) err(`WXML unclosed <${stack.join('>, <')}> in ${relative(ROOT, f)}`);
}

// ---- 5. WXSS brace balance ----
for (const f of files.filter((x) => extname(x) === '.wxss')) {
  const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const open = (text.match(/\{/g) || []).length;
  const close = (text.match(/\}/g) || []).length;
  if (open !== close) err(`WXSS braces ${open}/${close}: ${relative(ROOT, f)}`);
}

// ---- 6. secrets / release placeholders ----
const SECRET_PATTERNS = [/BEGIN (RSA |EC )?PRIVATE KEY/, /sk-[a-zA-Z0-9]{20,}/, /ghp_[a-zA-Z0-9]{20,}/];
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const re of SECRET_PATTERNS) if (re.test(text)) err('possible secret in ' + relative(ROOT, f) + ' (' + re + ')');
}
const config = readFileSync(join(MP, 'config.js'), 'utf8');
if (config.includes('your-domain.example.com')) warn('[RELEASE] API_BASE is still the placeholder (miniprogram/config.js)');
if (config.includes('http://')) err('API_BASE must use HTTPS (WeChat request domain requirement)');
const project = JSON.parse(readFileSync(join(ROOT, 'project.config.json'), 'utf8'));
if (project.appid === 'touristappid') warn('[RELEASE] project.config.json appid is touristappid - set the real AppID for upload');

// ---- report ----
console.log(`checked ${files.length} files under miniprogram/`);
for (const w of warnings) console.log('  ! ' + w);
for (const e of errors) console.log('  x ' + e);
if (errors.length) { console.log(`\nFAILED: ${errors.length} error(s)`); process.exit(1); }
console.log(`\nOK: 0 errors${warnings.length ? `, ${warnings.length} warning(s)` : ''}`);
