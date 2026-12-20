# v77: profile page, note remove (confirm + animation), reps up to 1500 with a check over 100, History ⋮,
# progress picker chips, PT home (form + check-ins), PT answers in English, dips, admin name fixed at approval
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'both','goals':['fatloss','stamina'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'home_db','weightKg':82,'targetKg':74,'heightCm':172,'hUnit':'cm',
     'injuries':['knee'],'injuryNote':'Squat par halka dard','conditions':['none'],'smoke':'none','alcohol':'some','tobacco':'none','habitNote':'','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi','age':30,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    # 1 profile page (Google login, no details): drawn avatar, initials follow the name
    await pg.evaluate("localStorage.setItem('mockGoogle','gg@gmail.com')"); await pg.click('#aGoogle'); await pg.wait_for_timeout(3000)
    await pg.screenshot(path=OUT+'/v77-1-profile.png')
    await pg.fill('#gdN','Ravi Kumar'); await pg.wait_for_timeout(100); print('1 avatar', await pg.inner_text('#gdAv'), 'emoji gone', await pg.locator('#gate .g-ic').count())
    await pg.fill('#gdA','30'); await pg.click('[data-gfor=gdG] [data-gv="Male"]'); await pg.fill('#gdP','9811112222'); await pg.screenshot(path=OUT+'/v77-1b-profile-filled.png')
    await pg.click('[data-g=det]'); await pg.wait_for_timeout(1500); print('1c app open', await pg.is_hidden('#gate'))
    # 2 note: swipe → confirm; No keeps it, Yes removes it
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=start]'); await pg.wait_for_timeout(500)
    await pg.evaluate("(()=>{const a=App.getS().active; if(a){a.ui={...(a.ui||{}),notes:true}; App.render();}})()"); await pg.wait_for_timeout(200)  # v80: Note button is behind the ⋮ toggle
    await pg.locator('[data-a=note]').first.click(); await pg.wait_for_timeout(300); await pg.fill('#noteIn','Seat 4 number par'); await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(400)
    async def swipe():
      bx=await pg.locator('.note-sw .swipe-card').first.bounding_box(); x=bx['x']+bx['width']-20; y=bx['y']+bx['height']/2
      await pg.mouse.move(x,y); await pg.mouse.down(); await pg.mouse.move(x-140,y,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
    await swipe(); await pg.screenshot(path=OUT+'/v77-2-note-swiped.png')
    await pg.locator('.note-sw .swipe-del').first.click(); await pg.wait_for_timeout(300)
    print('2 confirm', await pg.inner_text('.modal .h')); await pg.screenshot(path=OUT+'/v77-2b-note-confirm.png')
    await pg.click('.modal [data-a=no]'); await pg.wait_for_timeout(400); print('2b kept', await pg.locator('.note-sw').count(), 'closed', await pg.locator('.note-sw.open').count())
    await swipe(); await pg.locator('.note-sw .swipe-del').first.click(); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(150)
    await pg.screenshot(path=OUT+'/v77-2c-note-going.png'); await pg.wait_for_timeout(600); print('2c removed', await pg.locator('.note-sw').count(), await pg.evaluate("App.getS().active.items[0].note||null"))
    # 3 reps: 1600 refused, 150 asks first
    r=pg.locator('input[data-f=r][data-i="0"][data-s="0"]'); w=pg.locator('input[data-f=w][data-i="0"][data-s="0"]')
    await w.fill('20'); await r.fill('1600'); await r.dispatch_event('change'); await pg.locator('[data-a=ck]').first.click(); await pg.wait_for_timeout(300); print('3 1600', await pg.inner_text('.toast'))
    await r.fill('150'); await r.dispatch_event('change'); await pg.wait_for_timeout(100); await pg.locator('[data-a=ck]').first.click(); await pg.wait_for_timeout(300)
    print('3b ask', await pg.inner_text('.modal .h') if await pg.locator('.modal').count() else None); await pg.screenshot(path=OUT+'/v77-3-reps-confirm.png')
    await pg.click('.modal [data-a=no]'); await pg.wait_for_timeout(200); print('3c not done', await pg.evaluate("App.getS().active.items[0].sets[0].done||false"))
    await pg.locator('[data-a=ck]').first.click(); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(300); print('3d done', await pg.evaluate("[App.getS().active.items[0].sets[0].done, App.getS().active.items[0].sets[0].r]"))
    await pg.evaluate("App.getS().active=null; App.render()"); await pg.wait_for_timeout(200)
    # 4 history ⋮
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v77-4-history.png')
    await pg.click('[data-a=histMenu]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v77-4b-history-menu.png')
    await pg.click('.modal [data-a=newW]'); await pg.wait_for_timeout(400); print('4 new', await pg.evaluate("JSON.stringify(history.state)"))
    await pg.go_back(); await pg.wait_for_timeout(300)
    # 5 progress picker with many exercises: chips not squashed
    await pg.evaluate("""(()=>{const S=App.getS(); const ids=[...new Set(S.routines.flatMap(r=>r.items.map(i=>i.ex)))]; for(let k=0;k<5;k++){const st=Date.now()-(k+1)*3*864e5; S.workouts.push({id:'z'+k,name:'W',start:st,end:st+3e6,items:ids.map(e=>({ex:e,sets:[{w:40+k*2,r:8,done:true}]}))});} App.render()})()""")
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(400); await pg.click('#progSel'); await pg.wait_for_timeout(500)
    print('5 chips', await pg.evaluate("(()=>{const f=document.querySelector('#pgF'), b=f.querySelector('button'); return [Math.round(f.getBoundingClientRect().height), Math.round(b.getBoundingClientRect().height)]})()"))
    await pg.screenshot(path=OUT+'/v77-5-progress-picker.png'); await pg.keyboard.press('Escape'); await pg.go_back(); await pg.wait_for_timeout(300)
    # 6 library
    # 7 PT on with a form and 4 check-ins
    await pg.evaluate("""(()=>{const n=Date.now(), U=Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='gg@gmail.com').split('/')[1]; window.__U=U; __DB['pt/'+U]={a:%s, submittedAt:n-30*864e5, updatedAt:n-30*864e5};
      [['2026-11-22',81.6,3,'right',false],['2026-11-29',81.0,4,'right',false],['2026-12-06',81.3,2,'hard',true],['2026-12-13',80.4,4,'easy',false]].forEach(([d,w,e,f,p],i)=>__DB['pt/'+U+'/checkins/'+d]={weightKg:w,energy:e,feedback:f,pain:p,week:i+1,at:n});
      Object.assign(__DB['access/'+U],{isPTClient:true,ptAt:n-40*864e5}); __fire('access/'+U)})()""" % json.dumps(A)); await pg.wait_for_timeout(900)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900); await pg.screenshot(path=OUT+'/v77-7-pt-home.png', full_page=True)
    print('7 pt', (await pg.inner_text('#view'))[:400].replace('\n',' / '))
    await pts(pg,'rep')
    await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(400); print('7b answers', await pg.evaluate("[...document.querySelectorAll('[data-k=smoke] button,[data-k=injuries] button')].map(b=>b.textContent).join('|')"))
    await pg.go_back(); await pg.wait_for_timeout(300)
    # 8 apply card (PT off)
    await pg.evaluate("(()=>{Object.assign(__DB['access/'+__U],{isPTClient:false,ptAt:Date.now()}); __fire('access/'+__U)})()"); await pg.wait_for_timeout(800)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600)
    print('8 gap', await pg.evaluate("(()=>{const a=document.querySelector('[data-a=ptReq]'), w=document.querySelector('.pt-acts .wa-btn'); return w ? Math.round(w.getBoundingClientRect().top - a.getBoundingClientRect().bottom) : null})()"))
    await pg.evaluate("document.querySelector('[data-a=ptReq]').scrollIntoView({block:'center'})"); await pg.screenshot(path=OUT+'/v77-8-apply.png')
    print('errors', errs); await b.close()
asyncio.run(main())
