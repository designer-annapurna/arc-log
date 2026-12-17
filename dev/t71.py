# v81 QA: edge cases — week strip before first workout, new-plan Cancel, error toast not following you,
# 40-char names with no spaces (no sideways overflow), bad set inputs, rest dock padding, trash delete/restore, language flip
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
OVER = """(()=>{const W=innerWidth, bad=[]; document.querySelectorAll('#view *').forEach(e=>{if(!e.getClientRects().length)return; const r=e.getBoundingClientRect(), cs=getComputedStyle(e);
  if(cs.position==='fixed'||e.closest('.start-sticky'))return; if(r.right>W+1||r.left<-1){bad.push((e.className||e.tagName)+':'+Math.round(r.left)+'..'+Math.round(r.right))}}); return [document.documentElement.scrollWidth>W, bad.slice(0,4)]})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':360,'height':640}); await ctx.route('**/*', route)
    pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('http://app.test/index.html'); await pg.wait_for_timeout(300)
    await pg.click('#tSignup'); await pg.fill('#aEmail','v81@x.com'); await pg.fill('#aPw','secret1'); await pg.fill('#aName','Ravi'); await pg.fill('#aAge','30'); await pg.click('[data-gfor=aGender] [data-gv="Male"]'); await pg.fill('#aPhone','9876500081'); await pg.click('#aGo'); await pg.wait_for_timeout(3000)
    # 1 week strip: new user has no "skip" days; first workout yesterday-ish → only days after it can be skipped
    print('1 skips new user', await pg.locator('.week .skip').count())
    await pg.evaluate("""(()=>{const S=App.getS(), d=new Date(); d.setHours(10,0,0,0); const k=(d.getDay()+6)%7; if(k>=2){d.setDate(d.getDate()-(k-1)); S.workouts.push({id:'w1',name:'X',start:d.getTime(),end:d.getTime()+3600e3,items:[]});} App.render(); window.__k=k})()""")
    await pg.wait_for_timeout(200); k=await pg.evaluate('__k')
    print('1b today idx', k, '| skip days', await pg.evaluate("[...document.querySelectorAll('.week span')].map((s,i)=>s.classList.contains('skip')?i:null).filter(x=>x!=null).join(',')"), '(expect', ','.join(str(i) for i in range(2,k)) if k>=2 else '', ')')
    # 2 new plan: Cancel button, empty → just leaves; with a name → asks, Yes drops it (not in trash)
    n0=await pg.evaluate("App.getS().routines.length")
    await pg.click('[data-a=newR]'); await pg.wait_for_timeout(300)
    print('2 buttons', await pg.evaluate("[...document.querySelectorAll('#view .row .btn')].map(b=>b.textContent).join('|')"))
    await pg.click('[data-a=cancelNew]'); await pg.wait_for_timeout(400); print('2b empty cancel → tab', await pg.evaluate("document.querySelector('[data-tab].on,[data-tab][aria-current]')?.dataset.tab"), 'plans', await pg.evaluate("App.getS().routines.length")==n0, 'modal', await pg.locator('.modal').count())
    await pg.click('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName','Temp plan'); await pg.click('[data-a=cancelNew]'); await pg.wait_for_timeout(300)
    print('2c ask', await pg.locator('.modal .h').inner_text()); await pg.click('.modal [data-a=no]'); await pg.wait_for_timeout(300); print('2d stays', await pg.locator('#rName').count())
    await pg.click('[data-a=cancelNew]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(500)
    print('2e plans', await pg.evaluate("App.getS().routines.length")==n0, '| trash', await pg.evaluate("JSON.stringify((App.getS().trash||[]).map(t=>t.item&&t.item.name))"), '| page', await pg.locator('#rName').count())
    # 3 error toast does not follow to another tab
    await pg.click('[data-a=newR]'); await pg.wait_for_timeout(300); await pg.fill('#rName',''); await pg.click('[data-a=done]'); await pg.wait_for_timeout(200)
    print('3 toast', await pg.locator('.toast').count()); await pg.click('#tabs [data-tab=history]'); await pg.wait_for_timeout(500); print('3b after tab', await pg.locator('.toast.t-bad').count())
    if await pg.locator('.modal').count(): await pg.click('.modal [data-a=drop]'); await pg.wait_for_timeout(400)
    await pg.click('#tabs [data-tab=workout]'); await pg.wait_for_timeout(300)
    # 4 40-char names with no spaces everywhere
    L='W'*40
    await pg.evaluate("""(L=>{const S=App.getS(), lib=App.lib(); const ex=lib[0]; S.routines[0].name=L; S.custom=S.custom||[];
      const n=Date.now(); S.workouts.push({id:'w2',name:L,start:n-3600e3,end:n-1800e3,items:[{ex:ex.id,sets:[{w:40,r:10,done:true}],note:'N'.repeat(300)}]}); App.render()})""", L)
    await pg.wait_for_timeout(300); print('4 home', await pg.evaluate(OVER)); await pg.screenshot(path=OUT+'/t71-4-home.png')
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); print('4b view', await pg.evaluate(OVER)); await pg.screenshot(path=OUT+'/t71-4b-view.png')
    await pg.click('[data-a=start]'); await pg.wait_for_timeout(500); print('4c active', await pg.evaluate(OVER)); await pg.screenshot(path=OUT+'/t71-4c-active.png')
    # 5 bad inputs in a set
    w=pg.locator('input[data-f=w]').first; r=pg.locator('input[data-f=r]').first
    for kg,rp in [('-5','0'),('99999','2000'),('abc','e'),('42.5','12')]:
      await w.fill(''); await w.type(kg) if kg!='abc' else await w.fill(''); await r.fill(''); await r.type(rp) if rp!='e' else None
      await pg.locator('body').click(position={'x':5,'y':300}); await pg.wait_for_timeout(250)
      t=await pg.locator('.toast').inner_text() if await pg.locator('.toast').count() else ''
      print('5', kg, rp, '→', await pg.evaluate("JSON.stringify(App.getS().active.items[0].sets[0])"), '| toast', t.replace('\n',' '))
    await pg.click('[data-a=ck][data-i="0"][data-s="0"]'); await pg.wait_for_timeout(400)
    print('5b done', await pg.evaluate("App.getS().active.items[0].sets[0].done"), '| resting', await pg.evaluate("document.body.classList.contains('resting')"))
    # 6 rest dock: at the bottom, Finish/Cancel are above the dock
    await pg.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)"); await pg.wait_for_timeout(300)
    print('6 finish clear', await pg.evaluate("(()=>{const f=document.querySelector('[data-a=finish]').getBoundingClientRect(), d=document.getElementById('rest').getBoundingClientRect(); return f.bottom<=d.top})()"))
    await pg.screenshot(path=OUT+'/t71-6-rest.png')
    await pg.evaluate("App.getS().active=null; App.render()"); await pg.wait_for_timeout(300)
    # 7 trash: swipe-delete flow via the delete button, then restore
    await pg.locator('.rcard').first.click(); await pg.wait_for_timeout(300); await pg.click('[data-a=delV]'); await pg.wait_for_timeout(300); await pg.click('.modal [data-a=yes]'); await pg.wait_for_timeout(500)
    n1=await pg.evaluate("App.getS().routines.length"); await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(300); await pg.click('[data-a=trash]'); await pg.wait_for_timeout(300)
    print('7 trash cards', await pg.locator('.tr-card').count(), await pg.evaluate(OVER)); await pg.screenshot(path=OUT+'/t71-7-trash.png')
    await pg.locator('.tr-card').first.click(); await pg.wait_for_timeout(300); print('7a item', await pg.evaluate(OVER)); await pg.screenshot(path=OUT+'/t71-7a-item.png'); await pg.click('[data-a=restore]'); await pg.wait_for_timeout(500); print('7b restored', await pg.evaluate("App.getS().routines.length")==n1+1)
    # 8 language flip there and back on every tab
    for lang in ['en','hi','en']:
      await pg.click('#tabs [data-tab=more]'); await pg.wait_for_timeout(200); await pg.evaluate(f"window.setLang('{lang}')"); await pg.wait_for_timeout(300)
      for t in ['workout','history','progress','pt','more']: await pg.click(f'#tabs [data-tab={t}]'); await pg.wait_for_timeout(200)
    print('8 lang ok', await pg.evaluate("document.documentElement.lang"))
    print('errors', errs)
    await b.close()
asyncio.run(main())
