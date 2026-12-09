import { chromium } from 'playwright';
const proxy = process.env.PROXY ? { server: process.env.PROXY } : undefined;
const br = await chromium.launch({ channel: 'chrome', headless: false, proxy, args: ['--no-sandbox'] });
const ctx = await br.newContext({ locale: 'en-US', viewport: { width: 1280, height: 800 } });
const sites = [['ip', 'https://www.cloudflare.com/cdn-cgi/trace'], ['cerebras', 'https://cloud.cerebras.ai/'], ['sambanova', 'https://cloud.sambanova.ai/'], ['cohere', 'https://dashboard.cohere.com/welcome/login'], ['huggingface', 'https://huggingface.co/join'], ['github', 'https://github.com/signup']];
for (const [n, u] of sites) {
  const pg = await ctx.newPage();
  try {
    const r = await pg.goto(u, { waitUntil: 'domcontentloaded', timeout: 30000 }); await pg.waitForTimeout(6000);
    const t = (await pg.innerText('body').catch(() => '')).replace(/\s+/g, ' ');
    const hum = /confirm you are human|not a robot|verify you are human|access is temporarily restricted|blocked/i.test(t);
    const em = await pg.locator('input[type=email], input[name=email], input[name=username]').count();
    console.log('RESULT', n, 'status', r && r.status(), 'inputs', em, 'humanOrBlockText', hum, JSON.stringify(n === 'ip' ? t.slice(0, 160) : t.slice(0, 70)));
  } catch (e) { console.log('RESULT', n, 'error', String(e).slice(0, 90)); }
  await pg.close();
}
await br.close();
