import time
from playwright.sync_api import sync_playwright
ok=0
with sync_playwright() as p:
    for name in ['chromium','firefox','webkit']:
        t=time.time()
        try:
            b=getattr(p,name).launch(); pg=b.new_page(); pg.goto('https://example.com',timeout=30000); h=(pg.title(), pg.inner_text('body')[:60]); b.close()
            print('RESULT',name,'OK',repr(h),round(time.time()-t,1),'s'); ok+=1
        except Exception as e: print('RESULT',name,'FAIL',str(e)[:150])
print('RESULT total',ok,'of 3')
