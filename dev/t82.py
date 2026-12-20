# v95: training plan. Admin builds a week (days, rest, exercises, sets/target, run km+pace, copy a day, AI paste), sends it;
# client: "naya plan" popup, Workout page "Aaj" card, PT plan card (week strip, Week x/y), start from the plan (targets, run km prefilled), done tick, rest day.
import asyncio, os, sys, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'both','goals':['fatloss'],'level':'beginner','runLevel':'beginner','daysPerWeek':3,'sessionMin':45,'setup':'gym','weightKg':82,'targetKg':75,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','tobacco':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi','age':30,'gender':'Male'}
today=datetime.date.today(); mon=today-datetime.timedelta(days=today.weekday()); START=(mon-datetime.timedelta(days=14)).isoformat()   # 3rd week now
DI=today.weekday()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    errs=[]
    # ---------- admin ----------
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/')
    await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
      D['access/u7']={status:'active',email:'r@x.com',name:'Ravi',phone:'+919811122233',approvedAt:{seconds:s-30*86400},expiresAt:{seconds:s+60*86400},planDays:90,isPTClient:true};
      D['pt/u7']={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5};
      localStorage.setItem('mockDB',JSON.stringify(D));})()""" % json.dumps(A))
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click('[data-c="u7"]'); await ad.wait_for_timeout(500)
    print('A1 tabs', await ad.locator('.seg [data-sec]').all_inner_texts())
    await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(600); await ad.click('[data-sec=tp]'); await ad.wait_for_timeout(800); await ad.screenshot(path=OUT+'/v95-a1-empty.png')
    await ad.click('[data-tpa=new]'); await ad.wait_for_timeout(300)
    print('A2 strip (3 days/week)', await ad.locator('.tp-strip button').all_inner_texts())
    await ad.fill('#tpN','Fat loss · Phase 1'); await ad.fill('#tpS', START); await ad.fill('#tpW','8'); await ad.fill('#tpNote','Pehle 2 hafte weight halka, form par dhyan.')
    # Monday: Push
    await ad.fill('#tpDn','Full body A')
    for q in ['Bench Press (Barbell)','Leg Press']:
      await ad.click('[data-tpa=add]'); await ad.wait_for_timeout(200); await ad.fill('#tpQ', q); await ad.wait_for_timeout(200); await ad.locator('.tp-pick').first.click(); await ad.wait_for_timeout(200)
    await ad.locator('[data-tf=tgt][data-ti="0"]').fill('8-10 reps'); await ad.locator('[data-tf=sets][data-ti="0"]').fill('4'); await ad.locator('[data-tf=note][data-ti="0"]').fill('RPE 7')
    # running item with Running chip
    await ad.click('[data-tpa=add]'); await ad.wait_for_timeout(200); print('A3 picker chips', (await ad.locator('[data-tm]').all_inner_texts())[:3])
    await ad.click('[data-tm=Running]'); await ad.wait_for_timeout(150); await ad.locator('.tp-pick', has_text='Easy Run').click(); await ad.wait_for_timeout(200)
    await ad.locator('[data-tf=km][data-ti="2"]').fill('3'); await ad.locator('[data-tf=pace][data-ti="2"]').fill('7:3')
    await ad.screenshot(path=OUT+'/v95-a2-editor.png', full_page=True)
    await ad.click('[data-tpa=send]'); await ad.wait_for_timeout(400); print('A4 errors', (await ad.inner_text('.tp-err')).replace('\n',' / '))
    await ad.locator('[data-tf=pace][data-ti="2"]').fill('7:30')
    # copy Monday to today's weekday (and Wednesday has 0 items → would error): copy to Wed and today
    for k in sorted({2, DI} - {0}):
      await ad.select_option('#tpCp', str(k)); await ad.click('[data-tpa=copy]'); await ad.wait_for_timeout(250)
      if await ad.locator('.modal [data-ok]').count(): await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(250)
    # Friday (index 4) is on with no items → make it rest unless it's today
    if DI!=4:
      await ad.click('[data-tpd="4"]'); await ad.wait_for_timeout(150)
      if await ad.locator('[data-tpa=rest][aria-checked=false]').count(): await ad.click('[data-tpa=rest]'); await ad.wait_for_timeout(150)
    print('A5 draft badge', await ad.locator('.tp-draft').count(), '| stored', await ad.evaluate("!!localStorage.getItem('arcadm_tp_u7')"))
    await ad.click('[data-tpa=send]'); await ad.wait_for_timeout(800)
    P=await ad.evaluate("__DB['pt/u7/plan/current']"); print('A6 sent', P['name'], P['ver'], P['weeks'], [ (d['name'] or ('rest' if d['rest'] else '?'), len(d['items'])) for d in P['days']], '| v1 copy', await ad.evaluate("!!__DB['pt/u7/plan/v1']"))
    print('A6b run item', [x for x in P['days'][0]['items'] if x.get('k')=='kt'])
    await ad.screenshot(path=OUT+'/v95-a3-sent.png', full_page=True)
    # AI paste
    ai={'name':'AI plan','weeks':4,'days':[{'day':'Mon','name':'Legs','items':[{'name':'Squat (Barbell)','sets':4,'target':'6-8 reps'},{'name':'Unicorn Press','sets':3,'target':'10 reps'}]},{'day':'Tue','rest':True},{'day':'Wed','name':'Run','items':[{'name':'Intervals','sets':6,'km':0.4,'pace':'5:00'}]}]}
    await ad.click('[data-tpa=paste]'); await ad.wait_for_timeout(200); await ad.fill('#tpTx','Here you go:\n```json\n'+json.dumps(ai)+'\n```'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(300)
    if await ad.locator('.modal [data-ok]').count(): await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(300)
    print('A7 pasted', await ad.input_value('#tpN'), '| unmatched shown', await ad.locator('.tp-it .amb').count(), '| toast', await ad.locator('.toast').first.inner_text() if await ad.locator('.toast').count() else '')
    await ad.click('[data-tpa=undo]'); await ad.wait_for_timeout(200); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(300); print('A8 undo →', await ad.input_value('#tpN'))
    await ad.click('[data-tpa=prompt]'); await ad.wait_for_timeout(300); pr=await ad.input_value('.modal textarea'); print('A9 prompt has JSON + list', '"days"' in pr, 'Easy Run' in pr, 'CLIENT PROFILE' in pr); await ad.click('.modal [data-x]')
    # ---------- client ----------
    ctx2=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx2.route('**/*', route)
    pg=await ctx2.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v95@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500095'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v95@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    await pg.evaluate("""(()=>{const n=Date.now(), U='%s'; __DB['pt/'+U]={a:%s, submittedAt:n-20*864e5, updatedAt:n-20*864e5}; __DB['pt/'+U+'/plan/current']=%s; localStorage.removeItem('arclog_pt_'+U);})()""" % (U, json.dumps(A), json.dumps(P)))
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    print('C1 new plan popup', (await pg.inner_text('.modal')).replace('\n',' / ') if await pg.locator('.modal').count() else None); await pg.screenshot(path=OUT+'/v95-c1-popup.png')
    await pg.click('.modal [data-a=later]'); await pg.wait_for_timeout(400)
    print('C2 workout card', (await pg.inner_text('.pl-bar')).replace('\n',' / ')); await pg.screenshot(path=OUT+'/v95-c2-workout.png')
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(200); await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(900); print('C2b popup again?', await pg.locator('.modal').count())
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900); await pts(pg,'wk')
    print('C3 plan card', (await pg.inner_text('.pl-card')).replace('\n',' / ')[:300]); await pg.screenshot(path=OUT+'/v95-c3-pt.png', full_page=True)
    # a rest day in the strip
    rest=[i for i,d in enumerate(P['days']) if d['rest']][0]; await pg.click(f'[data-pld="{rest}"]'); await pg.wait_for_timeout(300); print('C4 rest day', (await pg.inner_text('.pl-rest')).replace('\n',' / '))
    await pg.click(f'[data-pld="{DI}"]'); await pg.wait_for_timeout(300)
    await pg.click('.pl-card [data-a=plStart]'); await pg.wait_for_timeout(700)
    print('C5 active', await pg.evaluate("JSON.stringify({n:App.getS().active.name,plan:App.getS().active.plan,items:App.getS().active.items.map(i=>[i.tgt,i.sets.length,i.sets[0].km||null,i.note||''])})"))
    print('C5b targets shown', await pg.locator('.ex-tgt').all_inner_texts()); await pg.screenshot(path=OUT+'/v95-c5-active.png', full_page=True)
    # finish it quickly: fill bench sets
    await pg.evaluate("(()=>{const A=App.getS().active; A.items.forEach(it=>it.sets.forEach(s=>{ if(s.km){s.r=1500}else{s.w=40;s.r=10} s.done=true;})); App.render()})()"); await pg.wait_for_timeout(200)
    if await pg.locator('#rest [data-r=skip]').count(): await pg.click('#rest [data-r=skip]')
    await pg.click('[data-a=finish]'); await pg.wait_for_timeout(700)
    while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(600); print('C6 done card', (await pg.inner_text('.pl-bar')).replace('\n',' / '))
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600); await pts(pg,'wk'); print('C7 strip today', await pg.locator(f'[data-pld="{DI}"]').inner_text())
    print('errors', errs); await b.close()
asyncio.run(main())
