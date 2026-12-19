import asyncio, os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); await ctx.add_init_script("try{if(!localStorage.getItem('arclog_lang'))localStorage.setItem('arclog_lang','hi');localStorage.setItem('arclog_notour','1')}catch(e){}")  # these checks read Hinglish text
    async def route(r):
      u=r.request.url
      if 'gstatic.com/firebasejs' in u:
        f={'firebase-app.js':'fb-app.js','firebase-auth.js':'fb-auth.js','firebase-firestore.js':'fb-fs.js'}[u.split('/')[-1]]
        return await r.fulfill(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),f), content_type='text/javascript')
      if u.startswith('http://app.test/'):
        fp=os.path.join(ROOT,u[len('http://app.test/'):].split('?')[0].split('#')[0] or 'index.html')
        if os.path.isdir(fp): fp=os.path.join(fp,'index.html')
        return await (r.fulfill(path=fp) if os.path.exists(fp) else r.fulfill(status=404))
      return await r.fulfill(status=200, body='')
    await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(400)
    await pg.click('#tSignup'); await pg.fill('#aEmail','z@z.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Abhinav'); await pg.fill('#aAge','26'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876543210'); await pg.click('#aGo'); await pg.wait_for_timeout(1600)
    await pg.evaluate("App.getS().workouts.push({id:'w9',name:'Test',start:Date.now()-86400000*1,end:Date.now(),items:[]})"); await pg.click('[data-tab=history]'); await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    async def pick5(where):
        await pg.tap('[data-a=add]'); await pg.wait_for_timeout(400)
        for nm in ['wide grip lat pulldown','chest supported dumbbell row','seated cable row','cable pullover','deadlift']:
            await pg.fill('#pkQ', nm); await pg.dispatch_event('#pkQ','input'); await pg.wait_for_timeout(150)
            await pg.locator('#pkL .pick').first.tap(); await pg.wait_for_timeout(150)
        print(where, 'sel btn', await pg.text_content('#pkOk'), await pg.is_visible('#pkOk'))
        await pg.tap('#pkOk'); await pg.wait_for_timeout(500)
    await pg.locator('.rcard').first.tap(); await pg.wait_for_timeout(300); await pg.tap('[data-a=edit]'); await pg.wait_for_timeout(300)
    n0 = await pg.evaluate("App.getS().routines[0].items.length"); await pick5('editor')
    print('editor items', n0, await pg.evaluate("App.getS().routines[0].items.length"), 'modals', await pg.locator('.modal').count())
    await pg.tap('[data-a=done]'); await pg.wait_for_timeout(400); await pg.tap('[data-a=start]'); await pg.wait_for_timeout(400)
    n1 = await pg.evaluate("App.getS().active.items.length"); await pick5('active')
    print('active items', n1, await pg.evaluate("App.getS().active.items.length"), 'modals', await pg.locator('.modal').count())
    print('errors', errs)
asyncio.run(main())
