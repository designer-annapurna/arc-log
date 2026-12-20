# v102: PT tabs Aaj / Workout / Diet / Progress / Reports (forms at the end of Workout and Diet too), diet ticks update, back from profile returns to the diet form,
# welcome popup only in the PT tab, PT tour (auto once + again from the PT page and More), check-in draft sign, diet form card layout.
import asyncio, os, sys, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':82,'targetKg':75,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Neha Singh','age':27,'gender':'Female'}
F = {'diet':'nonveg','meals':4,'dayFood':'8 baje chai biscuit, 10 baje 2 paratha dahi, 2 baje dal chawal, 9 baje roti sabzi','likes':'paneer','avoid':['lactose','nuts'],'avoidNote':'doodh se gas hoti hai aur peanuts se allergy','wake':'07:00','sleep':'23:30',
     'trainTime':'evening','cook':'pg','outside':'w35','budget':'mid','water':2.5,'tea':2,'supps':['whey','creatine','multi'],'suppNote':'','note':''}
D = {'name':'Veg fat loss','note':'Tel kam.','start':'2026-12-01','ver':2,'sentAt':0,'tg':{'kcal':1800,'p':120,'c':180,'f':55},'meals':[
  {'name':'Breakfast','time':'08:00','note':'','opts':[{'note':'','items':[{'n':'Poha','q':1,'u':'plate','kcal':250,'p':5,'c':42,'f':7}]},{'note':'','items':[{'n':'Idli','q':3,'u':'piece','kcal':174,'p':6,'c':36,'f':0.6}]}]},
  {'name':'Lunch','time':'13:30','note':'','opts':[{'note':'','items':[{'n':'Roti (atta, plain)','q':2,'u':'piece','kcal':170,'p':6,'c':36,'f':1},{'n':'Dal (cooked, tadka)','q':1,'u':'katori','kcal':150,'p':9,'c':22,'f':3}]}]}]}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    q=os.environ.get('Q','')
    await pg.goto('http://app.test/index.html'+q); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v102@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Neha Singh'); await pg.fill('#aAge','27'); await pg.click('[data-gfor=aGender] [data-gv="Female"]'); await pg.fill('#aPhone','9876500102'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    await pg.evaluate("(()=>{const S=App.getS(); S.settings.tourSeen=Date.now(); App.setS(S,true);})()")
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v102@x.com').split('/')[1]")
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(); Object.assign(__DB['access/'+U],{isPTClient:true,ptAt:n});
      __DB['pt/'+U]={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5}; const d=%s; d.sentAt=n; __DB['pt/'+U+'/diet/current']=d; __DB['pt/'+U+'/diet/form']={f:%s,at:n,updatedAt:n};
      localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/'+U);})()""" % (U, json.dumps(A), json.dumps(D), json.dumps(F)))
    await pg.wait_for_timeout(1500); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    print('1 popup on workout tab?', await pg.locator('.modal .wel').count(), '| app tour', await pg.locator('#tour').count())
    if await pg.locator('#tour').count(): await pg.click('#tour [data-t=skip]'); await pg.wait_for_timeout(500)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1500)
    print('2 popup on PT tab', await pg.locator('.modal .wel').count())
    if await pg.locator('.modal [data-a=ok]').count(): await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(2500)
    print('3 PT tour auto', await pg.locator('#tour').count(), (await pg.inner_text('#tour .tour-t')) if await pg.locator('#tour').count() else '')
    steps=[]
    for i in range(15):
      if not await pg.locator('#tour').count(): break
      steps.append((await pg.inner_text('#tour .tour-t'), await pg.evaluate("document.querySelector('#ptTabs [aria-selected=true]')?.dataset.pts||''")))
      if i==4: await pg.screenshot(path=OUT+'/v102-tour.png')
      await pg.click('#tour [data-t=next], #tour [data-t=done]'); await pg.wait_for_timeout(500)
    print('3b steps', steps, '| after: tab', await pg.evaluate("history.state && history.state.t"))
    print('4 tabs', await pg.locator('#ptTabs [data-pts]').all_inner_texts())
    await pg.click('[data-pts=wk]'); await pg.wait_for_timeout(400); print('5 workout page cards', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim())"))
    await pg.click('[data-pts=diet]'); await pg.wait_for_timeout(400); print('6 diet page cards', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim())"))
    # diet tick
    await pg.locator('[data-dm="0"]').click(); await pg.wait_for_timeout(500)
    print('7 tick updates', await pg.locator('.dt-m.done').count(), '|', (await pg.inner_text('.dt-tot')).replace('\n',' '))
    await pg.locator('[data-dm="1"]').click(); await pg.wait_for_timeout(500); print('7b second tick', await pg.locator('.dt-m.done').count())
    await pg.screenshot(path=OUT+'/v102-diet.png', full_page=True)
    # diet form → profile → back
    await pg.click('[data-a=go-diet]'); await pg.wait_for_timeout(500); await pg.click('[data-k=meals] [data-v="4"]'); await pg.wait_for_timeout(200)
    await pg.click('#profBtn'); await pg.wait_for_timeout(600); print('8 on profile', await pg.evaluate("JSON.stringify(history.state)"))
    await pg.go_back(); await pg.wait_for_timeout(700); print('8b back →', await pg.evaluate("JSON.stringify(history.state)"), '| diet form?', await pg.locator('#dfDay').count())
    # check-in draft sign: make one due
    if await pg.locator('#dfDay').count(): await pg.go_back(); await pg.wait_for_timeout(500)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(500); await pg.click('[data-pts=today]'); await pg.wait_for_timeout(400)
    await pg.click('.pt-todo [data-a=go-ci]'); await pg.wait_for_timeout(500); await pg.fill('[data-f=weightKg]','81'); await pg.go_back(); await pg.wait_for_timeout(600)
    print('9 to-do rows', [t.replace('\n',' / ') for t in await pg.locator('.td-row').all_inner_texts()], '| draft rows', await pg.locator('.td-row.has-dr').count())
    print('9b', await pg.locator('.pt-todo').count(), await pg.locator('.modal').count(), await pg.locator('#tour').count()); await pg.screenshot(path=OUT+'/v102-todo.png')
    await pg.click('[data-pts=rep]'); await pg.wait_for_timeout(400); await pg.evaluate("document.querySelector('.dt-fcard')?.scrollIntoView()"); await pg.screenshot(path=OUT+'/v102-dietform.png')
    print('10 reports cards', await pg.evaluate("[...document.querySelectorAll('#ptSec > .card')].map(c=>c.className.replace('card','').trim())"))
    await pg.click('[data-pts=today]'); await pg.wait_for_timeout(300); await pg.click('[data-a=ptTour]'); await pg.wait_for_timeout(500); print('11 replay tour', await pg.locator('#tour').count()); await pg.click('#tour [data-t=skip]'); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(400); print('12 More PT tour button', await pg.locator('[data-a=ptTourM]').count())
    print('errors', errs); await b.close()
asyncio.run(main())
