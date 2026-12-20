# v62: mobile number (signup, Google gate, profile sync) + admin as its own app (admin/), phone in admin
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def L(ad):
  await ad.evaluate("document.querySelector('.cp') && history.back()"); await ad.wait_for_timeout(350)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.evaluate("localStorage.setItem('mockNoAuto','1')"); await pg.reload(); await pg.wait_for_timeout(400)
    # email signup: phone required and checked
    await pg.click('#tSignup'); await pg.fill('#aEmail','p@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Priya'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Female"]')
    await pg.click('#aGo'); await pg.wait_for_timeout(200); print('1 empty phone', await pg.inner_text('#aErr'), await pg.evaluate("document.activeElement.id"))
    await pg.fill('#aPhone','12345'); await pg.click('#aGo'); await pg.wait_for_timeout(200); print('1b bad phone', await pg.inner_text('#aErr'))
    await pg.fill('#aPhone','098765 43210'); await pg.click('#aGo'); await pg.wait_for_timeout(1600)
    print('1c access phone', await pg.evaluate("__DB['access/u0'].phone"), 'gate shows', await pg.locator('#gate').inner_text())
    await pg.screenshot(path=OUT+'/v62-1-pending-email.png')
    # approve → profile has phone; edit phone in profile → access doc follows
    await pg.evaluate("(()=>{Object.assign(__DB['access/u0'],{status:'active',unlimited:true});__fire('access/u0')})()"); await pg.wait_for_timeout(1800)
    print('2 profile', await pg.evaluate("App.getS().profile"), 'modals', await pg.locator('.modal').count())
    await pg.click('#profBtn'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+'/v62-2-profile.png')
    await pg.click('[data-a=pfEdit]'); await pg.wait_for_timeout(300); await pg.fill('#pfP','abc'); await pg.click('[data-a=pfSave]'); print('2b err', await pg.inner_text('#pfErr'))
    await pg.fill('#pfP','+91 70000 12345'); await pg.screenshot(path=OUT+'/v62-2b-edit.png'); await pg.click('[data-a=pfSave]'); await pg.wait_for_timeout(500)
    print('2c synced', await pg.evaluate("[App.getS().profile.phone, __DB['access/u0'].phone, __DB['access/u0'].status]"))
    await pg.evaluate("window.cloudLogout()"); await pg.wait_for_timeout(800)
    # Google signup: no phone → gate asks for it
    await pg.click('#aGoogle'); await pg.wait_for_timeout(1800)
    uid=await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/g_'))"); print('3 google acc', uid, await pg.evaluate(f"__DB['{uid}']"))
    await pg.screenshot(path=OUT+'/v62-3-google-gate.png')
    await pg.fill('#gdA','30'); await pg.click('[data-gfor=gdG] [data-gv="Male"]'); await pg.fill('#gdP','55'); await pg.click('[data-g=det]'); print('3b err', await pg.inner_text('#gdErr'))
    await pg.fill('#gdP','91 6375 996 245'); await pg.click('[data-g=det]'); await pg.wait_for_timeout(400)
    print('3c saved', await pg.evaluate(f"__DB['{uid}'].phone"), 'form gone', await pg.locator('#gDet').count(), await pg.locator('#gate').inner_text())
    await pg.evaluate(f"(()=>{{Object.assign(__DB['{uid}'],{{status:'active',unlimited:true}});__fire('{uid}')}})()"); await pg.wait_for_timeout(1800)
    print('3d first profile sheet phone prefilled', await pg.input_value('#pfP') if await pg.locator('#pfP').count() else None)
    await pg.screenshot(path=OUT+'/v62-3d-first-profile.png')
    await pg.evaluate("localStorage.setItem('mockDB', JSON.stringify(__DB))")
    # admin: old link redirects to admin/, phone shown, installable manifest
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-log/admin.html'); await ad.wait_for_timeout(600); print('4 redirect', ad.url)
    await ad.goto('http://app.test/arc-admin/'); await ad.wait_for_timeout(400)  # v101: the redirect goes to admin.theabhinavarc.com; the test keeps using the local copy
    await ad.evaluate("localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); localStorage.removeItem('mockCur:arc-admin')"); await ad.reload(); await ad.wait_for_timeout(500)
    o=await ctx.new_page(); await o.goto('http://app.test/arc-log/admin/'); await o.wait_for_timeout(500); print('4a old admin/ redirect', o.url); await o.close()
    print('4a2 sw + base', await ad.evaluate("[window.ADMIN_SW, document.baseURI]"))
    print('4b tabs hidden before login', await ad.is_hidden('#tabs'))
    await ad.click('#g'); await ad.wait_for_timeout(1200)
    man=await ad.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())"); print('4c manifest', man['name'], man['start_url'], [i['src'] for i in man['icons']], await ad.evaluate("document.querySelector('link[rel=manifest]').href"))
    print('4d icon loads', await ad.evaluate("fetch(location.origin+'/arc-admin/admin-icon-512.png').then(r=>r.status)"), 'imgs ok', await ad.evaluate("fetch('imgs.js').then(r=>r.status)"))
    await L(ad); await ad.click('[data-ct=active]'); await ad.wait_for_timeout(200)
    print('5 rows', await ad.eval_on_selector_all('.crow .sub','e=>e.map(x=>x.textContent)'))
    await ad.fill('#cq','70000'); await ad.wait_for_timeout(200); print('5b search by phone', await ad.eval_on_selector_all('.crow .cmain b','e=>e.map(x=>x.textContent)'))
    await ad.fill('#cq',''); await ad.click('.crow'); await ad.wait_for_timeout(200)
    print('5c sheet links', await ad.eval_on_selector_all('.cp-acts a','e=>e.map(x=>x.getAttribute("href"))'))
    await ad.screenshot(path=OUT+'/v62-5-admin-sheet.png'); await L(ad)
    await ad.evaluate("document.getElementById('inst').hidden=false"); await ad.click('#inst'); await ad.wait_for_timeout(200); await ad.screenshot(path=OUT+'/v62-6-install-help.png')
    await ad.click('.modal [data-x]'); await L(ad); await ad.click('[data-t=more]'); await ad.wait_for_timeout(200); await ad.click('[data-go=ex]'); await ad.wait_for_timeout(400); print('6 exercises with images', await ad.locator('#main .row img').count()>0)
    await ad.screenshot(path=OUT+'/v62-7-admin-ex.png')
    print('errors', errs)
asyncio.run(main())
