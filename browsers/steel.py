import time, requests
from playwright.sync_api import sync_playwright
t=time.time()
print('RESULT steel health', requests.get('http://localhost:3000/v1/health',timeout=10).status_code)
with sync_playwright() as p:
    b=p.chromium.connect_over_cdp('ws://localhost:3000')
    c=b.contexts[0] if b.contexts else b.new_context(); pg=c.pages[0] if c.pages else c.new_page()
    pg.goto('https://example.com',timeout=30000); print('RESULT steel page h1', repr((pg.title(), pg.inner_text('body')[:60])), round(time.time()-t,1),'s'); b.close()
