# v101: admin client page sorted (PT tab with sub-pages Overview / Check-ins / Training / Diet / Form, to-do list, tidy weekly check-in cards),
# default welcome message (admin card + client popup), training plan 1 week by default + "next week" draft + weekly training AI prompt,
# diet: a sabzi without roti / rice is flagged and blocks the send.
import asyncio, os, sys, json, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':82,'targetKg':75,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi Kumar','age':30,'gender':'Male'}
def sun(k):
  d=datetime.date.today(); d=d-datetime.timedelta(days=(d.weekday()+1)%7)-datetime.timedelta(days=7*k); return d.isoformat()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    await ctx.grant_permissions(['clipboard-read','clipboard-write'])
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/')
    CI={sun(1):{'week':1,'weightKg':81.2,'energy':4,'pain':False,'painNote':'','feedback':'right','feedbackNote':'','nextDays':4,'nextNote':'','dietPct':72,'dietDone':20,'dietTot':28},
        sun(0):{'week':2,'weightKg':80.4,'energy':3,'pain':True,'painNote':'left knee thoda dard','feedback':'hard','feedbackNote':'legs bahut tough','nextDays':3,'nextNote':'Friday busy'}}
    await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
      D['access/u7']={status:'active',email:'r@x.com',name:'Ravi',phone:'+919811122233',approvedAt:{seconds:s-30*86400},expiresAt:{seconds:s+60*86400},planDays:90,isPTClient:true,ptAt:{seconds:s-25*86400}};
      D['pt/u7']={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5};
      const CI=%s; for(const k in CI) D['pt/u7/checkins/'+k]={...CI[k],at:n,updatedAt:n};
      D['pt/u7/plan/current']={name:'Fat loss · Week 1',start:'%s',weeks:1,note:'',ver:1,sentAt:n-8*864e5,by:'a',days:[{rest:false,name:'Push',note:'',items:[{ex:'x0',name:'Bench Press (Barbell)',muscle:'Chest',k:'wr',sets:4,tgt:'8-10 reps',note:''}]},{rest:true,name:'',note:'',items:[]},{rest:false,name:'Legs',note:'',items:[{ex:'x0',name:'Leg Press',muscle:'Legs',k:'wr',sets:3,tgt:'10 reps',note:''}]},{rest:true},{rest:true},{rest:true},{rest:true}]};
      D['users/u7']={custom:[]}; const L=n-2*864e5; D['users/u7/workouts/w1']={id:'w1',name:'Push',start:L,end:L+3600e3,items:[{ex:'x0',sets:[{w:40,r:10,done:true},{w:40,r:9,done:true}]}]};
      localStorage.setItem('mockDB',JSON.stringify(D));})()""" % (json.dumps(A), json.dumps(CI), (datetime.date.today()-datetime.timedelta(days=datetime.date.today().weekday()+7)).isoformat()))
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click('[data-c="u7"]'); await ad.wait_for_timeout(500)
    print('A1 main tabs', await ad.locator('.cp > .seg [data-sec]').all_inner_texts())
    await ad.click('.cp > .seg [data-sec=pt]'); await ad.wait_for_timeout(1200)
    print('A2 PT sub tabs', await ad.locator('.seg2 [data-sec]').all_inner_texts(), '| on', await ad.inner_text('.seg2 [aria-selected=true]'))
    print('A3 to-do', [t.replace('\n',' / ') for t in await ad.locator('.ov-r').all_inner_texts()])
    print('A4 welcome card', (await ad.inner_text('.wl-card')).replace('\n',' / ')[:120])
    await ad.screenshot(path=OUT+'/v101-a1-overview.png', full_page=True)
    await ad.click('.seg2 [data-sec=ci]'); await ad.wait_for_timeout(900)
    print('A5 check-in cards', await ad.locator('.ci2').count(), '| open', await ad.locator('.ci2[open]').count(), '| chips', (await ad.locator('.ci2').first.locator('summary').inner_text()).replace('\n',' / '))
    print('A5b sections', await ad.locator('.ci2[open] .ci2-s h4').all_inner_texts())
    await ad.screenshot(path=OUT+'/v101-a2-checkins.png', full_page=True)
    await ad.click('.cp > .seg [data-sec=wk]'); await ad.wait_for_timeout(500); await ad.click('.cp > .seg [data-sec=pt]'); await ad.wait_for_timeout(900)
    print('A6 PT remembers sub page', await ad.inner_text('.seg2 [aria-selected=true]'))
    await ad.click('.seg2 [data-sec=tp]'); await ad.wait_for_timeout(900)
    print('A7 weekly card', (await ad.inner_text('.tp-wk')).replace('\n',' / ')[:200])
    await ad.click('[data-tpa=wprompt]'); await ad.wait_for_timeout(700); pr=await ad.input_value('.modal textarea')
    print('A8 training prompt', 'LAST WEEK\'S PLAN' in pr, 'Bench Press (Barbell) 4 sets' in pr, 'left knee' in pr, 'Fit exactly 3 training days' in pr, '"weeks": 1' in pr)
    await ad.click('.modal [data-x]'); await ad.wait_for_timeout(300)
    await ad.click('[data-tpa=next]'); await ad.wait_for_timeout(400)
    print('A9 next week draft: start', await ad.input_value('#tpS'), 'weeks', await ad.input_value('#tpW'), '| draft', await ad.locator('.tp-draft').count())
    await ad.screenshot(path=OUT+'/v101-a3-training.png', full_page=True)
    # welcome default sheet
    await ad.click('.seg2 [data-sec=pt]'); await ad.wait_for_timeout(900); await ad.click('[data-wl]'); await ad.wait_for_timeout(300)
    print('A10 welcome sheet', (await ad.inner_text('.modal .meta')).split('\n')[0][:90], '| prefilled', (await ad.input_value('.modal textarea'))[:20])
    await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(400); print('A10b unchanged default →', await ad.evaluate("JSON.stringify((__DB['pt/u7']||{}).welcome||null)"))
    # diet sabzi rule
    await ad.click('.seg2 [data-sec=dt]'); await ad.wait_for_timeout(900); await ad.click('[data-dpa=new]'); await ad.wait_for_timeout(300)
    async def add(mi, q):
      await ad.click(f'[data-dpa=food][data-mi="{mi}"]'); await ad.wait_for_timeout(200); await ad.fill('#dpQ', q); await ad.wait_for_timeout(150); await ad.locator('.modal [data-fn]').first.click(); await ad.wait_for_timeout(200)
    for mi,q in [(0,'poha'),(1,'mixed veg'),(2,'roasted chana'),(3,'dal (cooked'),(3,'chawal')]: await add(mi,q)
    print('A11 warn on lunch', await ad.locator('.dp-meal[data-mi="1"] .dp-warn').count(), '| dinner (dal+chawal) warn', await ad.locator('.dp-meal[data-mi="3"] .dp-warn').count())
    await ad.click('[data-dpa=send]'); await ad.wait_for_timeout(300); print('A12 send blocked', (await ad.inner_text('.tp-err')).replace('\n',' / '))
    await add(1,'roti (atta'); await ad.click('[data-dpa=send]'); await ad.wait_for_timeout(700)
    print('A13 sent after roti', await ad.evaluate("!!__DB['pt/u7/diet/current']"))
    await ad.screenshot(path=OUT+'/v101-a4-diet.png', full_page=True)
    await ad.click('[data-dpa=prompt]') if await ad.locator('[data-dpa=prompt]').count() else None; await ad.wait_for_timeout(300)
    if await ad.locator('.modal textarea').count(): print('A14 diet prompt rule', 'never served alone' in await ad.input_value('.modal textarea')); await ad.click('.modal [data-x]')
    # ---------- client: default welcome popup ----------
    ctx2=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx2.route('**/*', route)
    pg=await ctx2.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html?defwel=1'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v101@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Neha Singh'); await pg.fill('#aAge','27'); await pg.click('[data-gfor=aGender] [data-gv="Female"]'); await pg.fill('#aPhone','9876500101'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v101@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/{U}')}})()"); await pg.wait_for_timeout(2500)
    print('C0 v102: no popup on the Workout tab', await pg.locator('.modal .wel').count()); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200)
    print('C1 default popup', (await pg.inner_text('.modal .wel')).replace('\n',' / ')[:110] if await pg.locator('.modal .wel').count() else None)
    await pg.screenshot(path=OUT+'/v101-c1-welcome.png')
    if await pg.locator('.modal [data-a=ok]').count(): await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1000)
    print('C2 coach card', (await pg.inner_text('.coach-card')).replace('\n',' / ')[:120] if await pg.locator('.coach-card').count() else None)
    await pg.reload(); await pg.wait_for_timeout(2500); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1000); print('C3 popup again after reload?', await pg.locator('.modal .wel').count())
    await pg.evaluate(f"(()=>{{__DB['pt/{U}']={{...(__DB['pt/{U}']||{{}}),welcome:{{text:'Neha, custom hello from coach',at:Date.now()}}}}; localStorage.removeItem('arclog_pt_{U}'); localStorage.setItem('mockDB', JSON.stringify(__DB));}})()"); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    await pg.wait_for_timeout(600)
    print('C4 custom popup', (await pg.inner_text('.modal .wel-tx')) if await pg.locator('.modal .wel-tx').count() else None)
    print('errors', errs); await b.close()
asyncio.run(main())
