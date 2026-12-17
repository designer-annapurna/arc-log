# v76: English is the default language; every screen is scanned for Hinglish left over. Language switch on More.
import asyncio, os, sys
os.environ['ARC_LANG']='en'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
SCAN = r"""() => { const W=new Set('karo kare karna karne karke karte hai hain hoga hogi hua hui hue nahi ke ka ki ko aur bhi jodo likho dekho abhi pehle baad wala wali wale kya chahiye kuch koi sab saara apna apni apne aapka aapke mera meri hatao naya nayi wapas dobara yahan sirf gaya gayi diya raha rahe rakho chuno dabao bharo kholo banao lagbhag jab tak agar phir isliye lekin hafte mahine din ghante kitne kitna mat hamesha shuru khatam'.split(' '));
  const out=new Set(); const vis=el=>{ for(;el&&el.nodeType===1;el=el.parentElement){ const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'||el.hidden) return false;} return true; };
  const hit=t=>t&&t.toLowerCase().split(/[^a-z]+/).some(w=>W.has(w));
  const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); for(let n=tw.nextNode();n;n=tw.nextNode()){ const p=n.parentElement; if(!p||/SCRIPT|STYLE/.test(p.tagName)||p.closest('[data-noi18n]')) continue; const t=n.nodeValue.trim(); if(hit(t)&&vis(p)) out.add(t.slice(0,140)); }
  document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e=>{ for(const a of ['placeholder','aria-label','title']){ const v=e.getAttribute(a); if(hit(v)&&vis(e)) out.add('@'+a+': '+v.slice(0,120)); } });
  return [...out]; }"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    left={}
    async def shot(name, full=False):
      await pg.wait_for_timeout(250); l=await pg.evaluate(SCAN)
      for t in l: left.setdefault(t, name)
      await pg.screenshot(path=f'{OUT}/{name}.png', full_page=full)
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(400); await shot('01-login')
    await pg.click('#tSignup'); await shot('02-signup')
    await pg.fill('#aEmail','t@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Lang Test'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500066'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    await shot('03-workout', True)
    await pg.locator('.rcard').first.click(); await shot('04-rview', True)
    await pg.click('[data-a=edit]'); await shot('05-edit', True)
    await pg.go_back(); await pg.wait_for_timeout(300)
    if await pg.locator('.modal [data-a]').count(): await shot('05b-leave')
    await pg.evaluate("history.back()"); await pg.wait_for_timeout(300)
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(300)
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(200); await pg.click('[data-a=start]'); await pg.wait_for_timeout(500); await shot('06-active', True)
    # how-to sheet from the first exercise image
    async def tryc(sel, name, back=True, full=False):
      loc=pg.locator(sel).first
      if not await loc.count() or not await loc.is_visible(): print('skip', name, sel); return False
      await loc.click(); await pg.wait_for_timeout(350); await shot(name, full)
      if back: await pg.go_back(); await pg.wait_for_timeout(350)
      return True
    await tryc('[data-thumb]', '07-howto', full=True)
    await pg.evaluate("(()=>{const a=App.getS().active; if(a){a.ui={...(a.ui||{}),notes:true}; App.render();}})()"); await pg.wait_for_timeout(200)  # v80: Note button is behind the ⋮ toggle
    await tryc('[data-a=note]', '07b-note')
    await tryc('[data-hd]', '07c-info')
    await tryc('.add-fab, [data-a=add]', '07d-picker')
    await tryc('[data-a=moreR], [data-a=more]', '07e-exmenu')
    await tryc('[data-a=finish]', '07f-finish')
    await tryc('[data-a=cancel]', '07g-cancel')
    await pg.click('#tabs [data-tab=history]'); await shot('08-history', True)
    await tryc('[data-a=histMenu]', '08a-histmenu', back=False)
    await tryc('.modal [data-a=newW]', '08b-newhist', full=True)
    await tryc('[data-a=pickM]', '08c-month')
    await pg.click('#tabs [data-tab=pt]'); await shot('09-pt', True)
    await pg.click('#tabs [data-tab=progress]'); await shot('10-progress', True)
    await pg.click('#tabs [data-tab=more]'); await shot('11-more', True)
    print('lang card', await pg.inner_text('.lang-card'))
    await tryc('[data-a=trash]', '11b-trash')
    await tryc('[data-a=shareList]', '11c-share')
    await tryc('[data-a=reset]', '11d-reset')
    await tryc('#profBtn', '11e-profile', back=False, full=True)
    await tryc('[data-a=pfEdit]', '11f-pfedit')
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(300)
    for k,v in left.items(): print('LEFT', v, '|', k)
    # switch to Hinglish
    await pg.click('[data-a=lang][data-l=hi]'); await pg.wait_for_timeout(2500)
    await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/12-more-hi.png')
    print('hi lang', await pg.evaluate("localStorage.getItem('arclog_lang')"), await pg.evaluate("document.documentElement.lang"), (await pg.inner_text('#view'))[:120].replace('\n',' / '))
    print('errors', errs); await b.close()
asyncio.run(main())
