#!/usr/bin/env node
/**
 * Upload (or preview) the Mini Program with miniprogram-ci.
 *
 * Required env for upload:
 *   WECHAT_APPID         Mini Program AppID
 *   WECHAT_PRIVATE_KEY   path to the upload private key (from 微信公众平台)
 *   WECHAT_VERSION       version, e.g. 0.1.0
 *   WECHAT_DESC          release note
 *
 *   node scripts/upload.mjs            # upload a new version
 *   node scripts/upload.mjs --preview  # preview QR code -> preview.jpg
 */
import { existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const PREVIEW = process.argv.includes('--preview');
const appid = process.env.WECHAT_APPID;
const keyPath = process.env.WECHAT_PRIVATE_KEY;
const version = process.env.WECHAT_VERSION || '0.1.0';
const desc = process.env.WECHAT_DESC || 'Memoir mini program';

if (!appid || !keyPath || !existsSync(keyPath)) {
  console.error('WECHAT_APPID and WECHAT_PRIVATE_KEY (existing file) are required.');
  console.error('This is the expected state until the AppID and upload key are provided.');
  process.exit(2);
}

const { default: ci } = await import('miniprogram-ci');
const project = new ci.Project({
  appid,
  type: 'miniProgram',
  projectPath: resolve(import.meta.dirname, '..'),
  privateKeyPath: keyPath,
  ignores: ['node_modules/**/*', 'scripts/**/*'],
});

const setting = { es6: true, es7: true, minify: true, autoPrefixWXSS: true };

if (PREVIEW) {
  const result = await ci.preview({ project, desc: desc + ' (preview)', setting, qrcodeFormat: 'image', qrcodeOutputDest: 'preview.jpg' });
  console.log('preview written to wechat/preview.jpg', result && result.subPackageInfo ? '' : '');
} else {
  await ci.upload({ project, version, desc, setting, onProgressUpdate: (p) => console.log(p) });
  console.log(`uploaded ${version} - now submit for review in 微信公众平台`);
}
