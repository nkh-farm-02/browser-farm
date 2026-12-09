import os, asyncio, time
from browser_use import Agent, Browser, ChatOpenAI
async def main():
    llm=ChatOpenAI(model='llama-3.3-70b-versatile', base_url='https://api.groq.com/openai/v1', api_key=os.environ['GROQ_API_KEY'])
    br=Browser(headless=True, chromium_sandbox=False)
    t=time.time()
    ag=Agent(task='Open https://example.com and tell me the main heading text. Then finish.', llm=llm, browser=br)
    h=await ag.run(max_steps=6)
    print('RESULT browser_use final:', h.final_result(), 'steps', len(h.history), round(time.time()-t,1),'s')
asyncio.run(main())
