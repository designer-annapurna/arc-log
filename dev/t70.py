# v80: workout page (last workout stat, search behind a button), notes in the running workout + Note toggle,
# PT: accident option, no tobacco, habits hidden on the PT home, admin report → client sees it; admin last workout day
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['muscle'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':72,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['accident'],'injuryNote':'Bike accident 2 mahine pehle','conditions':['none'],'smoke':'some','alcohol':'none','habitNote':'','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi','age':30,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v80@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500080'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    await pg.evaluate("(()=>{const S=App.getS(),L=App.lib(),id=n=>(L.find(e=>(e.imgName||e.name)===n)||L.find(e=>e.name===n)).id,rt=(name,l)=>({id:Math.random().toString(36).slice(2),name,items:l.map(n=>({ex:id(n),sets:3}))}); S.routines=[rt('Push day',['Bench Press (Barbell)','Incline Bench Press (Dumbbell)','Dumbbell Shoulder Press','Lateral Raise','Tricep Pushdown']),rt('Pull day',['Lat Pulldown','Seated Cable Row','One-arm Dumbbell Row','Face Pull','Dumbbell Curl']),rt('Leg day',['Hack Squat','Leg Press','Romanian Deadlift','Lying Leg Curl','Standing Calf Raise'])]; App.render()})()"); await pg.wait_for_timeout(300)   # the 3 plans new users had before v91
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v80@x.com').split('/')[1]")
    # 1 workout page
    await pg.evaluate("""(()=>{const S=App.getS(); const n=Date.now(); S.workouts.push({id:'h1',name:'Shoulder',start:n-26*3600e3,end:n-25*3600e3,items:[]},{id:'h0',name:'Back',start:n-50*3600e3,end:n-49*3600e3,items:[]}); S.routines[0].items[0].note='Seat 4 par, grip wide'; App.render()})()""")
    await pg.wait_for_timeout(300); print('1 hero', (await pg.inner_text('.h2-main')).replace('\n',' / '), '| search box', await pg.locator('#rQ').count(), '| last card', await pg.locator('.hero-last').count())
    await pg.screenshot(path=OUT+'/v80-1-workout.png')
    await pg.click('[data-a=rSearch]'); await pg.wait_for_timeout(300); print('1b box', await pg.locator('#rQ').count(), 'focused', await pg.evaluate("document.activeElement.id"))
    await pg.fill('#rQ','leg'); await pg.wait_for_timeout(200); print('1c cards', await pg.locator('#rcList .rcard').count()); await pg.screenshot(path=OUT+'/v80-1b-search.png')
    await pg.click('[data-a=rSearch]'); await pg.wait_for_timeout(300); print('1d closed', await pg.locator('#rQ').count(), 'cards', await pg.locator('#rcList .rcard').count())
    await pg.click('.h2-last'); await pg.wait_for_timeout(300); print('1e opens', await pg.evaluate("JSON.stringify(history.state)")); await pg.go_back(); await pg.wait_for_timeout(300); print('1f back to', await pg.evaluate('JSON.stringify(history.state)')); await pg.go_back(); await pg.wait_for_timeout(300)
    # 2 running workout: saved note shows, Note button behind toggle
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=start]'); await pg.wait_for_timeout(500)
    print('2 note strip', await pg.locator('.note-strip').first.inner_text() if await pg.locator('.note-strip').count() else None, '| note btns', await pg.locator('[data-a=note]').count())
    await pg.locator('[data-a=more]').first.click(); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v80-2-toggles.png')
    await pg.click('.modal input[data-t=notes]'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    print('2b note btns', await pg.locator('[data-a=note]').count()); await pg.screenshot(path=OUT+'/v80-2b-active.png')
    await pg.evaluate("document.querySelector('.add-fab').scrollIntoView()"); await pg.screenshot(path=OUT+'/v80-2c-fab.png', clip={'x':60,'y':700,'width':270,'height':90})
    await pg.evaluate("App.getS().active=null; App.render()"); await pg.wait_for_timeout(200)
    # 3 PT form: accident option, no tobacco
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(700); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(500)
    print('3 inj', await pg.evaluate("[...document.querySelectorAll('[data-k=injuries] button')].map(b=>b.textContent).join('|')"), '| tobacco q', await pg.locator('[data-k=tobacco]').count(), await pg.evaluate("/khaini|gutka/i.test(document.body.innerText)"))
    await pg.go_back(); await pg.wait_for_timeout(300)
    # 4 submitted form + admin report → client sees it
    await pg.evaluate("""(()=>{const n=Date.now(), U='%s'; __DB['pt/'+U]={a:%s, submittedAt:n-20*864e5, updatedAt:n-20*864e5};
      __DB['pt/'+U+'/checkins/2026-12-13']={weightKg:72.4,energy:4,feedback:'right',pain:false,week:1,at:n};
      __DB['pt/'+U+'/reports/form']={text:'Aapka form dekha. Accident ki wajah se pehle 2 hafte leg press aur light lunges.\\nHar set ke baad dard check karo.',at:n-18*864e5};
      __DB['pt/'+U+'/reports/2026-12-13']={text:'Accha hafta. Agle hafte bench 2.5 kg badhao.',at:n-3*864e5};
      localStorage.removeItem('arclog_pt_'+U);})()""" % (U, json.dumps(A)))
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(200); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(800)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200); await pts(pg,'rep')
    t=await pg.inner_text('#view'); print('4 report', 'Abhinav ki report' in t, 'Hafte ki report' in t, '| habits shown', 'Smoking' in t, '| accident', 'Recent accident' in t)
    await pg.screenshot(path=OUT+'/v80-4-pt-report.png', full_page=True)
    # 5 admin (own mock data): write a report, last workout day
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append(str(e)))
    await ad.goto('http://app.test/arc-admin/')
    await ad.evaluate("""(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
      D['access/u7']={status:'active',email:'r@x.com',name:'Ravi',phone:'+919811122233',approvedAt:{seconds:s-30*86400},expiresAt:{seconds:s+60*86400},planDays:90,isPTClient:true};
      D['pt/u7']={a:%s,submittedAt:n-20*864e5,updatedAt:n-20*864e5};
      D['pt/u7/checkins/2026-12-13']={weightKg:72.4,energy:4,feedback:'right',pain:false,week:1,nextDays:4,at:n};
      D['users/u7/workouts/w1']={id:'w1',name:'Shoulder',start:n-23*3600e3,end:n-22*3600e3,items:[]};
      localStorage.setItem('mockDB',JSON.stringify(D));})()""" % json.dumps(A))
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click('[data-c="u7"]'); await ad.wait_for_timeout(500)
    await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(900); await ad.click('[data-sec=ci]'); await ad.wait_for_timeout(1200); print('5 rp blocks', await ad.locator('.rp').count())
    await ad.locator('[data-rp="2026-12-13"]').click(); await ad.wait_for_timeout(300); await ad.fill('.rp-in','Accha hafta. Bench 2.5 kg badhao.'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(800)
    print('5b saved', await ad.evaluate("(__DB['pt/u7/reports/2026-12-13']||{}).text"), '| shown', await ad.locator('.rp.has').count())
    await ad.evaluate("document.querySelector('.rp.has').scrollIntoView({block:'center'})"); await ad.screenshot(path=OUT+'/v80-5-admin-report.png')
    await ad.click('[data-sec=wk]'); await ad.wait_for_timeout(800); print('5c last', (await ad.inner_text('.stats')).replace('\n',' / '))
    print('errors', errs); await b.close()
asyncio.run(main())
