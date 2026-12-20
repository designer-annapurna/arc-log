# v105 (was the v100 tab-bar test): the PT home is simple: to-dos, two big buttons Workout / Diet, three small ones Progress / Reports / Coach.
# Each button opens its own page with a back button. Checks: what is on the home and on each page, dots, back, to-do → form → back,
# keyboard, no sideways overflow, English.
import asyncio, os, sys, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':84,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Rohit Verma','age':29,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':360,'height':780}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v100@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Rohit Verma'); await pg.fill('#aAge','29'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500100'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v100@x.com').split('/')[1]")
    await pg.evaluate("""(()=>{const S=App.getS(), n=Date.now(), D=864e5;
      for(let i=0;i<6;i++) S.workouts.push({id:'w'+i,name:'Push '+i,start:n-(i*3+1)*D,end:n-(i*3+1)*D+3600e3,items:[{ex:'x0',sets:[{w:50,r:8,done:true}]}]});
      App.setS(S,true); window.cloudSave();})()"""); await pg.wait_for_timeout(1200)
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(), s=Math.floor(n/1000);
      Object.assign(__DB['access/'+U],{isPTClient:true,ptAt:n,unlimited:false,expiresAt:{seconds:s+20*86400}});
      __DB['config/app']={wa:'919876543210'};
      __DB['pt/'+U]={a:%s,submittedAt:n-30*864e5,updatedAt:n-30*864e5,welcome:{text:'Namaste Rohit!',at:n-5000}};
      __DB['pt/'+U+'/reports/form']={text:'Form dekha. Pehle 2 hafte light rakhenge.',at:n-1000};
      localStorage.setItem('arclog_welseen_'+U, String(n)); localStorage.removeItem('arclog_pt_'+U); localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/'+U);})()""" % (U, json.dumps(A)))
    await pg.wait_for_timeout(600); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900)
    st = lambda: pg.evaluate("(history.state||{}).s")
    home = lambda: pg.evaluate("[...document.querySelectorAll('#view .ptt b, #view .ptt-s span:not(.ptt-ic)')].map(e=>e.textContent)")
    print('1 home buttons', await home())
    print('1b lines', [t.replace('\n',' / ') for t in await pg.locator('.ptt small').all_inner_texts()])
    print('1c dots', await pg.evaluate("[...document.querySelectorAll('.ptt-s')].filter(b=>b.querySelector('.pt-tdot')).map(b=>b.dataset.pgo)"))
    print('2 to-do rows', [t.replace('\n',' / ') for t in await pg.locator('.td-row').all_inner_texts()])
    print('2c no long cards on the home', await pg.locator('#view .ms-badges, #view .mr-card, #view .pf-card, #view .rp-card, #view .pl-card, #view .dt-card, #view .coach-card').count(), '| old tab bar', await pg.locator('#ptTabs').count())
    await pg.screenshot(path=OUT+'/v105-1-home.png', full_page=True)
    await pg.click('[data-pgo=wk]'); await pg.wait_for_timeout(400)
    print('3 workout page', await st(), '| back btn', await pg.locator('[data-a=back]').count(), '|', (await pg.inner_text('#ptSec')).replace('\n',' / ')[:140])
    await pg.screenshot(path=OUT+'/v105-2-workout.png', full_page=True)
    await pg.go_back(); await pg.wait_for_timeout(400); print('3b back to home', await st(), await pg.locator('.ptt-big').count())
    await pts(pg,'prog'); print('4 progress', await st(), await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim())"))
    print('4b milestones folded', await pg.locator('.mb-more summary').inner_text())
    await pts(pg,'rep'); print('5 reports', await st(), await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim()||'checkins')"))
    await pts(pg,'today'); print('5b report dot gone on home', await pg.locator('[data-pgo=rep] .pt-tdot').count())
    await pts(pg,'coach'); print('5c coach page', await pg.locator('#ptSec .coach-card').count())
    await pts(pg,'diet'); print('5d diet page', await st(), (await pg.inner_text('#ptSec')).replace('\n',' / ')[:120])
    print('6 sideways overflow', await pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
    await pts(pg,'today')
    # a to-do opens its form; back (with a draft) returns to the home
    await pg.click('.td-row [data-a=go-meas]'); await pg.wait_for_timeout(400)
    print('8 opened form', await pg.locator('#ms_weightKg').count()); await pg.fill('#ms_weightKg','83.5'); await pg.dispatch_event('#ms_weightKg','input'); await pg.go_back(); await pg.wait_for_timeout(500)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    print('8b back on', await st(), '| home', await pg.locator('.ptt-big').count(), '| draft mark', await pg.locator('.td-row .td-drs').count())
    # keyboard
    await pg.focus('[data-pgo=diet]'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400); print('9 keyboard', await st())
    await pg.go_back(); await pg.wait_for_timeout(300)
    # English
    await pg.evaluate("localStorage.setItem('arclog_lang','en')"); await pg.reload(); await pg.wait_for_timeout(2500)
    while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pts(pg,'today')
    print('10 english', await home(), '|', (await pg.inner_text('.pt-todo .h')).replace('\n',' '))
    await pg.screenshot(path=OUT+'/v105-3-home-en.png', full_page=True)
    print('errors', errs); await b.close()
asyncio.run(main())
