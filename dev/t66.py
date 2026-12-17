# v76: tab keeps its inner page, scroll back without jump, drag needs a short hold
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','t@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Tab Test'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500055'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # scroll on Workout main → History → back to Workout: same place, no jump through the top
    await pg.evaluate("scrollTo(0, 700)"); await pg.wait_for_timeout(150); y0=await pg.evaluate('scrollY')
    await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(300)
    await pg.evaluate("window.__ys=[]; window.addEventListener('scroll', ()=>__ys.push(scrollY))")
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(500)
    print('1 workout scroll', y0, await pg.evaluate('scrollY'), 'seen', await pg.evaluate('__ys.slice(0,6)'))
    # open a saved workout, go to More, come back → the saved workout page again
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); n=await pg.inner_text('.rv-name')
    await pg.evaluate("scrollTo(0, 300)"); await pg.wait_for_timeout(100)
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(400)
    print('2 back on', await pg.evaluate("JSON.stringify(history.state)"), await pg.inner_text('.rv-name') if await pg.locator('.rv-name').count() else None, '=', n, 'scroll', await pg.evaluate('scrollY'))
    await pg.go_back(); await pg.wait_for_timeout(400); print('2b phone back →', await pg.evaluate("JSON.stringify(history.state)"), await pg.locator('.rcard').count() > 0)
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(300)
    print('3 tab again → main', await pg.evaluate("JSON.stringify(history.state)"), await pg.locator('.rcard').count() > 0)
    # drag: a quick swipe on the handle does not move; a hold then move does
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=edit]'); await pg.wait_for_timeout(300)
    order=lambda: pg.evaluate("[...document.querySelectorAll('.ri-wrap b.sp')].map(x=>x.textContent).join('|')")
    o0=await order(); g=await pg.locator('.ri-wrap .grip').first.bounding_box(); x=g['x']+g['width']/2; y=g['y']+g['height']/2
    await pg.mouse.move(x,y); await pg.mouse.down(); await pg.mouse.move(x,y+150,steps=5); await pg.mouse.up(); await pg.wait_for_timeout(400)
    o1=await order(); print('4 quick drag moved?', o0!=o1)
    await pg.mouse.move(x,y); await pg.mouse.down(); await pg.wait_for_timeout(350); await pg.mouse.move(x,y+150,steps=8); await pg.mouse.up(); await pg.wait_for_timeout(500)
    o2=await order(); print('5 hold drag moved?', o1!=o2)
    print('errors', errs); await b.close()
asyncio.run(main())
