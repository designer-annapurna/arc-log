# v106: PT drafts in every form + PT pages kept when you switch tabs.
# Opened and left untouched → no draft, button says Bharo. Filled then erased → no draft. Partly filled → "Adhoora draft" line + yellow
# "Poora karo". Draft emptied → removed. "Draft hatao" clears it. A sent form edited and left → "Badlav save nahi hue". App closed mid-form
# → draft kept. A PT page or a PT form is still open when you come back to the PT tab.
import asyncio, os, sys, json, time, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route, pts
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
A = {'train':'gym','goals':['fatloss'],'level':'beginner','daysPerWeek':4,'sessionMin':45,'setup':'gym','weightKg':84,'targetKg':76,'heightCm':175,'hUnit':'cm',
     'injuries':['none'],'conditions':['none'],'smoke':'none','alcohol':'none','diet':'veg','sleepHrs':7,'job':'desk','name':'Rohit Verma','age':29,'gender':'Male'}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); errs=[]
    ctx=await b.new_context(viewport={'width':360,'height':780}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v100@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Rohit Verma'); await pg.fill('#aAge','29'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500100'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    U=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='v100@x.com').split('/')[1]")
    await pg.evaluate("""(()=>{const S=App.getS(), n=Date.now(), D=864e5;
      for(let i=0;i<6;i++) S.workouts.push({id:'w'+i,name:'Push '+i,start:n-(i*3+1)*D,end:n-(i*3+1)*D+3600e3,items:[{ex:'x0',sets:[{w:50,r:8,done:true}]}]});
      App.setS(S,true); window.cloudSave();})()"""); await pg.wait_for_timeout(1200)
    await pg.evaluate("""(()=>{const U='%s', n=Date.now(), s=Math.floor(n/1000);
      Object.assign(__DB['access/'+U],{isPTClient:true,ptAt:n,unlimited:false,expiresAt:{seconds:s+20*86400}});
      __DB['config/app']={wa:'919876543210'};
      __DB['pt/'+U]={a:%s,submittedAt:n-30*864e5,updatedAt:n-30*864e5,welcome:{text:'Namaste Rohit!',at:n-5000}};
      __DB['pt/'+U+'/reports/form']={text:'Form dekha. Pehle 2 hafte light rakhenge.',at:n-1000};
      localStorage.setItem('arclog_welseen_'+U, String(n)); localStorage.removeItem('arclog_pt_'+U); localStorage.setItem('mockDB', JSON.stringify(__DB)); __fire('access/'+U);})()""" % (U, json.dumps(A)))
    await pg.wait_for_timeout(600); await pg.evaluate("App.ptReload()"); await pg.wait_for_timeout(1200)
    if await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(900)
    st = lambda: pg.evaluate("(history.state||{}).s")
    row = lambda act: pg.evaluate("(()=>{const b=document.querySelector('.td-row [data-a=%s]'); if(!b) return null; const r=b.closest('.td-row'); return {btn:b.textContent, dr:b.classList.contains('dr'), hint:(r.querySelector('.pdh')||{}).textContent||''}})()" % act)
    toastT = lambda: pg.evaluate("(()=>{const t=document.querySelector('.toast'); return t ? t.className.replace('toast','').trim()+' | '+t.textContent : ''})()")
    print('1 start ci row', await row('go-ci'))
    # 1) open and leave untouched
    await pg.click('.td-row [data-a=go-ci]'); await pg.wait_for_timeout(400); await pg.go_back(); await pg.wait_for_timeout(500)
    print('1b untouched → toast', repr(await toastT()), '| row', await row('go-ci'))
    # 2) type, then erase
    await pg.click('.td-row [data-a=go-ci]'); await pg.wait_for_timeout(400)
    await pg.fill('[data-f=feedbackNote], textarea', 'abc'); await pg.dispatch_event('textarea','input'); await pg.fill('textarea',''); await pg.dispatch_event('textarea','input')
    await pg.go_back(); await pg.wait_for_timeout(500); print('2 typed then erased → toast', repr(await toastT()), '| row', await row('go-ci'))
    # 3) partly filled
    await pg.click('.td-row [data-a=go-ci]'); await pg.wait_for_timeout(400)
    await pg.locator('[data-k=energy] [data-v]').nth(3).click(); await pg.wait_for_timeout(100)
    await pg.go_back(); await pg.wait_for_timeout(500); print('3 partly filled → toast', repr(await toastT()), '| row', await row('go-ci'))
    await pg.wait_for_timeout(3500); await pg.locator('.pt-todo').screenshot(path=OUT+'/v106-1-todo-draft.png')
    print('3b workout strip', (await pg.evaluate("(()=>{document.querySelector('#tabs [data-tab=workout]').click(); return 1})()")) and '', end='')
    await pg.wait_for_timeout(500); print(' |', [t for t in await pg.locator('.pt-bar b').all_inner_texts()])
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(500)
    # 4) reopen: note + energy kept; un-pick it again → draft goes away
    await pg.click('.td-row [data-a=go-ci]'); await pg.wait_for_timeout(400)
    print('4 in-form note', (await pg.inner_text('.pt-draft')).replace('\n',' / ')[:150], '| energy kept', await pg.locator('[data-k=energy] [aria-checked=true]').count())
    await pg.locator('.pt-draft').screenshot(path=OUT+'/v106-2-note.png')
    await pg.evaluate("(()=>{ PTD_RESET=1 })()") if False else None
    await pg.click('[data-a=ptDropDraft]'); await pg.wait_for_timeout(300); print('5 drop asks', (await pg.inner_text('.modal')).replace('\n',' / ')[:90])
    await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(500)
    print('5b after drop: note', await pg.locator('.pt-draft').count(), '| energy', await pg.locator('[data-k=energy] [aria-checked=true]').count(), '| toast', repr(await toastT()))
    await pg.go_back(); await pg.wait_for_timeout(500); print('5c row', await row('go-ci'))
    # 6) a sent form changed and left → "changes not saved"
    await pts(pg,'rep'); await pg.click('.pf-card [data-a=go-form]'); await pg.wait_for_timeout(500)
    await pg.fill('#ptW', '85.5') if await pg.locator('#ptW').count() else await pg.fill('[data-f=weightKg]', '85.5'); await pg.dispatch_event('[data-f=weightKg]','input')
    await pg.go_back(); await pg.wait_for_timeout(500); print('6 sent form edited → toast', repr(await toastT()))
    print('6b form card', (await pg.inner_text('.pf-card .row')).replace('\n',' / '), '|', await pg.locator('.pf-card .pdh').inner_text() if await pg.locator('.pf-card .pdh').count() else '')
    await pg.wait_for_timeout(3500); await pg.locator('.pf-card .row').first.evaluate('e=>e.parentElement.scrollIntoView()'); await pg.screenshot(path=OUT+'/v106-3-edit-draft.png')
    await pg.click('.pf-card [data-a=go-form]'); await pg.wait_for_timeout(400); print('6c note', (await pg.inner_text('.pt-draft')).replace('\n',' / ')[:120])
    await pg.go_back(); await pg.wait_for_timeout(400)
    # 7) tab memory: a PT page, then a PT form with something filled
    await pts(pg,'diet'); await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(500)
    print('7 page kept', await st())
    await pts(pg,'today'); await pg.click('.td-row [data-a=go-meas]'); await pg.wait_for_timeout(400); await pg.fill('#ms_waistCm','91'); await pg.dispatch_event('#ms_waistCm','input')
    await pg.click('#tabs [data-tab=progress]'); await pg.wait_for_timeout(400); print('7b left form → toast', repr(await toastT()), '| tab', await pg.evaluate("history.state.t"))
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600); print('7c back on', await st(), '| waist', await pg.input_value('#ms_waistCm') if await pg.locator('#ms_waistCm').count() else None)
    # 8) app closed mid-form: the draft is still there after a reload
    await pg.fill('#ms_chestCm','100'); await pg.dispatch_event('#ms_chestCm','input')
    await pg.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'}); document.dispatchEvent(new Event('visibilitychange'))")
    await pg.reload(); await pg.wait_for_timeout(2500)
    while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.wait_for_timeout(1500)
    print('8v view', (await pg.inner_text('#view'))[:150].replace('\n',' / '), '| tab', await pg.evaluate('tab+":"+sub') if False else '')
    print('8 after reload on', await st(), '| waist', await pg.input_value('#ms_waistCm') if await pg.locator('#ms_waistCm').count() else None, '| chest', await pg.input_value('#ms_chestCm') if await pg.locator('#ms_chestCm').count() else None, '| draft in storage', await pg.evaluate("Object.keys(localStorage).filter(k=>k.includes('arclog_ptd_')&&k.includes('meas')).map(k=>localStorage.getItem(k).slice(0,80))"))
    print('errors', errs); await b.close()
asyncio.run(main())
