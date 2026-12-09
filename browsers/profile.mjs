import { chromium } from 'playwright';
import os from 'node:os'; import path from 'node:path';
const dir = path.join(os.homedir(), 'chrome-profile');
const ctx = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: false, viewport: { width: 1280, height: 800 }, locale: 'en-US', args: ['--no-sandbox'] });
const pg = ctx.pages()[0] || await ctx.newPage();
const urls = ['https://example.com', 'https://cloud.cerebras.ai/', 'https://cloud.sambanova.ai/', 'https://huggingface.co/join', 'https://dashboard.cohere.com/welcome/register', 'https://github.com/signup'];
let ok = 0;
for (const u of urls) {
  const t = Date.now();
  try {
    const r = await pg.goto(u, { timeout: 30000, waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4000);
    const title = (await pg.title()).slice(0, 50); const body = (await pg.innerText('body').catch(() => '')).slice(0, 4000).toLowerCase();
    const blocked = /access is temporarily restricted|access denied|unusual activity|attention required|verify you are human/.test(body);
    const hasInput = (await pg.locator('input').count()) > 0; const rc = pg.frames().some((f) => f.url().includes('recaptcha'));
    console.log('RESULT', u, 'status', r?.status(), 'title', JSON.stringify(title), 'inputs', hasInput, 'recaptcha_frame', rc, 'blocked', blocked, Math.round((Date.now() - t) / 1000) + 's');
    if (r?.status() < 400 && !blocked) ok++;
  } catch (e) { console.log('RESULT', u, 'FAIL', e.message.slice(0, 80)); }
}
console.log('RESULT total loaded', ok, 'of', urls.length);
await ctx.close();
