from t50 import tset
import asyncio, os
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.add_init_script("try{if(!localStorage.getItem('arclog_lang'))localStorage.setItem('arclog_lang','hi');localStorage.setItem('arclog_notour','1')}catch(e){}")  # these checks read Hinglish text
    async def route(r):
      u=r.request.url
      if 'gstatic.com/firebasejs' in u:
        f={'firebase-app.js':'fb-app.js','firebase-auth.js':'fb-auth.js','firebase-firestore.js':'fb-fs.js'}[u.split('/')[-1]]
        return await r.fulfill(path=os.path.join(os.path.dirname(os.path.abspath(__file__)),f), content_type='text/javascript')
      if u.startswith('http://app.test/'):
        fp=os.path.join(ROOT,u[len('http://app.test/'):].split('?')[0].split('#')[0] or 'index.html')
        if os.path.isdir(fp): fp=os.path.join(fp,'index.html')
        return await (r.fulfill(path=fp) if os.path.exists(fp) else r.fulfill(status=404))
      return await r.fulfill(status=200, body='')
    await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(400)
    await pg.click('#tSignup'); await pg.fill('#aEmail','z@z.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Abhinav'); await pg.fill('#aAge','26'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876543210'); await pg.click('#aGo'); await pg.wait_for_timeout(1600)
    await pg.evaluate("(()=>{const S=App.getS(),L=App.lib(),id=n=>(L.find(e=>(e.imgName||e.name)===n)||L.find(e=>e.name===n)).id,rt=(name,l)=>({id:Math.random().toString(36).slice(2),name,items:l.map(n=>({ex:id(n),sets:3}))}); S.routines=[rt('Push day',['Bench Press (Barbell)','Incline Bench Press (Dumbbell)','Dumbbell Shoulder Press','Lateral Raise','Tricep Pushdown']),rt('Pull day',['Lat Pulldown','Seated Cable Row','One-arm Dumbbell Row','Face Pull','Dumbbell Curl']),rt('Leg day',['Hack Squat','Leg Press','Romanian Deadlift','Lying Leg Curl','Standing Calf Raise'])]; App.render()})()"); await pg.wait_for_timeout(300)   # the 3 plans new users had before v91
    await pg.evaluate("""(()=>{const S=App.getS(), d=86400000, now=Date.now();
      S.workouts.push({id:'a',name:'Old',start:now-20*d,end:now-20*d,items:[{ex:'x0',sets:[{w:60,r:5,done:true}]},{ex:'x6',sets:[{w:null,r:10,done:true}]}]});
      S.workouts.push({id:'b',name:'New',start:now-60000,end:now,items:[{ex:'x0',sets:[{w:65,r:5,done:true}]},{ex:'x6',sets:[{w:null,r:8,done:true}]}]});})()""")
    await pg.evaluate("(()=>{const S=App.getS(); S.routines.unshift({id:'rr1',name:'Push Superset Day',created:Date.now(),items:[{ex:'x0',sets:3,g:'ga'},{ex:'x6',sets:3,g:'ga'},{ex:'x1',sets:2},{ex:'x2',sets:3,g:'gb'},{ex:'x3',sets:3,g:'gb'}]}); App.render();})()")
    await pg.click('[data-tab=history]'); await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='home_col.png')
    # dup names
    await pg.click('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Push day'); await pg.dispatch_event('#rName','input'); await pg.click('[data-a=done]'); await pg.wait_for_timeout(400)
    print('dup saved', await pg.evaluate("App.getS().routines.filter(r=>r.name==='Push day').length"))
    # delete routine via view → trash
    await pg.locator('.rcard', has_text='Pull day').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=delV]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(400)
    # history: open, edit
    await pg.click('[data-tab=history]'); await pg.wait_for_timeout(300); await pg.locator('.hw-card, .h-card, [data-w]').first.click() if False else None
    wid = await pg.evaluate("App.getS().workouts.at(-1).id"); await pg.evaluate(f"history.pushState({{t:'history',s:'{wid}',d:1}},''); dispatchEvent(new PopStateEvent('popstate',{{state:history.state}}))"); await pg.wait_for_timeout(400)
    await pg.click('[data-a=hedit]'); await pg.wait_for_timeout(400)
    await pg.screenshot(path='hedit.png', full_page=True)
    await pg.fill('#heN','Morning Push'); await pg.fill('#heH','1'); await pg.fill('#heM','75'); await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(200); print('err', await pg.text_content('#heErr'))
    await pg.fill('#heM','15'); await pg.fill('#heD','2026-12-10'); await tset(pg,'heT','07:30')
    await pg.fill('input[data-f=w][data-i="0"][data-s="0"]','0'); await pg.dispatch_event('input[data-f=w][data-i="0"][data-s="0"]','input'); await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(200); print('err2', await pg.text_content('#heErr'))
    await pg.fill('input[data-f=w][data-i="0"][data-s="0"]','70'); await pg.dispatch_event('input[data-f=w][data-i="0"][data-s="0"]','input'); await pg.click('.modal [data-a=show]'); await pg.wait_for_timeout(400); print('ticked?', await pg.locator('[data-a=ck][data-i="0"][data-s="0"].on').count())
    if not await pg.locator('[data-a=ck][data-i="0"][data-s="0"].on').count(): await pg.click('[data-a=ck][data-i="0"][data-s="0"]')
    await pg.click('[data-a=saveH]'); await pg.wait_for_timeout(500)
    print('saved', await pg.evaluate(f"(w=>[w.name,new Date(w.start).toString().slice(0,21),(w.end-w.start)/60000,w.items[0].sets[0].w])(App.getS().workouts.find(x=>x.id==='{wid}'))"), await pg.evaluate("history.state"))
    print('modal', await pg.eval_on_selector_all('.modal','e=>e.map(x=>x.innerText.slice(0,200))')); await pg.screenshot(path='t45x.png')
    await pg.click('[data-a=del]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(400)
    await pg.click('[data-tab=more]'); await pg.wait_for_timeout(300); await pg.click('[data-a=trash]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path='trash.png')
    print('trash', await pg.eval_on_selector_all('.tr-row b','e=>e.map(x=>x.textContent)'))
    await pg.locator('[data-res]').first.click(); await pg.wait_for_timeout(300); await pg.locator('[data-res]').first.click(); await pg.wait_for_timeout(300)
    print('restored', await pg.evaluate("[App.getS().routines.map(r=>r.name), App.getS().workouts.length, App.getS().trash.length]"))
    print('errors', errs)
asyncio.run(main())
