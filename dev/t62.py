# v71: PT tab for non-PT users (Apply for PT), re-apply after PT off, multi goals + habits in admin, gender buttons
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(400)
    await pg.click('#tSignup'); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+'/v71-1-signup.png')
    await pg.fill('#aEmail','sam@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Sam Rao'); await pg.fill('#aAge','30'); await pg.fill('#aPhone','9876500022')
    await pg.click('#aGo'); await pg.wait_for_timeout(400); print('1 gender needed', await pg.inner_text('#aErr'), await pg.evaluate("document.activeElement.dataset.gv"))
    await pg.click('[data-gfor=aGender] [data-gv="Other"]'); await pg.click('#aGo'); await pg.wait_for_timeout(2800)
    print('2 gender saved', await pg.evaluate("__DB['access/u0'].gender"), 'tab', await pg.evaluate("document.querySelector('#tabs [aria-current]').dataset.tab"))
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(600)
    print('3 opt page btn', await pg.inner_text('[data-a=ptReq]')); await pg.screenshot(path=OUT+'/v71-2-apply.png', full_page=True)
    await pg.fill('#ptRq','Subah 6 baje free hoon'); await pg.click('[data-a=ptReq]'); await pg.wait_for_timeout(600)
    print('4 applied', await pg.inner_text('.pt-sent .h'), await pg.evaluate("__DB['pt/u0']"))
    # admin PT on, then off → request gone in admin, user can apply again
    await pg.evaluate("(()=>{Object.assign(__DB['access/u0'],{isPTClient:true,ptAt:Date.now()}); __fire('access/u0')})()"); await pg.wait_for_timeout(800)
    print('5 pt on', (await pg.inner_text('#view'))[:40].replace('\n',' '))
    await pg.evaluate("(()=>{Object.assign(__DB['access/u0'],{isPTClient:false,ptAt:Date.now()+5}); __fire('access/u0')})()"); await pg.wait_for_timeout(800)
    print('6 pt off', await pg.locator('[data-a=ptReq]').count(), (await pg.inner_text('#view .card:last-child'))[:80].replace('\n',' '))
    # profile sheet gender buttons
    await pg.click('#profBtn'); await pg.wait_for_timeout(300); await pg.click('[data-a=pfEdit]'); await pg.wait_for_timeout(400)
    print('7 profile gender', await pg.evaluate("[document.getElementById('pfG').value, document.querySelector('[data-gfor=pfG] [aria-checked=true]').textContent]"))
    await pg.click('[data-gfor=pfG] [data-gv="Male"]'); await pg.screenshot(path=OUT+'/v71-3-profile.png'); await pg.click('.modal [data-a=pfSave]'); await pg.wait_for_timeout(500)
    print('7b saved', await pg.evaluate("App.getS().profile.gender"))
    # PT form: gender buttons + goals order + habits
    await pg.evaluate("(()=>{Object.assign(__DB['access/u0'],{isPTClient:true,ptAt:Date.now()+10}); __fire('access/u0')})()"); await pg.wait_for_timeout(600)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(300); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(300)
    print('8 pt gender prefill', await pg.evaluate("document.querySelector('[data-gfor=ptG] [aria-checked=true]').textContent"))
    await pg.click('[data-k=goals] [data-v=muscle]'); await pg.click('[data-k=goals] [data-v=fatloss]'); await pg.click('[data-k=goals] [data-v=marathon]')
    await pg.evaluate("document.querySelector('[data-k=goals]').scrollIntoView({block:'center'})"); await pg.screenshot(path=OUT+'/v71-goals.png')
    print('8b order', await pg.evaluate("[...document.querySelectorAll('[data-k=goals] [data-n]')].map(b=>b.dataset.v+b.dataset.n).join(',')"))
    await pg.click('[data-k=goals] [data-v=fatloss]'); print('8c after remove', await pg.evaluate("[...document.querySelectorAll('[data-k=goals] [data-n]')].map(b=>b.dataset.v+b.dataset.n).join(',')"))
    await pg.click('[data-gfor=ptG] [data-gv="Female"]')
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(300); print('9 habit errs', await pg.inner_text('#pe_smoke'), '|', await pg.inner_text('#pe_alcohol'))
    await pg.fill('#ptHc','172'); await pg.fill('#ptW','80'); await pg.fill('#ptT','74'); await pg.fill('#ptSl','7')
    for k,v in [('train','both'),('level','intermediate'),('runLevel','beginner'),('daysPerWeek','5'),('sessionMin','60'),('setup','gym'),('injuries','none'),('conditions','none'),('diet','nonveg'),('job','desk'),('smoke','daily'),('alcohol','often')]:
      await pg.click(f'[data-k={k}] [data-v="{v}"]')
    await pg.fill('#ptHb','10 cigarette roz, weekend pe 4 peg')
    await pg.evaluate("document.querySelector('fieldset:nth-of-type(5)').scrollIntoView()"); await pg.screenshot(path=OUT+'/v71-4-habits.png')
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(800)
    a=await pg.evaluate("__DB['pt/u0'].a"); print('10 saved', a['goals'], a['gender'], a['smoke'], a['alcohol'], a.get('tobacco'), a['habitNote'])
    await pg.screenshot(path=OUT+'/v71-5-home.png', full_page=True)
    await pg.evaluate("localStorage.setItem('mockDB',JSON.stringify(__DB))")
    # admin
    ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append('admin: '+str(e)))
    await ad.goto('http://app.test/arc-admin/'); await ad.evaluate("localStorage.setItem('mockGoogle','adv12rocks@gmail.com')"); await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1300)
    await ad.click('[data-ct=pt]'); await ad.wait_for_timeout(200); await ad.click('[data-c=u0]'); await ad.wait_for_timeout(300); await ad.click('[data-sec=pt]'); await ad.wait_for_timeout(800)
    print('11 med', await ad.inner_text('.med'))
    await ad.screenshot(path=OUT+'/v71-6-admin-pt.png', full_page=True)
    await ad.click('[data-pi]'); await ad.wait_for_timeout(300); t=await ad.input_value('.pt-prompt'); print('12', [l for l in t.split('\n') if 'Goals' in l or 'Habits' in l or 'note' in l.lower()])
    print('errors', errs); await b.close()
asyncio.run(main())
