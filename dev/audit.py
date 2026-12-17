# Full-app audit: visits every page and sheet of the user app, runs layout / language / error checks on each.
# usage: OUT=dir W=360 H=640 LANG=en python3 audit.py   → prints ISSUE lines, saves one screenshot per page
import asyncio, os, sys, json
LANG = os.environ.get('LANG_UI', 'en')
os.environ['ARC_LANG'] = 'en' if LANG == 'en' else ''
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT = os.environ.get('OUT', '/tmp/audit'); os.makedirs(OUT, exist_ok=True)
W, H = int(os.environ.get('W', 360)), int(os.environ.get('H', 640))

CHECK = r"""([lang, atBottom]) => {
  const out = [], vis = el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; } return true; };
  const iw = innerWidth, ih = innerHeight;
  if (document.documentElement.scrollWidth > iw + 1) out.push('page scrolls sideways: ' + document.documentElement.scrollWidth + 'px');
  const inScroller = el => { for (let e = el.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll|hidden)/.test(cs.overflowX) && e !== document.body && e !== document.documentElement) return true; if (cs.transform !== 'none' && e.classList.contains('swipe-card')) return true; } return false; };
  document.querySelectorAll('body *').forEach(el => { if (el.closest('#tabs') || !vis(el)) return; const r = el.getBoundingClientRect();
    if ((r.right > iw + 1 || r.left < -1) && !inScroller(el) && getComputedStyle(el).position !== 'fixed' && r.width < iw * 3) out.push('off screen sideways: ' + (el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right) + ' "' + (el.innerText || '').trim().slice(0, 30) + '"'); });
  const tabs = document.querySelector('#tabs'); const fixedBottom = [...document.querySelectorAll('body *')].filter(e => { const cs = getComputedStyle(e); return cs.position === 'fixed' && vis(e) && !e.closest('.modal') && !e.classList.contains('toast') && !e.closest('.toast') && e.getBoundingClientRect().top > ih * 0.5 && e.getBoundingClientRect().height < ih * 0.5; });
  const covers = fixedBottom.map(e => e.getBoundingClientRect());
  const modal = document.querySelector('.modal');
  const scope = modal || document.querySelector('#view') || document.body;
  scope.querySelectorAll('button, a, input, textarea, select, [role=button], [role=switch], label.tgl').forEach(el => { if (!vis(el)) return; const r = el.getBoundingClientRect(); const nm = (el.getAttribute('aria-label') || el.innerText || el.placeholder || el.value || '').trim();
    if (!nm && el.tagName !== 'INPUT' && el.tagName !== 'TEXTAREA' && !el.querySelector('img[alt]')) out.push('no name: ' + el.outerHTML.slice(0, 80));
    if ((r.height < 30 || r.width < 30) && !el.closest('.hdinfo') && el.tagName !== 'A' && !el.matches('input[type=checkbox]') && r.width > 0) out.push('small target ' + Math.round(r.width) + 'x' + Math.round(r.height) + ': "' + nm.slice(0, 25) + '"');
    if (!modal && atBottom) for (const c of covers) { if (fixedBottom.some(f => f.contains(el))) continue; if (r.bottom > c.top + 2 && r.top < c.bottom && r.right > c.left && r.left < c.right && r.top >= 0 && r.bottom <= ih) { out.push('under bottom bar/dock: "' + nm.slice(0, 30) + '"'); break; } } });
  document.querySelectorAll('img').forEach(i => { if (vis(i) && i.complete && !i.naturalWidth && i.src) out.push('broken image ' + i.src.split('/').pop()); });
  const ids = {}; document.querySelectorAll('[id]').forEach(e => { ids[e.id] = (ids[e.id] || 0) + 1; }); Object.entries(ids).forEach(([k, v]) => { if (v > 1) out.push('duplicate id #' + k); });
  if (lang === 'en') { const Wd = new Set('karo kare karna karne karke karte hai hain hoga hogi hua hui hue nahi ke ka ki ko aur bhi jodo likho dekho abhi pehle baad wala wali wale kya chahiye kuch koi sab saara apna apni apne aapka aapke mera meri hatao naya nayi wapas dobara yahan sirf gaya gayi diya raha rahe rakho chuno dabao bharo kholo banao lagbhag jab tak agar phir lekin hafte mahine din ghante kitne kitna mat hamesha shuru khatam pichhla pichhli baaki kal aaj'.split(' '));
    const hit = t => t && t.toLowerCase().split(/[^a-z]+/).some(w => Wd.has(w)); const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const p = n.parentElement; if (!p || /SCRIPT|STYLE/.test(p.tagName) || p.closest('[data-noi18n]') || p.closest('textarea')) continue; const t = n.nodeValue.trim(); if (hit(t) && vis(p)) out.push('hinglish: "' + t.slice(0, 90) + '"'); }
    document.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { for (const a of ['placeholder', 'aria-label', 'title']) { const v = e.getAttribute(a); if (hit(v) && vis(e)) out.push('hinglish @' + a + ': "' + v.slice(0, 80) + '"'); } }); }
  return [...new Set(out)];
}"""

