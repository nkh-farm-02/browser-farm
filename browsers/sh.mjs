import { Stagehand } from '@browserbasehq/stagehand';
const t = Date.now();
const sh = new Stagehand({ env: 'LOCAL', model: { modelName: 'groq/llama-3.3-70b-versatile', apiKey: process.env.GROQ_API_KEY }, localBrowserLaunchOptions: { headless: true, args: ['--no-sandbox'] }, verbose: 1 });
await sh.init();
const page = sh.context?.pages?.()[0] ?? sh.page;
await page.goto('https://example.com');
const r = await sh.extract('the main heading text of the page');
console.log('RESULT stagehand extract:', JSON.stringify(r), Math.round((Date.now() - t) / 1000), 's');
await sh.close();
