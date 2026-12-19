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
    await pg.evaluate("""(()=>{const S=App.getS(), d=86400000, now=Date.now();
      S.workouts.push({id:'a',name:'Old',start:now-20*d,end:now-20*d,items:[{ex:'x0',sets:[{w:60,r:5,done:true}]},{ex:'x6',sets:[{w:null,r:10,done:true}]}]});
      S.workouts.push({id:'b',name:'New',start:now-60000,end:now,items:[{ex:'x0',sets:[{w:65,r:5,done:true}]},{ex:'x6',sets:[{w:null,r:8,done:true}]}]});})()""")
    await pg.evaluate("(()=>{const S=App.getS(); S.routines.unshift({id:'rr1',name:'Push Superset Day',created:Date.now(),items:[{ex:'x0',sets:3,g:'ga'},{ex:'x6',sets:3,g:'ga'},{ex:'x1',sets:2},{ex:'x2',sets:3,g:'gb'},{ex:'x3',sets:3,g:'gb'}]}); App.render();})()")
    await pg.click('[data-tab=history]'); await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='home_col.png')
    st = lambda: pg.evaluate("[history.state && history.state.s, document.querySelectorAll('.modal').length, !!document.querySelector('#rName')]")
    await pg.tap('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Xyz'); await pg.dispatch_event('#rName','input')
    await pg.go_back(); await pg.wait_for_timeout(500); print('back1', await st())
    await pg.go_back(); await pg.wait_for_timeout(500); print('back2', await st())
    await pg.go_back(); await pg.wait_for_timeout(500); print('back3', await st())
    await pg.tap('.modal [data-a=stay]'); await pg.wait_for_timeout(400); print('stay', await st())
    await pg.go_back(); await pg.wait_for_timeout(500); await pg.tap('.modal [data-a=drop]'); await pg.wait_for_timeout(600); print('drop', await st(), await pg.evaluate("App.getS().routines.map(r=>r.name)"))
    # saved workout edit
    await pg.locator('.rcard').first.tap(); await pg.wait_for_timeout(300); await pg.tap('[data-a=edit]'); await pg.wait_for_timeout(300)
    await pg.fill('.setsIn >> nth=0','5'); await pg.dispatch_event('.setsIn >> nth=0','input')
    await pg.go_back(); await pg.wait_for_timeout(500); print('E back1', await st())
    await pg.go_back(); await pg.wait_for_timeout(500); print('E back2', await st())
    await pg.go_back(); await pg.wait_for_timeout(500); await pg.tap('.modal [data-a=save]'); await pg.wait_for_timeout(600); print('E save', await st(), await pg.locator('.rv-name').count())
    await pg.go_back(); await pg.wait_for_timeout(400)
    # search
    if not await pg.locator('#rQ').count(): await pg.click('[data-a=rSearch]'); await pg.wait_for_timeout(300)  # v80: search opens from the 🔍 button
    await pg.fill('#rQ','pullday'); await pg.dispatch_event('#rQ','input'); await pg.wait_for_timeout(200); print('search', await pg.eval_on_selector_all('#rcList .rc-name','e=>e.map(x=>x.textContent)'))
    await pg.fill('#rQ','zzz'); await pg.dispatch_event('#rQ','input'); await pg.wait_for_timeout(200); print('none', await pg.text_content('#rcList'))
    await pg.fill('#rQ',''); await pg.dispatch_event('#rQ','input')
    await pg.screenshot(path='rsearch.png')
    # history month picker
    await pg.tap('[data-tab=history]'); await pg.wait_for_timeout(300); await pg.tap('[data-a=pickM]'); await pg.wait_for_timeout(400)
    await pg.screenshot(path='mpick.png')
    print('future disabled', await pg.locator('.mp-m:disabled').count())
    await pg.locator('.mp-m').nth(0).tap(); await pg.wait_for_timeout(400); print('title', await pg.text_content('.mon-title'))
    await pg.screenshot(path='hist_h.png')
    print('errors', errs)
asyncio.run(main())
