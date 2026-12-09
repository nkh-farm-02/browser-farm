import { chromium } from 'playwright';
import os from 'node:os'; import path from 'node:path';
const dir = path.join(os.homedir(), 'chrome-profile');
const ctx = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: false, viewport: { width: 1280, height: 800 }, locale: 'en-US', args: ['--no-sandbox'] });
const pg = ctx.pages()[0] || await ctx.newPage();
const link = process.env.LINK || '';
if (!link) {
  await pg.goto('https://cloud.cerebras.ai/', { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(5000);
  const em = pg.locator('input[type=email], input[name=email], input[placeholder*=mail i]').first();
  console.log('RESULT email input found', (await em.count()) > 0);
  await em.fill(process.env.EMAIL); await pg.waitForTimeout(500);
  await pg.getByRole('button', { name: /continue with email|continue|sign in|submit/i }).first().click(); await pg.waitForTimeout(8000);
  const body = (await pg.innerText('body')).replace(/\s+/g, ' ').slice(0, 400);
  console.log('RESULT after submit url', pg.url(), 'text', JSON.stringify(body));
} else {
  await pg.goto(link, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(8000);
  console.log('RESULT after link url', pg.url(), 'text', JSON.stringify((await pg.innerText('body')).replace(/\s+/g, ' ').slice(0, 300)));
}
await ctx.close();
