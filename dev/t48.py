import asyncio, os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script("try{if(!localStorage.getItem('arclog_lang'))localStorage.setItem('arclog_lang','hi');localStorage.setItem('arclog_notour','1')}catch(e){}")  # these checks read Hinglish text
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
    await pg.click('#tSignup'); await pg.fill('#aEmail','z@z.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Abhinav'); await pg.fill('#aAge','26'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876543210'); await pg.click('#aGo'); await pg.wait_for_timeout(1200)
    await pg.click('[data-tab=more]'); await pg.wait_for_timeout(300)
    print('more', await pg.eval_on_selector_all('#view .card .h','e=>e.map(x=>x.textContent)'))
    await pg.screenshot(path='more2.png', full_page=True)
    await pg.click('[data-os=ios]'); await pg.wait_for_timeout(100); print('ios shown', await pg.is_visible('.ins-steps[data-for=ios]'), await pg.is_visible('.ins-steps[data-for=and]'))
    await pg.click('#profBtn'); await pg.wait_for_timeout(300)
    print('profile', await pg.eval_on_selector_all('#view .card .h','e=>e.map(x=>x.textContent)'))
    print('links', await pg.eval_on_selector_all('#view .soc','e=>e.map(x=>x.href)'))
    # toast position
    await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    await pg.evaluate("App.toast('Workout save ho gaya ✓')"); await pg.wait_for_timeout(400)
    await pg.screenshot(path='toast.png')
    print('toast bottom', await pg.evaluate("innerHeight-document.querySelector('.toast').getBoundingClientRect().bottom"))
    # history edit delete
    await pg.evaluate("(()=>{const S=App.getS(),now=Date.now();S.workouts.push({id:'b',name:'New',start:now-60000,end:now,items:[{ex:'x0',sets:[{w:65,r:5,done:true}]}]});App.render()})()")
    await pg.click('[data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('.hist-card'); await pg.wait_for_timeout(300); await pg.click('[data-a=hedit]'); await pg.wait_for_timeout(400)
    await pg.fill('#heN','X'); await pg.dispatch_event('#heN','input')
    await pg.screenshot(path='hedit3.png')
    await pg.click('[data-a=delH]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(600)
    print('after del', await pg.evaluate("[App.getS().workouts.length, App.getS().trash.length, history.state]"), 'modals', await pg.locator('.modal').count())
    await pg.go_back(); await pg.wait_for_timeout(400); print('back after del', await pg.evaluate("history.state"), await pg.locator('.modal').count())
    print('errors', errs)
asyncio.run(main())
