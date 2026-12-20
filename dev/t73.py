# v83: many reports from Abhinav (3 newest + "Older reports"), Progress: no week boxes in the streak card,
# picker keeps its height when switching body part, PR / Est. 1RM / Sessions explain themselves on tap
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
A = {'train':'gym','goals':['muscle'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':72,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['accident'],'injuryNote':'Bike accident 2 mahine pehle','conditions':['none'],'smoke':'some','alcohol':'none','habitNote':'','diet':'veg','sleepHrs':7,'job':'desk','name':'Ravi','age':30,'gender':'Male'}
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v83@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500083'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    await pg.evaluate("(()=>{const S=App.getS(),L=App.lib(),id=n=>(L.find(e=>(e.imgName||e.name)===n)||L.find(e=>e.name===n)).id,rt=(name,l)=>({id:Math.random().toString(36).slice(2),name,items:l.map(n=>({ex:id(n),sets:3}))}); S.routines=[rt('Push day',['Bench Press (Barbell)','Incline Bench Press (Dumbbell)','Dumbbell Shoulder Press','Lateral Raise','Tricep Pushdown']),rt('Pull day',['Lat Pulldown','Seated Cable Row','One-arm Dumbbell Row','Face Pull','Dumbbell Curl']),rt('Leg day',['Hack Squat','Leg Press','Romanian Deadlift','Lying Leg Curl','Standing Calf Raise'])]; App.render()})()"); await pg.wait_for_timeout(300)   # the 3 plans new users had before v91
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v83@x.com').split('/')[1]")
    # workouts for Progress: chest x3, legs x1, back x2
    await pg.evaluate("""(()=>{const S=App.getS(), L=App.lib(), n=Date.now(), by=m=>L.filter(e=>e.muscle===m);
      const mk=(id,d,exs)=>({id,name:'W'+id,start:n-d*864e5,end:n-d*864e5+3600e3,items:exs.map(e=>({ex:e.id,sets:[{w:40,r:10,done:true},{w:45,r:8,done:true}]}))});
      S.workouts.push(mk('a',20,by('Chest').slice(0,6)),mk('b',12,[...by('Legs').slice(0,1),...by('Back').slice(0,2)]),mk('c',3,by('Chest').slice(0,3))); App.render()})()""")
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(500)
    print('1 week boxes', await pg.locator('.sk-row, .sk-w').count()); await pg.screenshot(path=OUT+'/v83-1-progress.png')
    for k in ['pr','rm','ss']:
      await pg.click(f'[data-pst={k}]'); await pg.wait_for_timeout(300); print('2', k, (await pg.locator('.modal .is-sheet').inner_text()).replace('\n',' / ')[:200])
      if k=='rm': await pg.screenshot(path=OUT+'/v83-2-1rm.png')
      await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    await pg.click('#progSel'); await pg.wait_for_timeout(500)
    hs=[]
    for m in ['All','Chest','Legs','Back']:
      await pg.click(f'#pgF [data-m="{m}"]'); await pg.wait_for_timeout(250)
      bb=await pg.locator('.modal .sheet').bounding_box(); hs.append((m, await pg.locator('#pgL .pg-row').count(), round(bb['y']), round(bb['height'])))
    print('3 sheet top/height per filter', hs); await pg.screenshot(path=OUT+'/v83-3-picker-legs.png')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    # many reports
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.evaluate("""(()=>{const n=Date.now(), U='%s'; __DB['pt/'+U]={a:%s, submittedAt:n-60*864e5, updatedAt:n-60*864e5};
      __DB['pt/'+U+'/reports/form']={text:'Form dekha. Pehle 2 hafte light rakhenge.',at:n-58*864e5};
      const days=['2026-12-13','2026-12-06','2026-11-29','2026-11-22','2026-11-15','2026-11-08'];
      days.forEach((d,i)=>{__DB['pt/'+U+'/checkins/'+d]={weightKg:72-i*.3,energy:4,feedback:'right',pain:false,week:6-i,at:n-(i*7+4)*864e5};
        __DB['pt/'+U+'/reports/'+d]={text:'Hafta '+(6-i)+': accha kaam. Bench 2.5 kg badhao, squat form pe dhyan do.\\nPani 3 litre roz.',at:n-(i*7+3)*864e5}});
      localStorage.removeItem('arclog_pt_'+U);})()""" % (U, json.dumps(A)))
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(200); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(800)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200)
    await pts(pg,'rep')
    await pg.locator('.rp-card').scroll_into_view_if_needed()
    print('4 visible items', await pg.locator('.rp-card > .rp-i').count(), '| older', await pg.locator('.rp-old > summary').inner_text() if await pg.locator('.rp-old').count() else None, '| open', await pg.locator('.rp-card details[open]').count())
    await pg.locator('.rp-card').screenshot(path=OUT+'/v83-4-reports.png')
    await pg.click('.rp-old > summary'); await pg.wait_for_timeout(300); print('4b inside', await pg.locator('.rp-old .rp-i').count())
    await pg.locator('.rp-card').screenshot(path=OUT+'/v83-4b-reports-open.png')
    print('errors', errs)
    await b.close()
asyncio.run(main())
