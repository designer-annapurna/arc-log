# v91: PT form goal → train → level (hybrid asks gym + running), exercise name opens how-to, new info sheets + tips,
# one example workout for a new user, back on a running workout asks (CloseWatcher / history), swipe Delete after a long hold,
# picker asks before dropping picked exercises, first-login tour + More → tour
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def signup(pg, mail, phone, url='http://app.test/index.html'):
  await pg.goto(url); await pg.wait_for_timeout(300)
  await pg.click('#tSignup'); await pg.fill('#aEmail',mail); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone',phone); await pg.click('#aGo'); await pg.wait_for_timeout(3200)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    # 8 tour on first login
    await signup(pg,'v91@x.com','9876500091','http://app.test/index.html?tour=1')
    print('8 tour open', await pg.locator('#tour').count(), await pg.inner_text('.tour-t'))
    await pg.screenshot(path=OUT+'/v91-8a-tour.png')
    seen=[]
    for k in range(20):
      if not await pg.locator('#tour').count(): break
      t=await pg.inner_text('.tour-t'); c=await pg.evaluate("document.getElementById('tour').classList.contains('center')"); seen.append(t+('' if c else '*'))
      if k in (1,4,5,7): await pg.screenshot(path=OUT+f'/v91-8-tour{k}.png')
      nb=pg.locator('#tour [data-t=next], #tour [data-t=done]'); await nb.click(); await pg.wait_for_timeout(450)
    print('8b steps', ' | '.join(seen)); print('8c after', await pg.locator('#tour').count(), await pg.evaluate("document.querySelector('#tabs [aria-current]').dataset.tab"), await pg.evaluate("!!App.getS().settings.tourSeen"))
    # 4 one example workout
    print('4 routines', await pg.evaluate("App.getS().routines.map(r=>r.name+':'+r.items.length)"))
    await pg.screenshot(path=OUT+'/v91-4-home.png', full_page=True)
    # More → tour again, Skip
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(300); await pg.click('[data-a=tour]'); await pg.wait_for_timeout(400)
    print('8d replay', await pg.locator('#tour').count()); await pg.click('#tour [data-t=skip]'); await pg.wait_for_timeout(400)
    print('8e skipped', await pg.locator('#tour').count(), await pg.evaluate("document.querySelector('#tabs [aria-current]').dataset.tab"))
    # 2 name opens how-to (plan view, running workout)
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(400)
    await pg.locator('.exn').first.click(); await pg.wait_for_timeout(400)
    print('2 name→how-to (plan)', await pg.locator('.modal .info-title').inner_text() if await pg.locator('.modal .info-title').count() else None)
    await pg.screenshot(path=OUT+'/v91-2-howto.png', full_page=True)
    await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.locator('.rcard [data-a=startR]').first.click(); await pg.wait_for_timeout(600)
    await pg.locator('.ex .exn').first.click(); await pg.wait_for_timeout(400)
    print('2b name→how-to (running)', await pg.locator('.modal .info-title').inner_text() if await pg.locator('.modal .info-title').count() else None)
    await pg.go_back(); await pg.wait_for_timeout(300)
    print('3 tips', await pg.locator('.wk-hint .tip').count()); await pg.screenshot(path=OUT+'/v91-3-active.png')
    # 3 info sheets
    await pg.click('[data-hd=val][data-i="0"]'); await pg.wait_for_timeout(400)
    print('3b reps sheet', (await pg.inner_text('.modal .is-sheet')).replace('\n',' / ')[:160], '| lit col', await pg.inner_text('.modal .is-c.on small'))
    await pg.screenshot(path=OUT+'/v91-3-reps.png'); await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    await pg.click('[data-hd=ck][data-i="0"]'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+'/v91-3-ck.png'); await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    # 5 back on running workout → sheet, never leaves (history path)
    await pg.go_back(); await pg.wait_for_timeout(500)
    print('5 back sheet', await pg.locator('.modal.exit-ask').count(), 'still active', await pg.evaluate("!!App.getS().active"), 'url', pg.url.split('/')[-1])
    await pg.screenshot(path=OUT+'/v91-5-back.png')
    await pg.click('.modal [data-a=stay]'); await pg.wait_for_timeout(400)
    # CloseWatcher path (Escape = close request on desktop Chrome)
    has_cw=await pg.evaluate("typeof CloseWatcher==='function'"); await pg.locator('.aw-name').click(); await pg.wait_for_timeout(200)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    print('5b closewatcher', has_cw, await pg.locator('.modal.exit-ask').count(), 'buttons', await pg.locator('.modal.exit-ask button').all_inner_texts())
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)   # back again = close the sheet only
    print('5b2 back on sheet closes it', await pg.locator('.modal.exit-ask').count(), 'active', await pg.evaluate("!!App.getS().active"), 'state', await pg.evaluate("JSON.stringify(history.state)"))
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500)   # and the next back opens it again
    print('5b3 back again opens it', await pg.locator('.modal.exit-ask').count())
    if await pg.locator('.modal.exit-ask').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    print('5c after back on sheet', await pg.locator('.modal').count(), 'active', await pg.evaluate("!!App.getS().active"))
    # 7 picker asks
    n0=await pg.evaluate("App.getS().active.items.length")
    await pg.click('.add-fab'); await pg.wait_for_timeout(400)
    await pg.locator('#pkL .pick').nth(3).click(); await pg.locator('#pkL .pick').nth(5).click(); await pg.wait_for_timeout(200)
    await pg.go_back(); await pg.wait_for_timeout(400)
    print('7 ask on back', await pg.locator('.modal.pk-ask').count(), (await pg.inner_text('.modal.pk-ask .h')) if await pg.locator('.modal.pk-ask').count() else '', 'picker still', await pg.locator('#pkL').count())
    await pg.screenshot(path=OUT+'/v91-7-ask.png')
    await pg.click('.modal.pk-ask [data-a=stay]'); await pg.wait_for_timeout(300)
    await pg.mouse.click(200,40); await pg.wait_for_timeout(400)   # tap outside
    print('7b ask on outside tap', await pg.locator('.modal.pk-ask').count())
    await pg.click('.modal.pk-ask [data-a=add]'); await pg.wait_for_timeout(600)
    print('7c added', await pg.evaluate("App.getS().active.items.length")-n0, 'modals', await pg.locator('.modal').count())
    await pg.click('.add-fab'); await pg.wait_for_timeout(400); await pg.locator('#pkL .pick').nth(7).click(); await pg.go_back(); await pg.wait_for_timeout(400)
    await pg.click('.modal.pk-ask [data-a=drop]'); await pg.wait_for_timeout(500)
    print('7d dropped', await pg.evaluate("App.getS().active.items.length")-n0, 'modals', await pg.locator('.modal').count())
    await pg.click('.add-fab'); await pg.wait_for_timeout(400); await pg.go_back(); await pg.wait_for_timeout(400)
    print('7e nothing picked closes', await pg.locator('.modal').count())
    # 6 swipe: long hold then swipe then delete
    ctx2=await b.new_context(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True); await ctx2.route('**/*', route)
    m=await ctx2.new_page(); m.on('pageerror', lambda e: errs.append(str(e)))
    await signup(m,'v91b@x.com','9876500092')
    await m.evaluate("(()=>{const S=App.getS(),L=App.lib(); S.routines.push({id:'r2',name:'Two',items:[{ex:L[0].id,sets:3}]}); App.render()})()"); await m.wait_for_timeout(300)
    card=m.locator('.rcard').first; bb=await card.bounding_box(); y=bb['y']+40; x=bb['x']+bb['width']-30
    cdp=await ctx2.new_cdp_session(m)
    async def touch(t,pts): await cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':px,'y':py} for px,py in pts]})
    await touch('touchStart',[(x,y)]); await m.wait_for_timeout(1500)
    for k in range(1,13): await touch('touchMove',[(x-k*12,y)]); await m.wait_for_timeout(30)
    await m.wait_for_timeout(1500)
    # what Android does on a long hold: a contextmenu (must be blocked) and no text selection on the card
    print('6a long-press menu blocked', await m.evaluate("(()=>{const c=document.querySelector('.rcard'); const ev=new MouseEvent('contextmenu',{bubbles:true,cancelable:true}); c.dispatchEvent(ev); return ev.defaultPrevented+' select:'+getComputedStyle(c).userSelect+' callout:'+getComputedStyle(c.closest('.swipe')).webkitTouchCallout})()"))
    await touch('touchEnd',[]); await m.wait_for_timeout(400)
    print('6 open after long hold', await m.evaluate("document.querySelectorAll('.swipe.open').length"))
    d=await m.locator('.swipe.open .swipe-del').bounding_box()
    if d:
      await touch('touchStart',[(d['x']+40,d['y']+30)]); await m.wait_for_timeout(80); await touch('touchEnd',[]); await m.wait_for_timeout(500)
    print('6b delete asked', await m.locator('.modal').count(), (await m.inner_text('.modal .h')) if await m.locator('.modal .h').count() else '')
    # 1 PT form order + levels
    await m.evaluate("(()=>{Object.assign(__DB['access/u1']||__DB['access/u0'],{isPTClient:true,ptAt:Date.now()}); __fire(__DB['access/u1']?'access/u1':'access/u0')})()"); await m.wait_for_timeout(800)
    if await m.locator('.modal').count(): await m.keyboard.press('Escape'); await m.go_back(); await m.wait_for_timeout(300)
    await m.click('#tabs [data-tab=pt]'); await m.wait_for_timeout(400); await m.click('[data-a=go-form]'); await m.wait_for_timeout(400)
    fs=m.locator('fieldset').nth(1)
    print('1 order', (await fs.locator('p.l').all_inner_texts()), '| wait hint', await fs.locator('.pt-lv-wait').count())
    await m.evaluate("document.querySelector('[data-k=train]').scrollIntoView({block:'center'})")
    await m.click('[data-k=train] [data-v=gym]'); await m.wait_for_timeout(300); print('1b gym', await fs.locator('p.l').all_inner_texts())
    await m.click('[data-k=train] [data-v=run]'); await m.wait_for_timeout(300); print('1c run', await fs.locator('p.l').all_inner_texts())
    await m.click('[data-k=train] [data-v=both]'); await m.wait_for_timeout(300); print('1d hybrid', await fs.locator('p.l').all_inner_texts())
    await m.evaluate("document.querySelector('fieldset:nth-of-type(2)').scrollIntoView()"); await m.screenshot(path=OUT+'/v91-1-pt.png')
    await m.fill('#ptHc','172'); await m.fill('#ptW','80'); await m.fill('#ptT','74'); await m.fill('#ptSl','7')
    for k,v in [('goals','muscle'),('level','intermediate'),('daysPerWeek','5'),('sessionMin','60'),('setup','gym'),('injuries','none'),('conditions','none'),('diet','nonveg'),('job','desk'),('smoke','none'),('alcohol','none')]:
      await m.click(f'[data-k={k}] [data-v="{v}"]')
    await m.click('[data-a=ptSave]'); await m.wait_for_timeout(400); print('1e missing run level', await m.inner_text('#pe_runLevel'))
    await m.click('[data-k=runLevel] [data-v=beginner]'); await m.click('[data-a=ptSave]'); await m.wait_for_timeout(800)
    a=await m.evaluate("(__DB['pt/u1']||__DB['pt/u0']).a"); print('1f saved', a['train'], a.get('level'), a.get('runLevel'))
    await pts(m,'rep')
    print('1g card tags', await m.evaluate("[...document.querySelectorAll('.pf-tag')].map(x=>x.textContent).join(' | ')"))
    print('errors', errs)
    await b.close()
asyncio.run(main())
