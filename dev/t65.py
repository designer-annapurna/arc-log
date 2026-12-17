# v74: note sheet + strip (active, saved workout edit/view), Pichhla only in running workout, duplicate saved workout, shared link sheet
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
    await pg.click('#tSignup'); await pg.fill('#aEmail','n@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Note Test'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500044'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # saved workout: edit → note via sheet
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=edit]'); await pg.wait_for_timeout(300)
    await pg.click('.note-ic[data-i="0"]'); await pg.wait_for_timeout(400)
    await pg.click('.modal [data-tag="Tempo"]'); await pg.keyboard.type('3 sec neeche'); await pg.click('.modal [data-tag="Grip"]'); await pg.keyboard.type('shoulder se wide')
    print('1 sheet text', await pg.input_value('#noteIn'), await pg.inner_text('#noteCnt'))
    await pg.screenshot(path=OUT+'/v74-1-note-sheet.png')
    await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    print('2 strip', await pg.inner_text('.ri-wrap .note-strip'), '| icon on', await pg.locator('.note-ic.on').count(), '| update', await pg.evaluate("document.querySelector('[data-a=done]').className"))
    await pg.screenshot(path=OUT+'/v74-2-edit-strip.png')
    await pg.click('[data-a=done]'); await pg.wait_for_timeout(400)
    print('3 view note', await pg.inner_text('.rv-row .note-strip'), '| pichhli baar text', await pg.locator('text=Pichhli baar').count())
    await pg.screenshot(path=OUT+'/v74-3-view.png')
    # duplicate
    await pg.click('[data-a=rvMenu]'); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+'/v75-menu.png'); await pg.click('.modal [data-a=dup]'); await pg.wait_for_timeout(500)
    print('4 name prefill', await pg.input_value('#dupN')); await pg.screenshot(path=OUT+'/v75-dup.png')
    await pg.click('.modal [data-a=save]'); await pg.wait_for_timeout(600)
    print('4b list', await pg.evaluate("App.getS().routines.map(r=>r.name).join(' | ')"), '| page', await pg.evaluate("JSON.stringify(history.state)"))
    await pg.locator('.rcard').nth(1).click(); await pg.wait_for_timeout(300); await pg.click('[data-a=rvMenu]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=dup]'); await pg.wait_for_timeout(400)
    await pg.fill('#dupN','Push day B'); await pg.click('.modal [data-a=edit]'); await pg.wait_for_timeout(600)
    print('4c edit copy', await pg.input_value('#rName'), await pg.evaluate("JSON.stringify(history.state)"), await pg.evaluate("App.getS().routines[0].name"))
    await pg.go_back(); await pg.wait_for_timeout(400); await pg.go_back(); await pg.wait_for_timeout(400)
    await pg.click('[data-a=moreR] >> nth=0'); await pg.wait_for_timeout(300); print('4d card notes', await pg.locator('.rc-note').count())
    await pg.screenshot(path=OUT+'/v75-card.png', full_page=True)
    await pg.screenshot(path=OUT+'/v74-4-list.png')
    # start: Pichhla column in the running workout, note carried, change note from the strip
    await pg.locator('.rcard').nth(2).click(); await pg.wait_for_timeout(300); await pg.click('[data-a=start]'); await pg.wait_for_timeout(500)
    print('5 active prev col', await pg.locator('[data-hd=prev]').count() > 0, '| strip', await pg.inner_text('.ex .note-strip'))
    await pg.click('.ex .note-strip'); await pg.wait_for_timeout(400); print('5b sheet prefill', await pg.input_value('#noteIn'), '| remove btn', await pg.locator('.modal [data-a=rm]').count(), '| top labels', await pg.locator('.aw-edit.lab span').all_inner_texts())
    await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    bb=await pg.locator('.ex .note-sw').first.bounding_box(); x=bb['x']+bb['width']-20; y=bb['y']+bb['height']/2
    await pg.mouse.move(x,y); await pg.mouse.down(); await pg.mouse.move(x-60,y,steps=4); await pg.mouse.move(x-200,y,steps=6); await pg.mouse.up(); await pg.wait_for_timeout(400); await pg.screenshot(path=OUT+'/v75-note-swipe.png'); await pg.click('.note-sw .swipe-del'); await pg.wait_for_timeout(500); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(700)  # v77: removing a note asks first
    print('5c removed by swipe', await pg.locator('.ex .note-sw').count(), repr(await pg.evaluate("App.getS().active.items[0].note || ''")))
    # empty note save: quiet
    await pg.wait_for_timeout(3000); await pg.evaluate("(()=>{const a=App.getS().active; if(a){a.ui={...(a.ui||{}),notes:true}; App.render();}})()"); await pg.wait_for_timeout(200); await pg.click('.note-ic[data-i="1"]'); await pg.wait_for_timeout(400); await pg.click('.modal [data-a=ok]'); await pg.wait_for_timeout(300)
    print('5d empty save toast', await pg.locator('.toast').all_inner_texts())
    await pg.screenshot(path=OUT+'/v74-5-active.png')
    print('errors', errs); await b.close()
asyncio.run(main())
