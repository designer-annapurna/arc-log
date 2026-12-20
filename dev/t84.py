# v97: assessment report title has the name and starts closed; form card tags: goals line, then the rest on a new line; admin send box at the end (not sticky), Draft hatao as a button.
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'both','goals':['fatloss','stamina'],'level':'beginner','runLevel':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':82,'targetKg':75,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','tobacco':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi Kumar','age':30,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/')
    await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
      D['access/u7']={status:'active',email:'r@x.com',name:'Ravi',phone:'+919811122233',approvedAt:{seconds:s-30*86400},expiresAt:{seconds:s+60*86400},planDays:90,isPTClient:true};
      D['pt/u7']={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5}; D['pt/u7/reports/form']={text:'Bahut badhiya shuruaat.',at:n};
      localStorage.setItem('mockDB',JSON.stringify(D));})()""" % json.dumps(A))
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click('[data-c="u7"]'); await ad.wait_for_timeout(500)
    await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(600); await ad.click('[data-sec=pf]'); await ad.wait_for_timeout(800); print('A1 admin report label', [t for t in await ad.locator('.rp-h b').all_inner_texts()])
    await ad.click('[data-sec=tp]'); await ad.wait_for_timeout(600); await ad.click('[data-tpa=new]'); await ad.wait_for_timeout(300)
    for q in ['Bench Press (Barbell)','Leg Press','Lat Pulldown']:
      await ad.click('[data-tpa=add]'); await ad.wait_for_timeout(200); await ad.fill('#tpQ', q); await ad.wait_for_timeout(150); await ad.locator('.tp-pick').first.click(); await ad.wait_for_timeout(200)
    await ad.evaluate("scrollTo(0, 900)"); await ad.wait_for_timeout(300); await ad.screenshot(path=OUT+'/v97-a-mid.png')
    pos=await ad.evaluate("getComputedStyle(document.querySelector('.tp-send')).position"); print('A2 send position', pos)
    await ad.evaluate("scrollTo(0, document.body.scrollHeight)"); await ad.wait_for_timeout(300); await ad.screenshot(path=OUT+'/v97-a-end.png')
    ctx2=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx2.route('**/*', route)
    pg=await ctx2.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v97@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500097'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v97@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    await pg.evaluate("""(()=>{const n=Date.now(), U='%s'; __DB['pt/'+U]={a:%s, submittedAt:n-2*864e5, updatedAt:n-2*864e5}; __DB['pt/'+U+'/reports/form']={text:'Bahut badhiya shuruaat. Roz 8k steps.',at:n}; localStorage.removeItem('arclog_pt_'+U);})()""" % (U, json.dumps(A)))
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(900)
    for i in range(2):
      await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pts(pg,'rep')
      print('C%d report' % (i+1), (await pg.inner_text('.rp-card summary')).replace('\n',' / '), '| open', await pg.locator('.rp-card details[open]').count())
      await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pts(pg,'rep')
    print('C3 tag rows', [t.replace('\n',' | ') for t in await pg.locator('.pf-card .pf-tags').all_inner_texts()])
    await pg.locator('.rp-card').screenshot(path=OUT+'/v97-c-report.png'); await pg.locator('.pf-card').screenshot(path=OUT+'/v97-c-form.png')
    print('errors', errs); await b.close()
asyncio.run(main())
