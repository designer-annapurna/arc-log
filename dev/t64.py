# v73: profile required gate, exercise notes, fixed add button, Update button, History new workout, scroll memory, More order, PT gym/run/dono
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    # Google login, auto-approved but no profile → gate asks the profile
    await pg.evaluate("localStorage.setItem('mockGoogle','gg@gmail.com')"); await pg.click('#aGoogle'); await pg.wait_for_timeout(3000)
    print('1 gate', await pg.evaluate("[!document.getElementById('gate').hidden, document.querySelector('#gate h2').textContent, document.getElementById('tabs').hidden, !!document.querySelector('[data-g=check]')]"))
    await pg.screenshot(path=OUT+'/v73-1-profile-gate.png')
    await pg.click('[data-g=det]'); await pg.wait_for_timeout(200); print('1b err', await pg.inner_text('#gdErr'))
    await pg.fill('#gdN','Ravi Kumar'); await pg.fill('#gdA','27'); await pg.click('[data-gfor=gdG] [data-gv="Male"]'); await pg.fill('#gdP','9811112222'); await pg.click('[data-g=det]'); await pg.wait_for_timeout(1200)
    print('2 open', await pg.evaluate("[document.getElementById('gate').hidden, document.querySelector('#tabs [aria-current]').dataset.tab, JSON.stringify(App.getS().profile)]"))
    # More: order of cards on profile page
    await pg.click('#profBtn'); await pg.wait_for_timeout(300)
    print('3 order', await pg.evaluate("[...document.querySelectorAll('#view .card .h, #view .soc-h, #view .card h3')].map(x=>x.textContent.trim().slice(0,22)).join(' | ')"))
    await pg.screenshot(path=OUT+'/v73-2-more.png', full_page=True)
    # History: new workout from zero
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('[data-a=histMenu]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=newW]'); await pg.wait_for_timeout(300)
    print('4 new', await pg.inner_text('#view .h'), 'fab', await pg.locator('.add-fab.over-dock').count(), 'del', await pg.locator('[data-a=delH]').count(), 'btn', await pg.inner_text('[data-a=saveH]'))
    await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(300); print('4b err', await pg.inner_text('#heErr'))
    await pg.click('.add-fab'); await pg.wait_for_timeout(500); await pg.locator('#pkL .pick').first.click(); await pg.wait_for_timeout(150); await pg.click('#pkOk'); await pg.wait_for_timeout(400)
    await pg.fill('input[data-f=w][data-i="0"][data-s="0"]','40'); await pg.fill('input[data-f=r][data-i="0"][data-s="0"]','10'); await pg.click('[data-a=ck][data-i="0"][data-s="0"]'); await pg.wait_for_timeout(200)
    await pg.locator('[data-a=more]').first.click(); await pg.wait_for_timeout(300); await pg.click('.modal input[data-t=notes]'); await pg.wait_for_timeout(200); await pg.go_back(); await pg.wait_for_timeout(300)  # v80: Note button is behind the ⋮ toggle
    await pg.click('.note-ic[data-i="0"]'); await pg.wait_for_timeout(400); await pg.fill('#noteIn','Seat 4 number par'); await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    print('4c prev col in history edit', await pg.locator('.sets .pv').count(), await pg.locator('[data-hd=prev]').count())
    await pg.screenshot(path=OUT+'/v73-3-new-workout.png')
    await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(500)
    w=await pg.evaluate("JSON.stringify(App.getS().workouts.slice(-1)[0])"); print('5 saved', w[:260], '| page', await pg.evaluate("JSON.stringify(history.state)"))
    # edit: Update dark → exits without change; change → green
    await pg.click('.hist-card'); await pg.wait_for_timeout(300); print('5b note shown', await pg.inner_text('.det-ex .note-strip'))
    await pg.click('[data-a=hedit]'); await pg.wait_for_timeout(300)
    print('6 update off', await pg.evaluate("document.querySelector('[data-a=saveH]').className"))
    await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(400); print('6b back to detail', await pg.evaluate("JSON.stringify(history.state)"), await pg.locator('[data-a=hedit]').count())
    await pg.click('[data-a=hedit]'); await pg.wait_for_timeout(300); await pg.fill('#heN','Push day'); await pg.wait_for_timeout(100)
    print('7 update on', await pg.evaluate("document.querySelector('[data-a=saveH]').className"))
    await pg.screenshot(path=OUT+'/v73-4-update-on.png')
    await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(400); print('7b saved name', await pg.evaluate("App.getS().workouts.slice(-1)[0].name"), await pg.locator('[data-a=hedit]').count())
    # routine: add fab, note, Update
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(300)
    print('8 fab while typing hidden?', await pg.locator('.add-fab').count())
    # scroll memory: long history list → detail → back
    await pg.evaluate("""(()=>{const S=App.getS(); for(let k=0;k<12;k++){const st=Date.now()-(k+2)*864e5; S.workouts.push({id:'z'+k,name:'Old '+k,start:st,end:st+3e6,items:[{ex:S.workouts[0].items[0].ex,sets:[{w:20,r:10,done:true}]}]});} })()""")
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300)
    if await pg.locator('.hist-card').count() < 10: await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300)  # v76: History reopens the workout it was left on
    await pg.evaluate("document.querySelectorAll('.hist-card')[9].scrollIntoView({block:'center'})"); await pg.wait_for_timeout(100); y0=await pg.evaluate('scrollY')
    await pg.evaluate("document.querySelectorAll('.hist-card')[9].click()"); await pg.wait_for_timeout(300); y1=await pg.evaluate('scrollY')
    await pg.go_back(); await pg.wait_for_timeout(400); y2=await pg.evaluate('scrollY')
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(400); y3=await pg.evaluate('scrollY')
    print('9 scroll list/detail/back/tab', y0, y1, y2, y3)
    # PT form: gym/run/dono
    await pg.evaluate("(()=>{Object.assign(__DB['access/g_gg'],{isPTClient:true,ptAt:Date.now()}); __fire('access/g_gg')})()"); await pg.wait_for_timeout(600)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(300); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(300)
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(200); print('10 train err', await pg.inner_text('#pe_train'))
    await pg.click('[data-k=train] [data-v=both]'); await pg.evaluate("document.querySelector('[data-k=train]').scrollIntoView({block:'center'})"); await pg.screenshot(path=OUT+'/v73-5-train.png')
    print('errors', errs); await b.close()
asyncio.run(main())
