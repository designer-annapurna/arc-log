# v82: superset set add/remove in sync, History ⋮ spacing, exercises added in a running workout go into the saved plan,
# share a History workout, PT "Hybrid" + "Medical issues", swipe in the Progress picker, clearer Workout hero
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, accept_downloads=True); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v82@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi Kumar'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500082'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # 7 hero for a new user
    print('7 new hero', (await pg.inner_text('.hero')).replace('\n',' / ')[:260]); await pg.screenshot(path=OUT+'/v82-7-hero-new.png')
    # 3 running workout: add an exercise, finish → offer to add to the saved plan
    await pg.evaluate("""(()=>{const S=App.getS(); S.routines=[{id:'r1',name:'Push day',items:[{ex:App.lib()[0].id,sets:2}]}]; App.render()})()""")
    await pg.wait_for_timeout(200); await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=start]'); await pg.wait_for_timeout(500)
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(); S.active.items.push({ex:L[5].id,sets:[{w:20,r:10,done:true},{w:null,r:null,done:false}]},{ex:L[6].id,sets:[{w:null,r:null,done:false}]});
      S.active.items[0].sets.forEach(s=>{s.w=40;s.r=8;s.done=true}); S.active.items[1].sets.pop(); S.active.items.pop(); App.render(); window.__n5=L[5].name})()""")
    await pg.wait_for_timeout(300); await pg.click('[data-a=finish]'); await pg.wait_for_timeout(600)
    print('3 sheet', (await pg.locator('.modal .plan-add').inner_text()).replace('\n',' / ') if await pg.locator('.modal .plan-add').count() else None)
    await pg.screenshot(path=OUT+'/v82-3-finish.png')
    await pg.click('.modal [data-a=addPlan]'); await pg.wait_for_timeout(400)
    print('3b plan', await pg.evaluate("JSON.stringify(App.getS().routines[0].items.map(x=>[x.ex,x.sets]))"), '| added name', await pg.evaluate('__n5'))
    # 2 History ⋮ spacing + 4 share a History workout
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(400)
    print('2 gaps', await pg.evaluate("(()=>{const m=document.querySelector('.hist-more').getBoundingClientRect(), a=document.querySelector('.hist-mrow').previousElementSibling.getBoundingClientRect(), n=document.querySelector('.hist-mrow').nextElementSibling.getBoundingClientRect(); return [Math.round(m.top-a.bottom), Math.round(n.top-m.bottom)]})()"))
    await pg.screenshot(path=OUT+'/v82-2-history.png')
    await pg.locator('.hc-main').first.click(); await pg.wait_for_timeout(400)
    print('4 share btn', await pg.locator('[data-a=hshare]').count()); await pg.screenshot(path=OUT+'/v82-4-detail.png')
    await pg.click('[data-a=hshare]'); await pg.wait_for_timeout(300); print('4b sheet', (await pg.locator('.modal .h').first.inner_text()))
    async with pg.expect_download() as dl: await pg.click('.modal [data-a=img]')
    d=await dl.value; await d.save_as(OUT+'/v82-4-story.png'); print('4c story', d.suggested_filename)
    await pg.go_back(); await pg.wait_for_timeout(300)
    # 1 superset: + Set in one exercise adds to all; routine stepper too
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(); S.active={id:'a1',name:'SS',start:Date.now(),items:[{ex:L[0].id,g:'gx',sets:[{w:null,r:null,done:false}]},{ex:L[1].id,g:'gx',sets:[{w:null,r:null,done:false}]},{ex:L[2].id,sets:[{w:null,r:null,done:false}]}]}; App.render()})()""")
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    await pg.locator('[data-a=addSet][data-i="1"]').click(); await pg.wait_for_timeout(300)
    print('1 add', await pg.evaluate("App.getS().active.items.map(x=>x.sets.length).join(',')"), '(expect 2,2,1) toast', await pg.locator('.toast').inner_text() if await pg.locator('.toast').count() else '')
    await pg.screenshot(path=OUT+'/v82-1-ss.png')
    await pg.evaluate("App.getS().active=null; App.getS().routines[0].items=[{ex:App.lib()[0].id,sets:3,g:'gy'},{ex:App.lib()[1].id,sets:3,g:'gy'}]; App.render()"); await pg.wait_for_timeout(200)
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=edit]'); await pg.wait_for_timeout(300)
    await pg.locator('[data-a=setsUp][data-i="0"]').click(); await pg.wait_for_timeout(200); print('1b routine up', await pg.evaluate("App.getS().routines[0].items.map(x=>x.sets).join(',')"), '(expect 4,4)')
    await pg.locator('.setsIn').nth(1).fill('2'); await pg.locator('.setsIn').nth(1).dispatch_event('change'); await pg.wait_for_timeout(200); print('1c typed', await pg.evaluate("App.getS().routines[0].items.map(x=>x.sets).join(',')"), '(expect 2,2)')
    await pg.click('[data-a=done]'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal').count(): await pg.keyboard.press('Escape')
    # 7b hero with workouts
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(300); await pg.evaluate("window.scrollTo(0,0)")
    print('7b hero', (await pg.inner_text('.hero')).replace('\n',' / ')); await pg.screenshot(path=OUT+'/v82-7-hero.png')
    # 6 progress picker: swipe the list to change body part
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(), n=Date.now(); const legs=L.find(e=>e.muscle==='Legs'); S.workouts.push({id:'w9',name:'Legs',start:n-864e5*2,end:n-864e5*2+3600e3,items:[{ex:legs.id,sets:[{w:60,r:8,done:true}]}]}); App.render()})()""")
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(400); await pg.click('#progSel'); await pg.wait_for_timeout(400)
    box=await pg.locator('#pgL').bounding_box(); y=box['y']+60
    await pg.mouse.move(box['x']+300,y); await pg.mouse.down(); await pg.mouse.move(box['x']+80,y,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(400)
    print('6 after swipe', await pg.evaluate("document.querySelector('#pgF [aria-pressed=true]').textContent"), '| rows', await pg.locator('#pgL .pg-row').count(), '| touch-action', await pg.evaluate("getComputedStyle(document.querySelector('#pgL')).touchAction"))
    await pg.screenshot(path=OUT+'/v82-6-picker.png'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    # 5 PT form wording
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v82@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(500)
    t=await pg.inner_text('#view'); print('5 train', await pg.evaluate("[...document.querySelectorAll('[data-k=train] button')].map(b=>b.innerText.replace(/\\n/g,' ')).join(' | ')"), '| medical', 'medical issue' in t.lower(), '| health word', 'health' in t.lower())
    await pg.screenshot(path=OUT+'/v82-5-form.png', full_page=True)
    print('errors', errs)
    await b.close()
asyncio.run(main())
