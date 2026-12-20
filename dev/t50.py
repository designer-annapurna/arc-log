# Client access: pending gate -> approve (live) -> last-7-days strip -> plan khatam (read-only) -> band. Plus the admin Clients tab.
import asyncio, os, json, time
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ADMIN_ROOT=os.environ.get('ADMIN_ROOT', os.path.join(os.path.dirname(ROOT),'arc-admin')); DEV=os.path.dirname(os.path.abspath(__file__))
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def route(r):
  u=r.request.url
  if 'gstatic.com/firebasejs' in u:
    f={'firebase-app.js':'fb-app.js','firebase-auth.js':'fb-auth.js','firebase-firestore.js':'fb-fs.js'}[u.split('/')[-1]]
    return await r.fulfill(path=os.path.join(DEV,f), content_type='text/javascript')
  # v103: the live sites are app.theabhinavarc.com (arc-log) and admin.theabhinavarc.com (arc-admin); the admin page loads the user app's files from app.theabhinavarc.com
  H={}
  if u.startswith('https://app.theabhinavarc.com/'): u='http://app.test/arc-log/'+u[len('https://app.theabhinavarc.com/'):]; H={'Access-Control-Allow-Origin':'*'}
  elif u.startswith('https://admin.theabhinavarc.com/'): u='http://app.test/arc-admin/'+u[len('https://admin.theabhinavarc.com/'):]; H={'Access-Control-Allow-Origin':'*'}
  if u.startswith('http://app.test/'):
    rel=u[len('http://app.test/'):].split('?')[0].split('#')[0]
    base=ROOT
    if rel.startswith('arc-admin/') or rel=='arc-admin': base=ADMIN_ROOT; rel=rel[len('arc-admin/'):]
    elif rel.startswith('arc-log/'): rel=rel[len('arc-log/'):]
    fp=os.path.join(base,rel or 'index.html')
    if os.path.isdir(fp): fp=os.path.join(fp,'index.html')
    # older tests read Hinglish text: run them in Hinglish unless ARC_LANG=en (the app's own default is English)
    # the first-login tour would cover the screen in every older test: off unless the page is opened with ?tour
    if rel=='i18n.js' and os.path.exists(fp):
      pre="try{if(!/tour/.test(location.search))localStorage.setItem('arclog_notour','1');else localStorage.removeItem('arclog_notour')}catch(e){}try{if(!/defwel/.test(location.search))localStorage.setItem('arclog_nodefwel','1');else localStorage.removeItem('arclog_nodefwel')}catch(e){}\n"
      if os.environ.get('ARC_LANG')!='en': pre+="try{if(!localStorage.getItem('arclog_lang'))localStorage.setItem('arclog_lang','hi')}catch(e){}\n"
      return await r.fulfill(body=pre+open(fp,encoding='utf8').read(), content_type='text/javascript', headers=H)
    return await (r.fulfill(path=fp, headers=H) if os.path.exists(fp) else r.fulfill(status=404))
  return await r.fulfill(status=200, body='')
async def tset(pg, iid, hhmm):
    """v104: set a 12-hour time picker (tp12) whose hidden input has id iid to "HH:MM" (24 h)"""
    h, m = map(int, hhmm.split(':')); g = f'.tp12:has(#{iid})'
    await pg.select_option(f'{g} .tp-h', str(h % 12 or 12)); await pg.select_option(f'{g} .tp-m', str(m)); await pg.select_option(f'{g} .tp-ap', 'pm' if h >= 12 else 'am')
async def pts(pg, k):
    """open one PT page (v105: 'today' = the PT home; wk / diet / prog / rep / coach = a page opened from its button there)"""
    k = 'wk' if k == 'plan' else k
    if await pg.locator('#ptSec').count():   # on a PT page: tapping the PT tab again opens the PT home (v106: the tab remembers pages, so no history back)
        await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(350)
    if k != 'today' and await pg.locator(f'[data-pgo={k}]').count():
        await pg.click(f'[data-pgo={k}]'); await pg.wait_for_timeout(350)
