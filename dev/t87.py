# v100: PT tab split into four small pages (Aaj / Plan / Progress / Reports) instead of one long page.
# Checks: which cards sit on which page, the to-do list on Aaj, dots on tabs, the choice is kept after reload,
# links from the Workout tab open the right page, milestones show earned + 3 next + the rest folded, no sideways overflow.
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
    print('1 tabs', await pg.locator('#ptTabs [data-pts]').all_inner_texts(), '| selected', await pg.inner_text('#ptTabs [aria-selected=true]'))
    print('1b dots', await pg.evaluate("[...document.querySelectorAll('#ptTabs [data-pts]')].filter(b=>b.querySelector('.pt-tdot')).map(b=>b.dataset.pts)"))
    print('2 today', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim()||'week')"))
    print('2b to-do rows', [t.replace('\n',' / ') for t in await pg.locator('.td-row').all_inner_texts()])
    print('2c no long-page cards here', await pg.locator('#ptSec .ms-badges, #ptSec .mr-card, #ptSec .pf-card, #ptSec .rp-card').count())
    await pg.screenshot(path=OUT+'/v100-1-today.png', full_page=True)
    await pts(pg,'plan'); print('3 plan', (await pg.inner_text('#ptSec')).replace('\n',' / ')[:160])
    await pts(pg,'prog'); print('4 progress', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim())"))
    print('4b milestones earned', await pg.locator('.ms-badges > .mb-grid').first.locator('.mb.on').count(), '| up next', await pg.locator('.ms-badges > .mb-grid').nth(1).locator('.mb').count(), '| folded', await pg.locator('.mb-more summary').inner_text())
    await pg.click('.mb-more summary'); await pg.wait_for_timeout(200); print('4c opened', await pg.locator('.mb-more .mb').count())
    await pg.screenshot(path=OUT+'/v100-2-progress.png', full_page=True)
    await pts(pg,'rep'); print('5 reports', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim()||'checkins')"))
    print('5b report dot gone', await pg.locator('#ptTabs [data-pts=rep] .pt-tdot').count())
    await pg.screenshot(path=OUT+'/v100-3-reports.png', full_page=True)
    print('6 sideways overflow', await pg.evaluate("document.documentElement.scrollWidth > innerWidth"))
    # the choice is kept after a reload and after visiting another tab
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(500)
    print('7 kept after tab switch', await pg.inner_text('#ptTabs [aria-selected=true]'))
    await pg.reload(); await pg.wait_for_timeout(2500)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); print('7b kept after reload', await pg.inner_text('#ptTabs [aria-selected=true]'))
    # a to-do on Aaj opens its form; back returns to Aaj
    await pts(pg,'today'); await pg.click('.td-row [data-a=go-meas]'); await pg.wait_for_timeout(400)
    print('8 opened form', await pg.locator('#ms_weightKg').count()); await pg.fill('#ms_weightKg','83.5'); await pg.dispatch_event('#ms_weightKg','input'); await pg.go_back(); await pg.wait_for_timeout(500)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    print('8b back on', await pg.inner_text('#ptTabs [aria-selected=true]'), '| draft mark', await pg.locator('.td-row .td-dr').count())
    # tabs with the keyboard
    await pg.focus('#ptTabs [data-pts=plan]'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300); print('9 keyboard', await pg.inner_text('#ptTabs [aria-selected=true]'))
    # English
    await pg.evaluate("localStorage.setItem('arclog_lang','en')"); await pg.reload(); await pg.wait_for_timeout(2500)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pts(pg,'today')
    print('10 english', await pg.locator('#ptTabs [data-pts]').all_inner_texts(), '|', (await pg.inner_text('.pt-todo .h')).replace('\n',' '))
    print('errors', errs); await b.close()
asyncio.run(main())
