# v96: PT draft sign on the form card, cancel a plan workout → still ask to update the saved workout, running moved out of Cardio,
# Diet: admin plan editor (targets from form, foods, custom food, options, template, AI paste, send, history), client diet form, "Aaj ka diet" (ticks, swap), check-in diet %.
import asyncio, os, sys, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts, tset
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':82,'targetKg':75,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','tobacco':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi','age':30,'gender':'Male'}
F = {'diet':'veg','meals':4,'dayFood':'8 baje chai biscuit, 10 baje 2 paratha dahi, 2 baje dal chawal, 9 baje roti sabzi','likes':'paneer','avoid':['lactose'],'avoidNote':'doodh se gas','wake':'07:00','sleep':'23:30',
     'trainTime':'evening','cook':'home','outside':'w12','budget':'mid','water':2.5,'tea':2,'supps':['none'],'suppNote':'','note':''}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    # ---------- admin ----------
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/')
    await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
      D['access/u7']={status:'active',email:'r@x.com',name:'Ravi',phone:'+919811122233',approvedAt:{seconds:s-30*86400},expiresAt:{seconds:s+60*86400},planDays:90,isPTClient:true};
      D['pt/u7']={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5}; D['pt/u7/diet/form']={f:%s,at:n-864e5,updatedAt:n-864e5};
      localStorage.setItem('mockDB',JSON.stringify(D));})()""" % (json.dumps(A), json.dumps(F)))
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click('[data-c="u7"]'); await ad.wait_for_timeout(500)
    print('A1 tabs', await ad.locator('.seg [data-sec]').all_inner_texts())
    await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(600); await ad.click('[data-sec=dt]'); await ad.wait_for_timeout(800); await ad.screenshot(path=OUT+'/v96-a1-empty.png', full_page=True)
    print('A1b form summary', (await ad.inner_text('.dp-form summary')).replace('\n',' / '))
    await ad.click('[data-dpa=new]'); await ad.wait_for_timeout(300)
    print('A2 meals (form says 4)', [await x.input_value() for x in await ad.locator('.dp-mn').all()], '| targets', [await x.input_value() for x in await ad.locator('[data-tg]').all()])
    await ad.fill('#dpN','Veg fat loss'); await ad.fill('#dpNote','Tel kam, 3 litre paani.')
    # breakfast option 1: besan chilla 2 + dahi 100 → change qty to 150
    async def add(mi, q):
      await ad.click(f'[data-dpa=food][data-mi="{mi}"]'); await ad.wait_for_timeout(200); await ad.fill('#dpQ', q); await ad.wait_for_timeout(150); await ad.locator('.modal [data-fn]').first.click(); await ad.wait_for_timeout(200)
    await add(0,'besan chilla'); await add(0,'dahi')
    q=ad.locator('.dp-meal[data-mi="0"] [data-q="1"]'); await q.fill('150'); await q.dispatch_event('change'); await ad.wait_for_timeout(200)
    print('A3 option sum', await ad.inner_text('.dp-meal[data-mi="0"] .dp-osum'))
    # option 2 for breakfast: poha + custom food
    await ad.click('[data-dpa=oadd][data-mi="0"]'); await ad.wait_for_timeout(200); await add(0,'poha')
    await ad.click('[data-dpa=custom][data-mi="0"]'); await ad.wait_for_timeout(200)
    await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(100); print('A4 custom err', await ad.inner_text('#dcE'))
    await ad.fill('#dcN','Sattu drink'); await ad.select_option('#dcU','glass'); await ad.fill('#dcK','160'); await ad.fill('#dcP','9'); await ad.fill('#dcC','26'); await ad.fill('#dcF','2'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(200)
    print('A5 opt tabs', await ad.locator('.dp-meal[data-mi="0"] .dp-ot button').all_inner_texts())
    # lunch, snack, dinner
    await add(1,'roti (atta'); await add(1,'dal (cooked'); await add(1,'salad'); await add(2,'roasted chana'); await add(2,'chai'); await add(3,'paneer bhurji'); await add(3,'roti (atta')
    await ad.click('[data-dpa=send]'); await ad.wait_for_timeout(300)
    print('A6 errs?', (await ad.inner_text('.tp-err')).replace('\n',' / ') if await ad.locator('.tp-err').count() else None)
    await ad.screenshot(path=OUT+'/v96-a2-editor.png', full_page=True)
    print('A6b total', (await ad.inner_text('.dp-tot')).replace('\n',' / '), '| draft badge', await ad.locator('.tp-draft').count())
    # template save
    await ad.click('[data-dpa=tsave]'); await ad.wait_for_timeout(200); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(400)
    print('A7 template saved', await ad.evaluate("Object.keys(__DB).filter(k=>k.startsWith('dtpl/')).length"))
    if await ad.locator('.tp-err').count() == 0 or True:
      await ad.click('[data-dpa=send]'); await ad.wait_for_timeout(800)
    D=await ad.evaluate("__DB['pt/u7/diet/current']"); print('A8 sent', D and (D['name'], D['ver'], D['tg'], [(m['name'], len(m['opts']), [len(o['items']) for o in m['opts']]) for m in D['meals']], D['start']), '| v1', await ad.evaluate("!!__DB['pt/u7/diet/v1']"))
    print('A8b item', D['meals'][0]['opts'][1]['items'][-1] if D else None)
    await ad.screenshot(path=OUT+'/v96-a3-sent.png', full_page=True)
    # AI prompt + paste + undo, history
    await ad.click('[data-dpa=prompt]'); await ad.wait_for_timeout(300); pr=await ad.input_value('.modal textarea'); print('A9 prompt', 'DIET FORM' in pr, 'doodh se gas' in pr, '"meals"' in pr, 'Besan chilla [piece]' in pr); await ad.click('.modal [data-x]')
    ai={'name':'AI veg','targets':{'kcal':1700,'protein':120,'carbs':170,'fat':55},'meals':[{'name':'Breakfast','time':'8:00','options':[{'items':[{'food':'Idli','qty':4,'unit':'piece'},{'food':'Sambar','qty':1,'unit':'katori'}]},{'items':[{'food':'Moong chilla special','qty':2,'unit':'piece'}]}]}]}
    await ad.click('[data-dpa=paste]'); await ad.wait_for_timeout(200); await ad.fill('#dpTx','```json\n'+json.dumps(ai)+'\n```'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(300)
    print('A10 pasted', await ad.input_value('#dpN'), await ad.locator('.dp-meal').count(), '| toast', await ad.locator('.toast').first.inner_text() if await ad.locator('.toast').count() else '')
    await ad.click('[data-dpa=undo]'); await ad.wait_for_timeout(200); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(300); print('A11 undo →', await ad.input_value('#dpN'))
    await ad.click('[data-dpa=hist]'); await ad.wait_for_timeout(400); print('A12 history', (await ad.inner_text('.modal .dp-h summary')).replace('\n',' / ')); await ad.click('.modal .sheet', position={'x':5,'y':5}); await ad.keyboard.press('Escape'); await ad.go_back(); await ad.wait_for_timeout(300)
    # ---------- client ----------
    ctx2=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx2.route('**/*', route)
    pg=await ctx2.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)+' @ '+(e.stack or '')[:300]))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v96@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500096'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v96@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    # (1) assessment draft sign
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(400)
    await pg.fill('#ptN','Ravi K'); await pg.go_back(); await pg.wait_for_timeout(500)
    print('C1 PT home draft sign', (await pg.inner_text('.pt-dsign')).replace('\n',' ') if await pg.locator('.pt-dsign').count() else None, '| btn', await pg.inner_text('[data-a=go-form]'))
    await pg.screenshot(path=OUT+'/v96-c1-draftsign.png')
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(600); print('C1b workout bar', (await pg.inner_text('.pt-bar b')) if await pg.locator('.pt-bar').count() else None)
    # assessment submitted + diet form draft
    await pg.evaluate("""(()=>{const n=Date.now(), U='%s'; __DB['pt/'+U]={a:%s, submittedAt:n-20*864e5, updatedAt:n-20*864e5}; localStorage.removeItem('arclog_pt_'+U); localStorage.removeItem('arclog_ptd_'+U+'_form');})()""" % (U, json.dumps(A)))
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(900)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600)
    print('C2 diet form card', (await pg.inner_text('.td-row:has([data-a=go-diet])')).replace('\n',' / ')[:160])
    await pg.click('[data-a=go-diet]'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+'/v96-c2-dietform.png', full_page=True)
    await pg.click('[data-k=meals] [data-v="4"]'); await pg.go_back(); await pg.wait_for_timeout(400)
    print('C3 diet draft sign', await pg.locator('.td-row:has([data-a=go-diet]) .td-dr').count(), '| btn', await pg.inner_text('[data-a=go-diet]'))
    await pg.click('[data-a=go-diet]'); await pg.wait_for_timeout(400)
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(300); print('C4 errors', [t for t in await pg.locator('.pt-err').all_inner_texts() if t][:6])
    await pg.click('[data-k=diet] [data-v=veg]'); await pg.fill('#dfDay', F['dayFood']); await pg.click('[data-k=avoid] [data-v=other]'); await tset(pg,'dfWk','07:00'); await tset(pg,'dfSl','23:30')
    await pg.click('[data-k=trainTime] [data-v=evening]'); await pg.click('[data-k=cook] [data-v=home]'); await pg.click('[data-k=outside] [data-v=w12]'); await pg.click('[data-k=budget] [data-v=mid]')
    await pg.fill('#dfWt','2.5'); await pg.fill('#dfTe','2'); await pg.click('[data-k=supps] [data-v=whey]')
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(300); print('C5 other needs note', [t for t in await pg.locator('.pt-err').all_inner_texts() if t])
    await pg.fill('#dfAv','mushroom'); await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(800)
    print('C6 saved', await pg.evaluate(f"JSON.stringify(__DB['pt/{U}/diet/form'].f)"))
    await pts(pg,'rep'); print('C6b card', (await pg.inner_text('.dt-fcard')).replace('\n',' / ')[:200])
    # diet plan arrives
    await pg.evaluate("""(()=>{const U='%s'; __DB['pt/'+U+'/diet/current']=%s; localStorage.removeItem('arclog_pt_'+U);})()""" % (U, json.dumps(D)))
    await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(900)
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600); await pts(pg,'diet')
    print('C7 diet card', (await pg.inner_text('#dtCard')).replace('\n',' / ')[:260]); await pg.screenshot(path=OUT+'/v96-c3-diet.png', full_page=True)
    await pg.locator('[data-dm="0"]').click(); await pg.wait_for_timeout(300); await pg.locator('[data-dm="1"]').click(); await pg.wait_for_timeout(300)
    await pg.locator('[data-ds="0"]').click(); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v96-c4-swap.png'); await pg.locator('.modal [data-op="1"]').click(); await pg.wait_for_timeout(400)
    tid=datetime.date.today().isoformat()
    print('C8 log', await pg.evaluate(f"JSON.stringify(__DB['pt/{U}/dlog/{tid}'])"), '| totals', (await pg.inner_text('.dt-tot')).replace('\n',' '))
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(500); print('C9 workout diet bar', (await pg.inner_text('.dt-bar')).replace('\n',' / ')); await pg.screenshot(path=OUT+'/v96-c5-workout.png')
    await pg.click('[data-a=dtGo]'); await pg.wait_for_timeout(700); print('C9b went to', await pg.evaluate("App && document.querySelector('#dtCard') ? 'diet card' : 'none'"))
    # check-in shows diet %: make the form 2 weeks old so a check-in is due
    await pg.evaluate("""(()=>{const U='%s', S0=new Date(); S0.setHours(0,0,0,0); S0.setDate(S0.getDate()-S0.getDay()); const k=d=>{const x=new Date(S0); x.setDate(S0.getDate()-d); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
      const P=JSON.parse(localStorage.getItem('arclog_pt_'+U)); P.diet.start=k(8); localStorage.setItem('arclog_pt_'+U, JSON.stringify(P)); __DB['pt/'+U+'/diet/current'].start=k(8); localStorage.setItem('mockDB', JSON.stringify(__DB));
      const L=JSON.parse(localStorage.getItem('arclog_dl_'+U)||'{}'); L[k(0)]={ver:2,pick:{},done:[0,1,2,3],n:4,at:1}; L[k(1)]={ver:2,pick:{},done:[0,2],n:4,at:1}; L[k(3)]={ver:2,pick:{},done:[1],n:4,at:1}; localStorage.setItem('arclog_dl_'+U, JSON.stringify(L)); })()""" % U)
    await pg.reload(); await pg.wait_for_timeout(2500); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(500); await pts(pg,'today')
    if await pg.locator('[data-a=go-ci]').count():
      await pg.click('[data-a=go-ci]'); await pg.wait_for_timeout(400); print('C10 ci diet', (await pg.inner_text('.dt-ci')).replace('\n',' ') if await pg.locator('.dt-ci').count() else None); await pg.screenshot(path=OUT+'/v96-c6-ci.png', full_page=True); await pg.go_back(); await pg.wait_for_timeout(300)
    else: print('C10 no check-in due today')
    # (2) cancel a saved-plan workout after changing exercises
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    rid=await pg.evaluate("App.getS().routines[0].id"); n0=await pg.evaluate("App.getS().routines[0].items.length")
    await pg.evaluate("(()=>{const S=App.getS(), r=S.routines[0], L=App.lib(); S.active={id:'a1',rid:r.id,name:r.name,start:Date.now()-6e5,items:r.items.slice(1).map(it=>({ex:it.ex,sets:[{w:null,r:null,done:false}]})).concat([{ex:L.find(e=>e.name==='Pull-up').id,sets:[{w:null,r:null,done:false}]}])}; App.render();})()"); await pg.wait_for_timeout(400)
    await pg.click('[data-a=cancel]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-ok], .modal [data-a=ok], .modal .btn.red'); await pg.wait_for_timeout(700)
    print('C11 ask after cancel', (await pg.inner_text('.modal')).replace('\n',' / ') if await pg.locator('.modal').count() else None); await pg.screenshot(path=OUT+'/v96-c7-cancel.png')
    await pg.click('.modal [data-a=addPlan]'); await pg.wait_for_timeout(400)
    print('C12 routine now', n0, '→', await pg.evaluate("App.getS().routines[0].items.map(i=>App.lib().find(e=>e.id===i.ex).name).join(', ')"))
    # (3) running library + old data migration
    print('C13 running list', await pg.evaluate("App.lib().filter(e=>e.muscle==='Running'&&!e.hidden).map(e=>e.name).join(' | ')"))
    print('C13b cardio', await pg.evaluate("App.lib().filter(e=>e.muscle==='Cardio'&&!e.hidden).map(e=>e.name).join(' | ')"))
    print('C14 migrate', await pg.evaluate("""(()=>{const L=App.lib(), id=n=>L.find(e=>e.imgName===n||e.name===n).id, S=App.getS(); const d=JSON.parse(JSON.stringify(S)); delete d.mig96;
      d.workouts=[{id:'w1',name:'Cardio',start:Date.now()-864e5,end:Date.now()-864e5+3e6,items:[{ex:id('Treadmill Run (minutes)'),sets:[{r:30,done:true}]},{ex:id('Sprint (meters)'),sets:[{r:200,done:true}]},{ex:id('Treadmill Walk (minutes)'),sets:[{r:20,done:true}]}]}];
      d.routines=[{id:'r9',name:'Cardio day',items:[{ex:id('Treadmill Run (minutes)'),sets:2}]}]; App.setS(d,true); const S2=App.getS(), w=S2.workouts.find(x=>x.id==='w1');
      return JSON.stringify({w:w.items.map(i=>[L.find(e=>e.id===i.ex).name,i.sets[0]]), r:S2.routines.find(x=>x.id==='r9').items.map(i=>L.find(e=>e.id===i.ex).name), flag:S2.mig96}); })()"""))
    print('errors', errs); await b.close()
asyncio.run(main())
