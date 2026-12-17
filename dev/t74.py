# v84: new Workout hero (weekly goal ring, this month, last workout card), last workout → back lands on History,
# History share sheet can add the workout to My workouts, PT title shows a tick instead of "PT chalu hai"
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v84@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi Kumar'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500084'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    await pg.screenshot(path=OUT+'/v84-1-hero-new.png', clip={'x':0,'y':0,'width':390,'height':520})
    # workouts: 2 this week (if possible), some earlier this month
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(), n=Date.now(), k=(new Date().getDay()+6)%7;
      const mk=(id,t,name,exs)=>({id,name,start:t,end:t+52*60e3,items:exs.map(e=>({ex:e.id,sets:[{w:40,r:10,done:true},{w:45,r:8,done:true},{w:45,r:8,done:true}]}))});
      const d=x=>{const a=new Date(); a.setHours(7,0,0,0); a.setDate(a.getDate()-x); return a.getTime()};
      S.workouts.push(mk('w1',d(9),'Leg day',L.filter(e=>e.muscle==='Legs').slice(0,4)), mk('w2',d(Math.min(k,1)),'Push day',L.filter(e=>e.muscle==='Chest').slice(0,5)));
      S.routines=[{id:'r1',name:'Push day',items:[{ex:L[0].id,sets:3}]}]; App.render()})()""")
    await pg.wait_for_timeout(400); print('2 hero', (await pg.inner_text('.hero')).replace('\n',' / '))
    await pg.screenshot(path=OUT+'/v84-2-hero.png', clip={'x':0,'y':0,'width':390,'height':520})
    # goal sheet
    await pg.click('[data-a=goal]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v84-3-goal.png')
    await pg.click('.modal [data-g="2"]'); await pg.wait_for_timeout(400); print('3 goal', await pg.evaluate("App.getS().settings.goal"), '| ring full', await pg.locator('.h2-ring.full').count())
    await pg.screenshot(path=OUT+'/v84-3b-full.png', clip={'x':0,'y':0,'width':390,'height':520})
    # 4 last workout → detail, back → History list, back → Workout
    await pg.click('.hero-hi', force=True); await pg.wait_for_timeout(200)   # an ordinary tap first (leaves the guard entry)
    await pg.click('[data-a=lastW]'); await pg.wait_for_timeout(500)
    print('4 opened', await pg.evaluate("JSON.stringify(history.state)"), '| detail', await pg.locator('.det-name').count())
    await pg.go_back(); await pg.wait_for_timeout(400); print('4b back →', await pg.evaluate("JSON.stringify(history.state)"), '| list', await pg.locator('.hist-mrow').count(), '| active tab', await pg.evaluate("document.querySelector('#tabs [aria-current=page], #tabs .on')?.dataset.tab"))
    await pg.go_back(); await pg.wait_for_timeout(400); print('4c back →', await pg.evaluate("JSON.stringify(history.state)"), '| workout page', await pg.locator('.hero2').count())
    # first tap on the page is the last-workout card
    await pg.reload(); await pg.wait_for_timeout(2500)
    await pg.click('[data-a=lastW]'); await pg.wait_for_timeout(500); await pg.go_back(); await pg.wait_for_timeout(400)
    print('4d first-tap case back → list', await pg.locator('.hist-mrow').count())
    # 5 share from History → add to saved workouts
    await pg.locator('.hc-main').first.click(); await pg.wait_for_timeout(400); await pg.click('[data-a=hshare]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path=OUT+'/v84-5-share.png')
    await pg.click('.modal [data-a=savePlan]'); await pg.wait_for_timeout(300); print('5 msg', await pg.inner_text('#shMsg'), '| routines', await pg.evaluate("App.getS().routines.map(r=>r.name+':'+r.items.length).join(',')"))
    await pg.screenshot(path=OUT+'/v84-5b-saved.png')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('[data-a=hshare]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=savePlan]'); await pg.wait_for_timeout(300); print('5b again', await pg.inner_text('#shMsg'))
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    # 6 PT title tick
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v84@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __DB['pt/{U}']={{a:{{train:'gym',daysPerWeek:4}},submittedAt:Date.now(),updatedAt:Date.now()}}; __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(600)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200)
    print('6 pt title', await pg.locator('.pt-title').inner_text(), '| tick', await pg.locator('.pt-title .pt-tick').count(), '| pill', await pg.locator('.pt-on').count())
    await pg.screenshot(path=OUT+'/v84-6-pt.png', clip={'x':0,'y':0,'width':390,'height':300})
    # 7 ring goal is the same after a refresh as after moving between tabs (PT form says 4 days here → use 5 to see it)
    await pg.evaluate(f"(()=>{{__DB['pt/{U}'].a.daysPerWeek=5}})()"); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(800)
    await pg.evaluate("delete App.getS().settings.goal; window.cloudSave()"); await pg.wait_for_timeout(1500); await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(500)
    g1=await pg.inner_text('.rg-in b'); await pg.reload(); await pg.wait_for_timeout(2500); g2=await pg.inner_text('.rg-in b')
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(500); g3=await pg.inner_text('.rg-in b')
    print('7 ring tab / refresh / tab again', g1, g2, g3)
    await pg.screenshot(path=OUT+'/v84-7-hero2.png', clip={'x':0,'y':0,'width':390,'height':560})
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(500); await pg.locator('.pg-stat').screenshot(path=OUT+'/v84-8-tiles.png')
    print('errors', errs)
    await b.close()
asyncio.run(main())
