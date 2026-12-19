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
    H = lambda: pg.evaluate("[history.length, JSON.stringify(history.state), document.querySelectorAll('.modal').length]")
    # open saved workout detail
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300)
    print('dock order', await pg.eval_on_selector_all('.rv-dock > *','e=>e.map(x=>x.dataset.a)'))
    await pg.screenshot(path='rview.png')
    await pg.click('[data-a=edit]'); await pg.wait_for_timeout(300)
    print('editor', await H())
    await pg.click('[data-a=add]'); await pg.wait_for_timeout(400); print('picker', await H())
    await pg.locator('#pkL [data-info]').first.click(); await pg.wait_for_timeout(400); print('info', await H())
    await pg.go_back(); await pg.wait_for_timeout(400); print('back1', await H(), await pg.is_visible('#pkL'))
    await pg.go_back(); await pg.wait_for_timeout(400); print('back2', await H())
    await pg.go_back(); await pg.wait_for_timeout(400); print('back3', await H(), await pg.evaluate('location.href'))
    # info opened then closed with its own back button, then picker ok
    await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=edit]'); await pg.wait_for_timeout(300)
    await pg.click('[data-a=add]'); await pg.wait_for_timeout(400); await pg.locator('#pkL [data-info]').first.click(); await pg.wait_for_timeout(400)
    await pg.click('.info-back'); await pg.wait_for_timeout(400); print('info x', await H())
    await pg.locator('#pkL .pick').first.click(); await pg.click('#pkOk'); await pg.wait_for_timeout(500); print('after ok', await H())
    # steppers
    v0 = await pg.input_value('.setsIn[data-sets="0"]')
    await pg.click('[data-a=setsUp][data-i="0"]'); await pg.click('[data-a=setsUp][data-i="0"]'); await pg.click('[data-a=setsDn][data-i="0"]')
    print('sets', v0, await pg.input_value('.setsIn[data-sets="0"]'), await pg.evaluate("App.getS().routines[0].items[0].sets"))
    for _ in range(14): await pg.click('[data-a=setsDn][data-i="0"]', force=True)
    print('min', await pg.input_value('.setsIn[data-sets="0"]'), await pg.is_disabled('[data-a=setsDn][data-i="0"]'))
    await pg.screenshot(path='stepper.png')
    print('errors', errs)
asyncio.run(main())
