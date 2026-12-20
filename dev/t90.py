# v104 security test (built on t85's data): every free-text field is filled with HTML that would run if it were not escaped; both apps are opened page by page.
# v98: E (welcome popup, coach card, coach notes on workouts, WhatsApp), F (monthly measurements + graph, report card, milestones),
# G (plan end date, PT gold look), privacy page + login link, fewer reads on reload (only changed workouts), admin side of all of it.
import asyncio, os, sys, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
import re
ADM=re.search(r"const ADMIN = '([^']+)'", open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','cloud.js'),encoding='utf8').read()).group(1)  # the admin login, read from the app
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':84,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Rohit Verma','age':29,'gender':'Male'}
def mon(off):
  t=time.localtime(); y,m=t.tm_year,t.tm_mon+off
  while m<1: m+=12; y-=1
  return '%d-%02d'%(y,m)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    # privacy link on the login screen
    await pg.click('#aPriv'); await pg.wait_for_timeout(300); print('P1 login privacy sheet', await pg.locator('.modal .pv-i').count(), 'items')
    await pg.go_back(); await pg.wait_for_timeout(300); print('P1b back closes', await pg.locator('.modal').count())
    await pg.click('#tSignup'); await pg.fill('#aEmail','v98@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Rohit Verma'); await pg.fill('#aAge','29'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500098'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v98@x.com').split('/')[1]")
    # 12 workouts over ~3 weeks, a 5.2 km run, PRs; a plan that ends in 20 days; PT on with a form, welcome, a coach note, last month's measurements
    await pg.evaluate("""(()=>{const S=App.getS(), n=Date.now(), D=864e5;
      for(let i=0;i<12;i++){ S.workouts.push({id:'w'+i,name:'Push '+i,start:n-(i*2+1)*D,end:n-(i*2+1)*D+3600e3,prs:i%3?[]:['Bench Press 60 kg'],items:[{ex:S.workouts.length?'x0':'x0',sets:[{w:50+i,r:8,done:true},{w:50+i,r:8,done:true}]}]}); }
      S.runs.push({id:'r1',date:new Date(n-3*D).toISOString().slice(0,10),km:5.2,sec:1800}); App.setS(S,true); window.cloudSave();})()"""); await pg.wait_for_timeout(1500)
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(), s=Math.floor(n/1000);
      Object.assign(__DB['access/'+U],{isPTClient:true,ptAt:n,unlimited:false,expiresAt:{seconds:s+20*86400}});
      __DB['config/app']={wa:'919876543210'};
      __DB['pt/'+U]={a:%s,submittedAt:n-40*864e5,updatedAt:n-40*864e5,welcome:{text:'Namaste Rohit! PT me aapka swagat hai. Chalo shuru karte hain.',at:n-1000}};
      __DB['pt/'+U+'/cnotes/w2']={text:'Bench me aaj control achha tha. Agli baar 2.5 kg badhao.',at:n-500};
      __DB['pt/'+U+'/meas/%s']={weightKg:84.6,waistCm:94,chestCm:101,hipsCm:null,armCm:35,thighCm:null,fatPct:null,note:'',at:n-30*864e5,updatedAt:n-30*864e5};
      __DB['pt/'+U+'/checkins/2000-01-02']={weightKg:84,energy:4,feedback:'right',pain:false,nextDays:4,week:1,at:n};
      localStorage.removeItem('arclog_pt_'+U); localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/'+U);})()""" % (U, json.dumps(A), mon(-1)))
    await pg.wait_for_timeout(600); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(900)
    await pg.wait_for_timeout(1200); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(1200)  # v102: the popup shows only in the PT tab
    print('E1 welcome popup', await pg.locator('.modal .wel').count(), (await pg.inner_text('.modal .wel-tx')) if await pg.locator('.modal .wel').count() else '')
    await pg.screenshot(path=OUT+'/v98-1-welcome.png')
    await pg.go_back(); await pg.wait_for_timeout(400); print('E1b back closes popup', await pg.locator('.modal').count(), '| still in app', await pg.is_visible('#tabs'))
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(600)
    print('G1 gold class', await pg.evaluate("document.body.classList.contains('ptg')"))
    print('F0 workout strip (meas due)', [t for t in await pg.locator('.pt-bar b').all_inner_texts()])
    await pg.reload(); await pg.wait_for_timeout(2500); print('E1c popup not again', await pg.locator('.modal .wel').count())
    # PT tab
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900)
    print('E2 coach card', (await pg.inner_text('.coach-card')).replace('\n',' / ')[:260])
    print('E2b wa link', (await pg.get_attribute('.coach-card .wa-btn','href') or '')[:60])
    await pg.locator('.coach-card').screenshot(path=OUT+'/v98-2-coach.png')
    await pts(pg,'prog')
    print('F1 milestones', await pg.inner_text('.ms-badges .row'), '| earned', await pg.locator('.mb.on').count())
    print('F2 report card', (await pg.inner_text('.mr-card')).replace('\n',' / ')[:220])
    await pg.click('[data-a=rmPrev]'); await pg.wait_for_timeout(300); print('F2b prev month', (await pg.inner_text('.mr-h b')))
    await pg.click('[data-a=rmNext]'); await pg.wait_for_timeout(300)
    await pg.locator('.mr-card').screenshot(path=OUT+'/v98-3-report.png'); await pg.locator('.ms-badges').screenshot(path=OUT+'/v98-4-milestones.png')
    # measurements form: incomplete → errors; leave → draft; back in → finish
    await pg.locator('.ms-card [data-a=go-meas]').first.click(); await pg.wait_for_timeout(500)
    print('F3 form', await pg.inner_text('.row .h'), '| weight prefilled', await pg.input_value('#ms_weightKg'))
    await pg.fill('#ms_waistCm','300'); await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(400)
    print('F3b errors', [t for t in await pg.locator('.pt-err:not(:empty)').all_inner_texts()])
    await pg.fill('#ms_waistCm','92.5'); await pg.fill('#ms_armCm','36'); await pg.dispatch_event('#ms_armCm','input')
    await pg.go_back(); await pg.wait_for_timeout(500); print('F3c back keeps draft', await pg.inner_text('.toast') if await pg.locator('.toast').count() else '-', '| sign', await pg.locator('.ms-card .pt-dsign').count())
    await pg.locator('.ms-card [data-a=go-meas]').first.click(); await pg.wait_for_timeout(500)
    print('F3d draft back', await pg.input_value('#ms_waistCm'), await pg.input_value('#ms_armCm'), '| note', await pg.locator('.pt-draft').count())
    await pg.screenshot(path=OUT+'/v98-5-meas-form.png', full_page=True)
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(700)
    print('F4 saved', await pg.evaluate(f"JSON.stringify(__DB['pt/{U}/meas/{mon(0)}'])"))
    print('F4b back on PT home', await pg.evaluate("history.state && history.state.s"), '| due gone', await pg.locator('.ms-due').count())
    print('F5 graph', await pg.locator('.ms-svg').count(), '| now', (await pg.inner_text('.ms-now')).replace('\n',' '))
    await pg.click('[data-ms=waistCm]'); await pg.wait_for_timeout(300); print('F5b waist', (await pg.inner_text('.ms-now')).replace('\n',' '))
    await pg.locator('.ms-card').screenshot(path=OUT+'/v98-6-meas-card.png')
    await pg.wait_for_timeout(1200); print('F6 milestone toast', await pg.locator('.toast').all_inner_texts())
    # History: note chip + note on the detail page
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(500)
    print('E3 note chips', await pg.locator('.hist-card .chip.cn').count())
    await pg.locator('.coach-card').count()
    await pg.click('.hist-card[data-id=w2]'); await pg.wait_for_timeout(500)
    print('E3b detail note', (await pg.inner_text('.cn-card')).replace('\n',' / '))
    await pg.screenshot(path=OUT+'/v98-7-detail.png')
    # More → privacy, profile PT chip
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(400); await pg.click('[data-a=privacy]'); await pg.wait_for_timeout(400)
    print('P2 privacy page', await pg.locator('.pv-i').count(), '| wa', await pg.locator('.wa-btn').count())
    await pg.screenshot(path=OUT+'/v98-8-privacy.png', full_page=True)
    await pg.go_back(); await pg.wait_for_timeout(300); print('P2b back to More', await pg.evaluate("history.state && history.state.s"))
    await pg.click('#profBtn'); await pg.wait_for_timeout(400); print('G2 profile chip', await pg.locator('.prof-hero .pt-gold-chip').count())
    await pg.screenshot(path=OUT+'/v98-9-profile.png')
    # fewer reads: reload → only changed docs are read
    await pg.wait_for_timeout(2500)
    w0 = await pg.evaluate("__DB['users/%s'] && __DB['users/%s'].ck" % (U, U)); print('R1 meta ck', w0)
    await pg.evaluate("localStorage.setItem('mockDB', JSON.stringify(__DB))")
    await pg.reload(); await pg.wait_for_timeout(3000)
    print('R2a first reload (docs written since the last load)', await pg.evaluate("JSON.stringify(window.__readsBy||{})"))
    await pg.reload(); await pg.wait_for_timeout(3000)
    print('R2 reads after reload', await pg.evaluate("JSON.stringify(window.__readsBy||{})"), '| workouts', await pg.evaluate("App.getS().workouts.length"))
    # another phone adds a workout and deletes one → still right
    await pg.evaluate("""(()=>{const U='%s'; __DB['users/'+U+'/workouts/wX']={id:'wX',name:'From other phone',start:Date.now()-3600e3,end:Date.now(),items:[],_u:Date.now()};
      delete __DB['users/'+U+'/workouts/w5']; const W=Object.keys(__DB).filter(k=>k.startsWith('users/'+U+'/workouts/')).map(k=>__DB[k].id);
      localStorage.setItem('mockDB', JSON.stringify(__DB));})()""" % U)
    await pg.reload(); await pg.wait_for_timeout(3000)
    print('R3 after other-phone change', await pg.evaluate("[App.getS().workouts.length, App.getS().workouts.some(w=>w.id==='wX'), App.getS().workouts.some(w=>w.id==='w5')]"), await pg.evaluate("JSON.stringify(window.__readsBy||{})"))
    # admin: welcome card, measurements table, coach note on a workout, PT on → welcome sheet
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/'); await ad.evaluate("localStorage.setItem('mockGoogle','"+ADM+"'); localStorage.removeItem('mockCur:arc-admin')"); await ad.reload(); await ad.wait_for_timeout(500)
    await ad.click('#g'); await ad.wait_for_timeout(1800)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(300); await ad.click(f'[data-c="{U}"]'); await ad.wait_for_timeout(500)
    await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(900)
    print('A1 welcome card', (await ad.inner_text('.wl-card')).replace('\n',' / ')[:120])
    await ad.click('[data-sec=ci]'); await ad.wait_for_timeout(900)
    print('A2 measurements rows', await ad.locator('.ms-tr:not(.hd)').count(), '|', (await ad.inner_text('.ms-tb')).replace('\n',' ')[:160])
    await ad.click('.seg2 [data-sec=pt]'); await ad.wait_for_timeout(900)
    await ad.locator('.wl-card').screenshot(path=OUT+'/v98-a1-welcome.png')
    await ad.click('[data-wl]'); await ad.wait_for_timeout(300); await ad.fill('.modal textarea','Namaste Rohit! Naya message.'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(600)
    print('A3 welcome saved', await ad.evaluate(f"JSON.parse(localStorage.getItem('mockDB'))['pt/{U}'].welcome.text"))
    await ad.click('[data-sec=wk]'); await ad.wait_for_timeout(900)
    print('A4 note marks', await ad.locator('.wk[data-note]').count())
    await ad.locator('details.wk').nth(1).click(); await ad.wait_for_timeout(200)
    await ad.locator('details.wk[open] [data-cn]').click(); await ad.wait_for_timeout(300)
    await ad.fill('.modal textarea','Achha volume. Rest 90 sec rakho.'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(700)
    print('A5 notes in db', len([k for k in await ad.evaluate("Object.keys(JSON.parse(localStorage.getItem('mockDB')))") if f'pt/{U}/cnotes/' in k]))
    await ad.locator('details.wk').nth(1).click(); await ad.wait_for_timeout(200); await ad.locator('details.wk[open]').screenshot(path=OUT+'/v98-a2-note.png')
    # PT on for a second client → the welcome sheet opens
    await ad.evaluate("""(()=>{const D=JSON.parse(localStorage.getItem('mockDB')); D['access/u9']={status:'active',email:'k@x.com',name:'Karan',phone:'+919800000009',approvedAt:{seconds:Math.floor(Date.now()/1000)-86400},expiresAt:{seconds:Math.floor(Date.now()/1000)+30*86400}}; localStorage.setItem('mockDB',JSON.stringify(D));})()""")
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g') if await ad.locator('#g').count() else None; await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=active]') if await ad.locator('[data-ct=active]').count() else None; await ad.wait_for_timeout(300)
    for _ in range(3):
      if await ad.locator('[data-c="u9"]').count(): break
      await ad.evaluate("document.querySelector('.cp') ? history.back() : (document.querySelector('[data-ct=active]')||{click(){}}).click()"); await ad.wait_for_timeout(500)
    await ad.click('[data-c="u9"]'); await ad.wait_for_timeout(500); await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(500)
    await ad.click('[data-pt]'); await ad.wait_for_timeout(1200)
    print('A6 PT on: no sheet (v101 default welcome)', await ad.locator('.modal textarea').count(), '| card', (await ad.inner_text('.wl-card')).replace('\n',' / ')[:60] if await ad.locator('.wl-card').count() else None)
    # ===== v104 security: every free-text field holds HTML; nothing may run or become markup =====
    P = '"\'><svg onload=top.__X=1><img src=x onerror=top.__X=1>'
    FREE = {'name','note','text','title','injuryNote','conditionNote','habitNote','painNote','feedbackNote','nextNote','dayFood','likes','avoidNote','suppNote','requestNote','dev','label','aiChatUrlNote','cue','why'}
    poison = """((P, FREE) => { const D = JSON.parse(localStorage.getItem('mockDB')); let n = 0;
      const walk = o => { if (Array.isArray(o)) { o.forEach(walk); return; } if (!o || typeof o !== 'object') return;
        for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string' && FREE.has(k)) { o[k] = P; n++; } else walk(v); } };
      for (const k of Object.keys(D)) walk(D[k]);
      D['shares/evil1'] = { by: 'zz', name: P, adds: 0, items: [{ ex: 'y1', name: P, sets: 3, note: P }], at: Date.now() };
      localStorage.setItem('mockDB', JSON.stringify(D)); return n; })"""
    print('X0 fields poisoned', await ad.evaluate(poison + "(%s, new Set(%s))" % (json.dumps(P), json.dumps(sorted(FREE)))))
    SCAN = "(() => ({ ran: !!top.__X, tags: document.querySelectorAll('svg[onload], img[onerror]').length }))()"
    bad = []
    seen = []
    async def chk(page, where):
      seen.append(where); r = await page.evaluate(SCAN)
      if r['ran'] or r['tags']: bad.append((where, r))
    # admin: every client section and the sheets behind its buttons
    await ad.reload(); await ad.wait_for_timeout(600); await ad.click('#g') if await ad.locator('#g').count() else None; await ad.wait_for_timeout(1500)
    await chk(ad, 'admin client page after reload')
    if await ad.locator('.cp').count(): await ad.evaluate('history.back()'); await ad.wait_for_timeout(500)
    for ct in ['pending','active','pt','expired','revoked','deleted']:
      if await ad.locator(f'[data-ct={ct}]').count(): await ad.click(f'[data-ct={ct}]'); await ad.wait_for_timeout(300); await chk(ad, 'admin list '+ct)
    if await ad.locator('[data-ct=active]').count(): await ad.click('[data-ct=active]'); await ad.wait_for_timeout(300)
    print('X0b admin view', (await ad.evaluate("document.body.innerText.slice(0,200)")).replace('\n',' | '), await ad.evaluate("[...document.querySelectorAll('[data-c]')].map(e=>e.dataset.c)"), await ad.evaluate("[...document.querySelectorAll('[data-ct]')].map(e=>e.dataset.ct)"))
    await ad.screenshot(path=OUT+'/x0b.png')
    if not await ad.locator('[data-sec]').count(): await ad.locator(f'[data-c="{U}"]').first.click(timeout=5000); await ad.wait_for_timeout(700); await chk(ad, 'admin client top')
    secs = await ad.evaluate("[...document.querySelectorAll('[data-sec]')].map(b=>b.dataset.sec)")
    for sc in secs:
      try: await ad.click(f'[data-sec={sc}]', timeout=4000); await ad.wait_for_timeout(900)
      except Exception: continue
      for d in await ad.locator('details').all():
        try: await d.evaluate('e=>e.open=true')
        except Exception: pass
      await chk(ad, 'admin sec '+sc)
      for ps in await ad.evaluate("[...document.querySelectorAll('[data-pts],[data-psec],.seg2 [data-k],.seg2 button')].map((b,i)=>i)"):
        try: await ad.locator('.seg2 button, [data-psec]').nth(ps).click(timeout=1500); await ad.wait_for_timeout(500); await chk(ad, f'admin {sc} sub#{ps}')
        except Exception: pass
      for sel in ['[data-rp]','[data-cn]','[data-wl]','[data-ai]','[data-df]','[data-dp]','[data-plan]']:
        for i in range(min(await ad.locator(sel).count(), 3)):
          try:
            await ad.locator(sel).nth(i).click(timeout=1500); await ad.wait_for_timeout(400); await chk(ad, f'admin {sc} {sel}#{i}')
            while await ad.locator('.modal').count(): await ad.go_back(); await ad.wait_for_timeout(250)
          except Exception: pass
    await ad.evaluate("history.back()"); await ad.wait_for_timeout(400)
    for t in ['pay','more','ex','log']:
      if await ad.locator(f'[data-t={t}]').count(): await ad.click(f'[data-t={t}]'); await ad.wait_for_timeout(500); await chk(ad, 'admin tab '+t)
    # client app: every tab, PT sub-pages, history detail, a poisoned share link and #w= link
    await pg.reload(); await pg.wait_for_timeout(2500)
    while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    for t in ['workout','history','pt','progress','more']:
      await pg.click(f'#tabs [data-tab={t}]', timeout=5000); await pg.wait_for_timeout(600); await chk(pg, 'app '+t)
      if t == 'pt':
        while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
        for k in ['today','wk','diet','prog','rep']:
          try: await pg.click(f'[data-pts={k}]', timeout=3000); await pg.wait_for_timeout(400)
          except Exception as e: print('X note: no pts', k)
          await chk(pg, 'app pt '+k)
      if t == 'history' and await pg.locator('.hc-main').count():
        await pg.locator('.hc-main').first.click(); await pg.wait_for_timeout(500); await chk(pg, 'app history detail'); await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.goto('http://app.test/index.html#r/evil1'); await pg.wait_for_timeout(2500); await chk(pg, 'app share link')
    await pg.goto('http://app.test/index.html#w=' + P.replace('"','%22') + ';' + P + '*3'); await pg.wait_for_timeout(2500); await chk(pg, 'app #w= link')
    print('X1 places checked', len(seen), 'ok' if not bad else 'PROBLEMS', bad)
    print('X2 where', sorted(set(w.split(' #')[0] for w in seen))[:60])
    print('errors', errs); await b.close()
asyncio.run(main())
