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
    async def tapn(nm):
        await pg.fill('#pkQ', nm); await pg.dispatch_event('#pkQ','input'); await pg.wait_for_timeout(150)
        await pg.locator('#pkL .pick').first.tap(); await pg.wait_for_timeout(150)
    # case A: new plan, cloud refresh while picker open
    await pg.tap('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Back A'); await pg.dispatch_event('#rName','input')
    await pg.tap('[data-a=add]'); await pg.wait_for_timeout(300)
    await tapn('wide grip lat pulldown'); await tapn('chest supported dumbbell row')
    await pg.evaluate("App.setS(JSON.parse(JSON.stringify(App.getS())), true)"); await pg.wait_for_timeout(500)
    print('A modals after refresh', await pg.locator('.modal').count())
    await tapn('seated cable row'); await tapn('cable pullover'); await tapn('deadlift')
    await pg.tap('#pkOk'); await pg.wait_for_timeout(500)
    print('A items', await pg.evaluate("App.getS().routines.find(r=>r.name==='Back A').items.length"), 'modals', await pg.locator('.modal').count())
    await pg.tap('[data-a=done]'); await pg.wait_for_timeout(500)
    # case B: new plan, page reload while picker open
    await pg.go_back(); await pg.wait_for_timeout(400)
    await pg.tap('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Back B'); await pg.dispatch_event('#rName','input')
    await pg.tap('[data-a=add]'); await pg.wait_for_timeout(300)
    await tapn('wide grip lat pulldown'); await tapn('chest supported dumbbell row')
    await pg.reload(); await pg.wait_for_timeout(2000)
    print('B after reload modals', await pg.locator('.modal').count(), 'btn', await pg.text_content('#pkOk') if await pg.locator('#pkOk').count() else None)
    await tapn('seated cable row'); await tapn('cable pullover'); await tapn('deadlift')
    await pg.tap('#pkOk'); await pg.wait_for_timeout(500)
    print('B items', await pg.evaluate("App.getS().routines.find(r=>r.name==='Back B').items.length"), 'modals', await pg.locator('.modal').count())
    # case C: close picker by tapping outside → no resume after reload
    await pg.tap('[data-a=add]'); await pg.wait_for_timeout(300); await tapn('deadlift')
    await pg.mouse.click(200, 30); await pg.wait_for_timeout(400); print('C modal closed', await pg.locator('.modal').count())
    await pg.reload(); await pg.wait_for_timeout(1500); print('C after reload modals', await pg.locator('.modal').count())
    print('errors', errs)
asyncio.run(main())