async def L(ad):
  await ad.evaluate("document.querySelector('.cp') && history.back()"); await ad.wait_for_timeout(350)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.evaluate("localStorage.setItem('mockNoAuto','1')"); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.click('#tSignup'); await pg.fill('#aEmail','rahul@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Rahul Sharma'); await pg.fill('#aAge','24'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876543210'); await pg.click('#aGo'); await pg.wait_for_timeout(1500)
    acc=await pg.evaluate("__DB['access/u0']"); print('1 pending doc', acc)
    print('1 gate shown', await pg.is_visible('#gate'), 'view hidden', await pg.is_hidden('#view'), 'tabs hidden', await pg.is_hidden('#tabs'), await pg.inner_text('#gate h2'))
    print('1 no wa button yet', await pg.locator('#gate .wa-btn').count())
    await pg.screenshot(path=OUT+'/1-pending.png')
    # admin sets WhatsApp number, then client taps "Dobara check karo"
    await pg.evaluate("__DB['config/app']={wa:'919876543210'}; localStorage.setItem('mockDB',JSON.stringify(__DB))")
    await pg.click('[data-g=check]'); await pg.wait_for_timeout(1200)
    print('1b wa link', await pg.get_attribute('#gate .wa-btn','href'))
    await pg.screenshot(path=OUT+'/1b-pending-wa.png')
    # reload while pending: still gate, never shows app
    await pg.reload(); await pg.wait_for_timeout(1500); print('1c after reload gate', await pg.is_visible('#gate'), await pg.is_hidden('#view'))
    # approve live: 5 days left
    await pg.evaluate("(()=>{const d=__DB['access/u0'];Object.assign(d,{status:'active',unlimited:false,expiresAt:{seconds:Math.floor(Date.now()/1000)+5*86400+3600}});__fire('access/u0')})()"); await pg.wait_for_timeout(1500)
    print('2 approved app shown', await pg.is_visible('#view'), await pg.is_hidden('#gate'), 'profile', await pg.evaluate("App.getS()&&App.getS().profile"))
    print('2 bar', await pg.inner_text('.plan-bar') if await pg.locator('.plan-bar').count() else None, 'red?', await pg.locator('.plan-bar.red').count())
    print('2 users doc written', 'users/u0' in await pg.evaluate("Object.keys(__DB)"))
    await pg.screenshot(path=OUT+'/2-active-5days.png')
    await pg.click('#profBtn'); await pg.wait_for_timeout(300); print('2b plan card', await pg.inner_text('.plan-line')); await pg.screenshot(path=OUT+'/2b-profile.png', full_page=True)
    await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(300)
    # a finished workout in history, then plan ends
    await pg.evaluate("(()=>{const S=App.getS(),now=Date.now();S.workouts.push({id:'w1',name:'Push day',start:now-3600000,end:now-60000,items:[{ex:'x0',sets:[{w:60,r:8,done:true}]}]});})()")
    await pg.evaluate("(()=>{const d=__DB['access/u0'];d.expiresAt={seconds:Math.floor(Date.now()/1000)-60};__fire('access/u0')})()"); await pg.wait_for_timeout(1200)
    print('3 mode', await pg.evaluate("App.accMode()"), 'plan-over', await pg.locator('.plan-over').count())
    await pg.screenshot(path=OUT+'/3-plan-over.png')
    w0=await pg.evaluate("window.__writes||0")
    await pg.click('[data-tab=history]'); await pg.wait_for_timeout(300); await pg.click('.hist-card'); await pg.wait_for_timeout(300)
    print('3b detail dock', await pg.locator('[data-a=hedit]').count(), 'note', await pg.locator('.ro-note').count()); await pg.screenshot(path=OUT+'/3b-detail-ro.png', full_page=True)
    await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('[data-tab=more]'); await pg.wait_for_timeout(300)
    print('3c more cards', await pg.eval_on_selector_all('#view .card .h','e=>e.map(x=>x.textContent)')); await pg.screenshot(path=OUT+'/3c-more-ro.png', full_page=True)
    await pg.evaluate("App.getS().settings.rest=30; App.render()"); await pg.wait_for_timeout(1200)
    print('3d no writes in read-only', (await pg.evaluate("window.__writes||0"))==w0)
    await pg.click('[data-tab=workout]'); await pg.wait_for_timeout(200)
    # revoke
    await pg.evaluate("(()=>{__DB['access/u0'].status='revoked';__fire('access/u0')})()"); await pg.wait_for_timeout(800)
    print('4 revoked gate', await pg.is_visible('#gate'), await pg.inner_text('#gate h2'), 'data kept', len(await pg.evaluate("Object.keys(__DB).filter(k=>k.startsWith('users/u0'))"))>0)
    await pg.screenshot(path=OUT+'/4-revoked.png')
    # admin page
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/'); await ad.evaluate("localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); localStorage.removeItem('mockCur:arc-admin')")
    await ad.evaluate("(()=>{const D=JSON.parse(localStorage.getItem('mockDB'));D['access/u9']={status:'pending',email:'neha@x.com',name:'Neha Gupta',age:29,gender:'Female',requestedAt:{seconds:Math.floor(Date.now()/1000)-7200}};D['access/u8']={status:'active',email:'amit@x.com',name:'Amit',unlimited:false,expiresAt:{seconds:Math.floor(Date.now()/1000)+40*86400}};D['access/u7']={status:'active',email:'k@x.com',name:'Karan',unlimited:false,expiresAt:{seconds:Math.floor(Date.now()/1000)+2*86400}};localStorage.setItem('mockDB',JSON.stringify(D))})()")
    await ad.reload(); await ad.wait_for_timeout(500)
    if await ad.locator('#g').count(): await ad.click('#g'); await ad.wait_for_timeout(1200)
    print('5 tabs', await ad.eval_on_selector_all('#tabs button','e=>e.map(x=>x.textContent)'), 'chips', await ad.eval_on_selector_all('[data-ct]','e=>e.map(x=>x.textContent)'))
    await ad.screenshot(path=OUT+'/5-admin-pending.png', full_page=True)
    await L(ad); await ad.click('[data-c=u9]'); await ad.wait_for_timeout(300); await ad.click('[data-go]'); print('5b no plan err', await ad.inner_text('#cErr'))
    await ad.fill('#cD','0'); await ad.click('[data-go]'); print('5c zero err', await ad.inner_text('#cErr'))
    await ad.click('[data-d="90"]'); await ad.screenshot(path=OUT+'/5d-approve-sheet.png'); await ad.click('[data-go]'); await ad.wait_for_timeout(600)
    a9=await ad.evaluate("JSON.parse(localStorage.getItem('mockDB'))['access/u9']"); print('5e approved', a9['status'], round((a9['expiresAt']['seconds']-time.time())/86400,2), 'log', await ad.evaluate("Object.keys(JSON.parse(localStorage.getItem('mockDB'))).filter(k=>k.startsWith('access_log/')).length"))
    await L(ad); await ad.click('[data-ct=active]'); await ad.wait_for_timeout(200)
    print('6 active order', await ad.eval_on_selector_all('.crow .cmain b','e=>e.map(x=>x.textContent)'), 'red', await ad.locator('.crow .t-soon, .crow .t-over').count())
    await ad.screenshot(path=OUT+'/6-admin-active.png', full_page=True)
    await L(ad); await ad.click('[data-c=u7]'); await ad.wait_for_timeout(200); await ad.click('[data-d="30"]'); await ad.click('[data-go]'); await ad.wait_for_timeout(600)
    a7=await ad.evaluate("JSON.parse(localStorage.getItem('mockDB'))['access/u7']"); print('6b extend 2+30 ->', round((a7['expiresAt']['seconds']-time.time())/86400,1))
    await L(ad); await ad.click('[data-c=u8]'); await ad.wait_for_timeout(200); await ad.click('[data-rev]'); await ad.wait_for_timeout(200); await ad.screenshot(path=OUT+'/6c-revoke-confirm.png'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(600)
    print('6d revoked', await ad.evaluate("JSON.parse(localStorage.getItem('mockDB'))['access/u8'].status"))
    await L(ad); await ad.click('[data-ct=band]'); await ad.wait_for_timeout(200); await L(ad); await ad.click('[data-c=u8]'); await ad.wait_for_timeout(200); print('6e resume btn', await ad.locator('[data-resume]').inner_text())
    await L(ad); await ad.click('[data-ct=log]'); await ad.wait_for_timeout(200); await ad.screenshot(path=OUT+'/7-admin-log.png', full_page=True)
    await L(ad); await ad.click('[data-t=more]'); await ad.wait_for_timeout(200); await ad.click('[data-wa]'); await ad.fill('#waN','12345'); await ad.click('.modal [data-ok]'); print('8 wa err', await ad.inner_text('#waErr'))
    await ad.fill('#waN','98765 43210'); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(400); print('8b wa saved', await ad.evaluate("JSON.parse(localStorage.getItem('mockDB'))['config/app']"))
    await L(ad); await ad.click('[data-t=more]'); await ad.wait_for_timeout(200); await ad.click('[data-go=ex]'); await ad.wait_for_timeout(300); print('9 exercises still', await ad.locator('#main .row').count())
    print('errors', errs)
if __name__=="__main__": asyncio.run(main())
