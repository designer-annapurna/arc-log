# v93: PT form back keeps a draft only (never sends), submit button shows what is left, draft comes back;
# exit sheet lists Cancel before Finish; picker dragged down + "Keep picking" slides back up
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+' @ '+(e.stack or '')[:300]))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v93@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500093'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # 2 exit sheet order
    await pg.locator('.rcard [data-a=startR]').first.click(); await pg.wait_for_timeout(500)
    await pg.go_back(); await pg.wait_for_timeout(500)
    print('2 exit order', await pg.locator('.modal.exit-ask .xa-w b').all_inner_texts()); await pg.screenshot(path=OUT+'/v93-2-exit.png')
    await pg.click('.modal [data-a=stay]'); await pg.wait_for_timeout(300)
    # 3 picker: drag down, ask, keep picking → back in place
    await pg.click('.add-fab'); await pg.wait_for_timeout(500); await pg.locator('#pkL .pick').nth(2).click(); await pg.wait_for_timeout(200)
    sh=pg.locator('.modal .sheet').first; bb=await sh.bounding_box(); x=bb['x']+bb['width']/2; y=bb['y']+14
    await pg.mouse.move(x,y); await pg.mouse.down()
    for k in range(1,16): await pg.mouse.move(x,y+k*20); await pg.wait_for_timeout(15)
    await pg.mouse.up(); await pg.wait_for_timeout(500)
    print('3 asked', await pg.locator('.modal.pk-ask').count())
    await pg.click('.modal.pk-ask [data-a=stay]'); await pg.wait_for_timeout(500)
    print('3b picker back up', await pg.evaluate("(()=>{const s=document.querySelector('.modal .sheet'); return 'transform=\"'+s.style.transform+'\" top='+Math.round(s.getBoundingClientRect().top)})()"), 'before top', round(bb['y']))
    await pg.screenshot(path=OUT+'/v93-3-picker.png')
    await pg.click('#pkOk'); await pg.wait_for_timeout(400)
    await pg.click('[data-a=cancel]'); await pg.wait_for_timeout(300)
    if await pg.locator('.modal [data-a=yes]').count(): await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(400)
    # 1 PT form: back = draft only
    await pg.evaluate("(()=>{Object.assign(__DB['access/u0'],{isPTClient:true,ptAt:Date.now()}); __fire('access/u0')})()"); await pg.wait_for_timeout(800)
    while await pg.locator('.modal').count(): await pg.go_back(); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(400); await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(400)
    print('1 cta', await pg.inner_text('[data-a=ptSave]'), await pg.get_attribute('[data-a=ptSave]','class'))
    await pg.fill('#ptHc','172'); await pg.fill('#ptW','80'); await pg.click('[data-k=goals] [data-v=muscle]'); await pg.click('[data-k=train] [data-v=gym]'); await pg.wait_for_timeout(200)
    print('1b cta after some', await pg.inner_text('[data-a=ptSave]'))
    await pg.go_back(); await pg.wait_for_timeout(500)
    print('1c back → sent?', await pg.evaluate("!!(__DB['pt/u0']&&__DB['pt/u0'].a)"), 'modals', await pg.locator('.modal').count(), 'toast', await pg.inner_text('.toast') if await pg.locator('.toast').count() else '', 'sub', await pg.evaluate("JSON.stringify(history.state)"))
    await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(400)
    print('1d draft back', await pg.locator('.pt-draft').count(), await pg.input_value('#ptHc'), await pg.input_value('#ptW'), await pg.get_attribute('[data-k=train] [data-v=gym]','aria-checked'))
    await pg.screenshot(path=OUT+'/v93-1-draft.png')
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(400)
    print('1e incomplete submit refused', await pg.evaluate("!!(__DB['pt/u0']&&__DB['pt/u0'].a)"))
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    print('1f tab switch → no popup', await pg.locator('.modal').count(), await pg.evaluate("!!(__DB['pt/u0']&&__DB['pt/u0'].a)"))
    await pg.click('#tabs [data-tab=pt]'); await pg.wait_for_timeout(400)
    if (await pg.evaluate('(history.state||{}).s')) != 'form': await pg.click('[data-a=go-form]'); await pg.wait_for_timeout(400)  # v106: the PT tab reopens the form you left
    await pg.fill('#ptT','74'); await pg.fill('#ptSl','7')
    for k,v in [('level','intermediate'),('daysPerWeek','5'),('sessionMin','60'),('setup','gym'),('injuries','none'),('conditions','none'),('diet','nonveg'),('job','desk'),('smoke','none'),('alcohol','none')]:
      await pg.click(f'[data-k={k}] [data-v="{v}"]')
    await pg.wait_for_timeout(200); print('1g cta complete', await pg.inner_text('[data-a=ptSave]'), await pg.get_attribute('[data-a=ptSave]','class'))
    await pg.click('[data-a=ptSave]'); await pg.wait_for_timeout(900)
    print('1h sent', await pg.evaluate("(__DB['pt/u0'].a||{}).heightCm"), 'draft left', await pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('arclog_ptd_')).length"))
    print('errors', errs)
    await b.close()
asyncio.run(main())