async def main():
  async with async_playwright() as p:
    b = await p.chromium.launch(); ctx = await b.new_context(viewport={'width': W, 'height': H}, has_touch=True, is_mobile=True); await ctx.route('**/*', route)
    if LANG == 'hi': await ctx.add_init_script("try{localStorage.setItem('arclog_lang','hi')}catch(e){}")
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:200]))
    pg.on('console', lambda m: errs.append('console.' + m.type + ': ' + m.text[:200]) if m.type == 'error' else None)
    seen = {}; n = [0]
    async def audit(name, full=False):
      await pg.wait_for_timeout(350); n[0] += 1
      for scroll in ([0, 1] if not await pg.locator('.modal').count() else [0]):
        if scroll: await pg.evaluate("window.scrollTo(0, document.documentElement.scrollHeight)"); await pg.wait_for_timeout(250)
        for i in await pg.evaluate(CHECK, [LANG, bool(scroll)]):
          k = name + '|' + i
          if k not in seen: seen[k] = 1; print('ISSUE', name, '::', i)
      await pg.evaluate("window.scrollTo(0,0)")
      await pg.screenshot(path=f'{OUT}/{n[0]:02d}-{name}.png', full_page=full)
      while errs: print('ISSUE', name, '::', errs.pop(0))
    async def click(sel, name=None, wait=350):
      loc = pg.locator(sel).first
      if not await loc.count(): print('MISSING', name or sel); return False
      try: await loc.scroll_into_view_if_needed(timeout=2000); await loc.click(timeout=3000)
      except Exception as e: print('NOCLICK', name or sel, str(e).split('\n')[0][:120]); return False
      await pg.wait_for_timeout(wait); return True
    async def back(): await pg.go_back(); await pg.wait_for_timeout(350)
    async def close_modal():
      for _ in range(3):
        if not await pg.locator('.modal').count(): return
        await back()

    # login / signup
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(500); await audit('login')
    await click('#tSignup'); await audit('signup')
    await click('#aGo'); await audit('signup-empty-errors')
    await pg.fill('#aEmail', 'audit@x.com'); await pg.fill('#aPw', 'secret1'); await pg.fill('#aName', 'Audit User'); await pg.fill('#aAge', '30'); await click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone', '9876500099'); await click('#aGo', wait=3000)
    await audit('workout-home')
    # saved workouts
    await click('[data-a=rSearch]'); await audit('workout-search'); await click('[data-a=rSearch]')
    await click('[data-a=moreR]'); await audit('workout-card-open')
    await click('.rcard', 'rcard'); await audit('rview')
    await click('[data-a=rvMenu]'); await audit('rview-menu'); await click('.modal [data-a=dup]'); await audit('dup-sheet'); await close_modal(); await close_modal()
    await click('[data-a=edit]'); await audit('routine-edit')
    await click('.add-fab'); await audit('picker'); await click('.sheet .filters button:nth-child(2)'); await audit('picker-chest')
    await pg.locator('#pkL .pick').first.click(); await pg.wait_for_timeout(150); await audit('picker-1-picked'); await close_modal()
    await click('.note-ic'); await audit('routine-note-sheet'); await close_modal()
    await back(); await audit('routine-leave-ask'); await close_modal()
    await click('[data-a=done]', 'routine Update'); await back(); await back()
    await click('[data-tab=workout]'); await pg.evaluate("window.scrollTo(0,0)")
    await click('[data-a=newR]'); await audit('new-routine'); await back(); await audit('new-routine-leave'); await close_modal()
    if await pg.locator('.modal').count(): await close_modal()
    await click('[data-tab=workout]')
    # running workout
    await click('.rcard'); await click('[data-a=start]', wait=600); await audit('active', True)
    await click('[data-a=more]'); await audit('active-ex-menu'); await click('.modal input[data-t=notes]'); await click('.modal input[data-t=move]'); await click('.modal input[data-t=ss]'); await close_modal(); await audit('active-all-toggles', True)
    await click('[data-a=note]'); await audit('active-note-sheet'); await pg.fill('#noteIn', 'Seat 4'); await click('.modal [data-a=ok]')
    await click('[data-hd]'); await audit('active-col-info'); await close_modal()
    await click('[data-thumb]'); await audit('active-howto', True); await close_modal()
    r = pg.locator('input[data-f=r][data-i="0"][data-s="0"]'); w = pg.locator('input[data-f=w][data-i="0"][data-s="0"]')
    await w.fill('40'); await r.fill('10'); await click('[data-a=ck][data-i="0"][data-s="0"]', wait=600); await audit('active-rest')
    await click('.add-fab'); await audit('active-picker'); await close_modal()
    await click('[data-a=rename]'); await audit('active-rename'); await close_modal()
    await click('[data-a=shareA]'); await audit('active-share'); await close_modal()
    await click('[data-a=finish]'); await audit('active-finish-ask'); await close_modal()
    await click('[data-a=cancel]'); await audit('active-cancel-ask'); await close_modal()
    # other tabs while a workout runs
    await click('[data-tab=history]'); await audit('history-running')
    await click('[data-tab=workout]')
    # finish with every set done: tick all sets through the data, then Finish
    await pg.evaluate("(()=>{const A=App.getS().active; A.items.forEach(it=>it.sets.forEach(s=>{s.w=s.w||30;s.r=s.r||10;s.done=true;})); App.render();})()"); await pg.wait_for_timeout(300)
    await click('[data-a=finish]', wait=600); await audit('finish-confirm'); await click('.modal [data-a=yes], .modal [data-a=ok]', wait=900); await audit('finish-result'); await close_modal()
    await pg.evaluate("""(()=>{const S=App.getS(), n=Date.now(), ids=[...new Set(S.routines.flatMap(r=>r.items.map(i=>i.ex)))]; for(let k=1;k<9;k++){const st=n-k*2.5*864e5; S.workouts.push({id:'a'+k,name:'Workout '+k,start:st,end:st+3.6e6,items:ids.slice(0,4).map(e=>({ex:e,sets:[{w:40+k,r:8,done:true},{w:42+k,r:6,done:true}]}))});} S.runs=(S.runs||[]).concat([{id:'r1',date:new Date(n-3*864e5).toISOString().slice(0,10),km:5.2,time:1680},{id:'r2',date:new Date(n-10*864e5).toISOString().slice(0,10),km:8,time:2900}]); App.render();})()""")
    # history
    await click('[data-tab=history]'); await audit('history')
    await click('.hist-card'); await audit('history-detail', True)
    await click('[data-a=hedit]'); await audit('history-edit'); await back(); await close_modal()
    await click('[data-tab=history]'); await click('[data-tab=history]')
    await click('[data-a=histMenu]'); await audit('history-menu'); await click('.modal [data-a=newW]'); await audit('history-new'); await click('[data-a=saveH]'); await audit('history-new-errors'); await back(); await close_modal()
    await click('[data-tab=history]'); await click('[data-a=pickM]'); await audit('month-picker'); await close_modal()
    await click('[data-a=prevM]'); await audit('history-prev-month')
    # progress
    await click('[data-tab=progress]'); await audit('progress', True)
    await click('#progSel'); await audit('progress-picker'); await click('.pg-row'); await audit('progress-exercise', True)
    # PT (off)
    await click('[data-tab=pt]'); await audit('pt-apply', True)
    # more
    await click('[data-tab=more]'); await audit('more', True)
    await click('#profBtn'); await audit('profile', True); await click('[data-a=pfEdit]'); await audit('profile-edit'); await close_modal(); await back()
    await click('[data-tab=more]'); await click('[data-a=trash]'); await audit('trash'); await back()
    await click('[data-tab=more]'); await click('[data-a=shareList]'); await audit('share-list'); await back()
    await click('[data-tab=more]'); await click('#profBtn'); await click('[data-a=reset]'); await audit('reset-ask'); await close_modal()
    await click('[data-a=delAcc]'); await audit('delete-account-ask'); await close_modal(); await back()
    await click('[data-tab=more]')
    await click('[data-a=logout]'); await audit('logout-ask'); await close_modal()
    # PT on: form + check-in
    U = await pg.evaluate("Object.keys(__DB).find(k=>k.startsWith('access/')&&__DB[k].email==='audit@x.com').split('/')[1]")
    await pg.evaluate(f"(()=>{{Object.assign(__DB['access/{U}'],{{isPTClient:true,ptAt:Date.now()}}); __fire('access/{U}')}})()"); await pg.wait_for_timeout(900)
    await click('[data-tab=pt]'); await audit('pt-on-start'); await click('[data-a=go-form]'); await audit('pt-form', True)
    await click('[data-a=ptSave]'); await audit('pt-form-errors', True); await back(); await close_modal()
    await click('[data-tab=workout]'); await audit('workout-end')
    print('DONE', n[0], 'pages'); await b.close()
asyncio.run(main())
