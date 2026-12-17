# v87: "#w=" text links (written by hand or by an AI): preview, matching to library names, supersets, notes, unknown exercise, add to My workouts
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
import re
EX=re.search(r'https://designer-annapurna\.github\.io/arc-log/#(w=Push\S+)', open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','ai-guide.txt')).read()).group(1)   # the example link in the AI guide
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    # 1 link opened before login: shows after signup
    await pg.goto('http://app.test/index.html#'+EX); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v87@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500087'); await pg.click('#aGo'); await pg.wait_for_timeout(3500)
    t=await pg.inner_text('.modal.shared') if await pg.locator('.modal.shared').count() else None
    print('1 preview', t.replace('\n',' / ')[:400] if t else None)
    await pg.screenshot(path=OUT+'/v87-1-preview.png')
    await pg.click('.modal.shared [data-a=add]'); await pg.wait_for_timeout(500)
    print('1b saved', await pg.evaluate("JSON.stringify(App.getS().routines[0].items.map(it=>[App.lib().find(e=>e.id===it.ex)?.name||it.ex, it.sets, it.g||'', it.note||'']))"), await pg.evaluate("App.getS().routines[0].name"))
    await pg.screenshot(path=OUT+'/v87-1b-saved.png')
    # 2 messy link from an AI: + for spaces, lower case, "x 4", unknown exercise, no sets
    messy = "w=Leg+Day+B;back+squat+(barbell)+x+4~5+reps;Romanian Deadlift (Barbell)*3;B:Leg Extension*3;B:Lying Leg Curl*3;Sled Sprint Intervals;calf raise*4"
    await pg.evaluate("h=>{location.hash=h}", messy); await pg.wait_for_timeout(1200)
    t=await pg.inner_text('.modal.shared') if await pg.locator('.modal.shared').count() else None
    print('2 preview', t.replace('\n',' / ')[:500] if t else None)
    await pg.screenshot(path=OUT+'/v87-2-messy.png')
    await pg.click('.modal.shared [data-a=add]'); await pg.wait_for_timeout(500)
    print('2b saved', await pg.evaluate("JSON.stringify(App.getS().routines[0].items.map(it=>[[...App.lib(),...App.getS().custom].find(e=>e.id===it.ex)?.name||it.ex, it.sets, it.g||'', it.note||'']))"), '| custom', await pg.evaluate("App.getS().custom.map(c=>c.name).join(',')"))
    # 3 broken links
    await pg.evaluate("h=>{location.hash=h}", "w=Only a name"); await pg.wait_for_timeout(800)
    print('3 one part → toast', await pg.locator('.toast').inner_text() if await pg.locator('.toast').count() else None, '| modal', await pg.locator('.modal.shared').count())
    print('errors', errs)
    await b.close()
asyncio.run(main())
