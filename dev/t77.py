# v90: picker numbers in pick order, notes go with a shared workout, 2.5 kg confirm, removed + added exercises update the saved plan,
# body part + equipment on plan editor cards, "Show all" on every workout card (also with supersets), 3 new exercises
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v90@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500090'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # 7 new exercises
    for n in ['Spider Curl (Barbell)','Spider Curl (Dumbbell)','Overhead Cable Tricep Extension (Hammer Grip)','Overhead Cable Tricep Extension (Rope)','Close-Grip Pull-up']:
      print('7', await pg.evaluate("n=>{const e=App.lib().find(x=>x.name===n); return e? n+' | '+e.muscle+' '+e.equip+' photo '+!!(window.exPhoto&&exPhoto(e))+' steps '+((window.exSteps&&exSteps(e))||[]).length : n+' MISSING'}", n))
    # 1 picker: numbers in pick order, added in that order
    await pg.click('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Order test')
    await pg.click('.add-fab'); await pg.wait_for_timeout(400)
    names=['Close-Grip Pull-up','Spider Curl (Barbell)','Overhead Cable Tricep Extension (Hammer Grip)']
    for n in names:
      await pg.fill('#pkQ', n); await pg.wait_for_timeout(300); await pg.locator('#pkL .pick').first.click(); await pg.wait_for_timeout(150)
    await pg.fill('#pkQ',''); await pg.wait_for_timeout(300)
    print('1 numbers', await pg.evaluate("[...document.querySelectorAll('#pkL .pick.sel')].slice(0,3).map(p=>p.querySelector('.pk-num').textContent+':'+p.querySelector('b').textContent).join(' | ')"))
    await pg.screenshot(path=OUT+'/v90-1-picker.png')
    await pg.click('#pkOk'); await pg.wait_for_timeout(400)
    print('1b plan order', await pg.evaluate("App.getS().routines.find(r=>r.name==='Order test').items.map(it=>App.lib().find(e=>e.id===it.ex).name).join(' > ')"))
    # 5 editor card shows body part + equipment
    print('5 meta', await pg.evaluate("[...document.querySelectorAll('.ri-meta')].map(x=>x.textContent).join(' | ')"))
    await pg.screenshot(path=OUT+'/v90-5-editor.png')
    await pg.click('[data-a=done]'); await pg.wait_for_timeout(400)
    # 6 Show all on every card, also 2-exercise superset
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(); S.routines.push({id:'rs',name:'SS pair',items:[{ex:L[0].id,sets:3,g:'ga',note:'slow negatives'},{ex:L[1].id,sets:3,g:'ga'}]}); App.render()})()""")
    await pg.wait_for_timeout(300); await pg.evaluate("history.state && history.state.d ? history.back() : 0"); await pg.wait_for_timeout(300)
    print('6 cards / show-all buttons', await pg.locator('.rcard').count(), await pg.locator('.rcard .rc-more').count())
    await pg.locator('.rcard', has_text='SS pair').locator('.rc-more').click(); await pg.wait_for_timeout(300)
    print('6b expanded', (await pg.locator('.rcard', has_text='SS pair').locator('.rc-full').inner_text()).replace('\n',' / '))
    await pg.screenshot(path=OUT+'/v90-6-cards.png', full_page=True)
    # 2 share link carries notes
    await pg.locator('.rcard', has_text='SS pair').locator('[data-a=shareR]').click(); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=link]'); await pg.wait_for_timeout(1200)
    print('2 shared notes', await pg.evaluate("JSON.stringify(Object.entries(__DB).filter(([k])=>k.startsWith('shares/')).map(([k,v])=>(v.items||v.payload&&v.payload.items||[]).map(i=>i.note||'')))"))
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    # 4 start a plan, remove one, add one, finish → both changes offered for the plan
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(); S.routines.unshift({id:'rp',name:'Plan P',items:[{ex:L[2].id,sets:2},{ex:L[3].id,sets:2},{ex:L[4].id,sets:2}]}); App.render()})()""")
    await pg.wait_for_timeout(300); await pg.locator('.rcard', has_text='Plan P').locator('[data-a=startR]').click(); await pg.wait_for_timeout(600)
    await pg.evaluate("""(()=>{const A=App.getS().active, L=App.lib(); A.items.splice(1,1); A.items.push({ex:L[9].id,sets:[{w:20,r:10,done:true}]}); A.items.forEach(it=>it.sets.forEach(s=>{if(s.w==null){s.w=40;s.r=8;s.done=true}})); App.render(); window.__n=[L[3].name,L[9].name]})()""")
    await pg.wait_for_timeout(300); await pg.click('[data-a=finish]'); await pg.wait_for_timeout(700)
    print('4 sheet', (await pg.locator('.modal .plan-add').inner_text()).replace('\n',' / ') if await pg.locator('.modal .plan-add').count() else None, '| expect -', await pg.evaluate('__n'))
    await pg.screenshot(path=OUT+'/v90-4-finish.png')
    await pg.click('.modal [data-a=addPlan]'); await pg.wait_for_timeout(400)
    print('4b plan now', await pg.evaluate("App.getS().routines.find(r=>r.id==='rp').items.map(it=>App.lib().find(e=>e.id===it.ex).name+'×'+it.sets).join(' > ')"))
    # 3 weight not a multiple of 2.5 asks before the set counts
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(); const e=L.find(x=>x.name==='Spider Curl (Barbell)'); S.active={id:'a3',name:'W',start:Date.now(),items:[{ex:e.id,sets:[{w:23,r:10,done:false},{w:22.5,r:10,done:false}]}]}; App.render()})()""")
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    await pg.click('[data-a=ck][data-i="0"][data-s="0"]'); await pg.wait_for_timeout(300)
    print('3 ask', await pg.locator('.modal .h').inner_text() if await pg.locator('.modal').count() else None, '| done?', await pg.evaluate("App.getS().active.items[0].sets[0].done"))
    await pg.screenshot(path=OUT+'/v90-3-ask.png')
    await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(300); print('3b after yes', await pg.evaluate("App.getS().active.items[0].sets[0].done"))
    await pg.click('[data-a=ck][data-i="0"][data-s="1"]'); await pg.wait_for_timeout(300); print('3c 22.5 no ask', await pg.locator('.modal').count(), await pg.evaluate("App.getS().active.items[0].sets[1].done"))
    print('errors', errs)
    await b.close()
asyncio.run(main())
