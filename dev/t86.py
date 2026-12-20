# v99: fixes found in the v98 live test.
# 1 new PT client: tour first, then the welcome popup right after the tour ends
# 2 PT tab before the form: coach card shows
# 3 report card target counts from the PT start, not from the 1st of the month
# 4 signup text no longer says "free"
# 5 admin: approve with "PT client bhi banao" opens the welcome sheet; welcome pill sits on the right
import asyncio, os, sys, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
import re
ADM=re.search(r"const ADMIN = '([^']+)'", open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','cloud.js'),encoding='utf8').read()).group(1)  # the admin login, read from the app
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':84,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Test Client','age':28,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html?tour=1'); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.setItem('mockNoAuto','1')")
    await pg.click('#tSignup'); print('S1 signup text', await pg.inner_text('#auth'))
    await pg.fill('#aEmail','v99@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Test Client'); await pg.fill('#aAge','28'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9000000099'); await pg.click('#aGo'); await pg.wait_for_timeout(2500)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v99@x.com').split('/')[1]")
    # admin approves 30 days with PT and sends a welcome
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(), s=Math.floor(n/1000);
      Object.assign(__DB['access/'+U],{status:'active',approvedAt:n,isPTClient:true,ptAt:n,unlimited:false,expiresAt:{seconds:s+30*86400}});
      __DB['config/app']={wa:'919876543210'};
      localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/'+U);})()""" % U)
    await pg.wait_for_timeout(4000)
    print('T1 tour shown', await pg.locator('#tour').count(), '| welcome during tour', await pg.locator('.modal .wel').count())
    # coach sends the welcome while the client is still in the tour (the app already loaded PT once)
    await pg.evaluate("(()=>{const U='%s'; __DB['pt/'+U]={welcome:{text:'Namaste Test! PT me swagat hai.',at:Date.now()}}; localStorage.setItem('mockDB', JSON.stringify(__DB));})()" % U)
    if await pg.locator('#tour').count():
      await pg.click('#tour [data-t=skip]'); await pg.wait_for_timeout(1500)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200)  # v102: the popup shows only in the PT tab
    print('T2 welcome after tour', await pg.locator('.modal .wel').count())
    await pg.screenshot(path=OUT+'/v99-1-welcome-after-tour.png')
    await pg.go_back(); await pg.wait_for_timeout(1800)
    print('T3 v102 PT tour after the welcome', await pg.locator('#tour').count())
    if await pg.locator('#tour').count(): await pg.click('#tour [data-t=skip]'); await pg.wait_for_timeout(600)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900)
    print('C1 pre-form coach card', await pg.locator('.coach-card').count(), '| form button', await pg.locator('[data-a=go-form]').count(), '| popup again', await pg.locator('.modal .wel').count())
    await pg.screenshot(path=OUT+'/v99-2-preform.png')
    # form sent today, 1 workout today → target from today, not from the 1st
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(); Object.assign(__DB['pt/'+U],{a:%s,submittedAt:n,updatedAt:n});
      const S=App.getS(); S.workouts.push({id:'w1',name:'Full body',start:n-3600e3,end:n-1800e3,items:[{ex:'x0',sets:[{w:40,r:10,done:true}]}]}); App.setS(S,true);
      localStorage.removeItem('arclog_pt_'+U); localStorage.setItem('mockDB', JSON.stringify(__DB));})()""" % (U, json.dumps(A)))
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(400)
    await pts(pg,'prog')
    rc=(await pg.inner_text('.mr-card')).replace('\n',' / ')
    print('R1 report card', rc[:200])
    import re; print('R1b target', re.findall(r'target (\d+)', rc), '| score', re.findall(r'(\d+)% / Consistency', rc))
    # admin: approve a pending client with "PT client bhi banao" → welcome sheet opens with the client's own name
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/'); await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','%s'); localStorage.removeItem('mockCur:arc-admin');
      const D=JSON.parse(localStorage.getItem('mockDB')); D['access/u8']={status:'pending',email:'neha@x.com',name:'Neha Sharma',phone:'+919800000008',createdAt:{seconds:Math.floor(Date.now()/1000)-600}}; localStorage.setItem('mockDB',JSON.stringify(D));})()""" % ADM)
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1800)
    if await ad.locator('[data-ct=pending]').count(): await ad.click('[data-ct=pending]'); await ad.wait_for_timeout(300)
    await ad.click('[data-c="u8"]'); await ad.wait_for_timeout(600)
    await ad.click('[data-d="30"]'); await ad.check('#aPT'); await ad.click('[data-go]'); await ad.wait_for_timeout(1800)
    tx=await ad.locator('.modal textarea').count()
    print('A1 v101: no welcome sheet after approve+PT (default message is used)', tx)
    if await ad.locator('[data-sec=pt]').count():
      await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(900)
      card=await ad.locator('.wl-card').bounding_box(); pill=await ad.locator('.wl-card [data-wl]').bounding_box()
      print('A2 pill on the right', round(card['x']+card['width']-(pill['x']+pill['width'])) < 40)
      await ad.locator('.wl-card').screenshot(path=OUT+'/v99-a2-pill.png')
    print('errors', errs)
    await b.close()
asyncio.run(main())
