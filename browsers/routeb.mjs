import { chromium } from 'playwright';
import os from 'node:os'; import path from 'node:path';
const dir = path.join(os.homedir(), 'chrome-profile');
const ctx = await chromium.launchPersistentContext(dir, { channel: 'chrome', headless: false, ...(process.env.RELAY_TOKEN ? { proxy: { server: 'http://sg-sgp06.altare.global:25619', username: 'u', password: process.env.RELAY_TOKEN } } : {}), viewport: { width: 1280, height: 800 }, locale: 'en-US', args: ['--no-sandbox'] });
const EMAIL = process.env.EMAIL;
if (process.env.RELAY_TOKEN) { const pg0 = await ctx.newPage(); try { await pg0.goto('https://api.ipify.org', { timeout: 30000 }); console.log('RESULT exit ip via relay', (await pg0.innerText('body')).trim()); } catch (e) { console.log('RESULT relay ip fetch error', String(e).slice(0, 100)); } await pg0.close(); }
const sites = [
 ['sambanova', 'https://cloud.sambanova.ai/apis'],
 ['cohere', 'https://dashboard.cohere.com/welcome/login'],
 ['huggingface', 'https://huggingface.co/login'],
];
for (const [name, url] of sites) {
  const pg = await ctx.newPage();
  try {
    const r = await pg.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await pg.waitForTimeout(6000);
    const t = (await pg.innerText('body').catch(()=>'')).replace(/\s+/g,' ').slice(0,160);
    const em = pg.locator('input[type=email], input[name=email], input[name=username], input[autocomplete=username]').first();
    const hasEmail = (await em.count()) > 0;
    const human = /confirm you are human|not a robot|verify you are human/i.test(t);
    console.log('RESULT', name, 'status', r && r.status(), 'url', pg.url().slice(0,70), 'emailField', hasEmail, 'humanCheckText', human, JSON.stringify(t.slice(0,90)));
    if (hasEmail && !human) {
      await em.fill(EMAIL); await pg.waitForTimeout(500);
      await pg.keyboard.press('Enter'); await pg.waitForTimeout(8000);
      const t2 = (await pg.innerText('body').catch(()=>'')).replace(/\s+/g,' ').slice(0,200);
      console.log('RESULT', name, 'after submit url', pg.url().slice(0,70), JSON.stringify(t2));
    }
  } catch (e) { console.log('RESULT', name, 'error', String(e).slice(0,120)); }
  await pg.close();
}
await ctx.close();
