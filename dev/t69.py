# v77 admin: the name given at approval stays, even when the client later renames themself; older approved clients get their current name kept
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':390,'height':844}); await ctx.route('**/*', route)
    ad=await ctx.new_page(); errs=[]; ad.on('pageerror', lambda e: errs.append(str(e)))
    await ad.goto('http://app.test/arc-admin/')
    await ad.evaluate("""localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), D={};
      D['access/u7']={status:'pending',email:'new@x.com',name:'Neha',age:29,gender:'Female',phone:'+919811122233',requestedAt:{seconds:s-3600}};
      D['access/u8']={status:'active',email:'old@x.com',name:'Purana Client',unlimited:true,approvedAt:{seconds:s-90*86400}};
      localStorage.setItem('mockDB',JSON.stringify(D))""")
    await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1500)
    D=await ad.evaluate("__DB"); print('1 old client kept', (D.get('admin_notes/u8') or {}).get('name'))
    await ad.click('[data-c=u7]'); await ad.wait_for_timeout(300); print('2 prefilled', await ad.input_value('#anm'))
    await ad.click('[data-d="90"]'); await ad.click('[data-go]'); await ad.wait_for_timeout(900)
    D=await ad.evaluate("__DB"); print('2b saved at approval', (D.get('admin_notes/u7') or {}).get('name'))
    # client renames themself
    await ad.evaluate("(()=>{__DB['access/u7'].name='Neha Sharma'; __DB['access/u8'].name='Naya Naam'; localStorage.setItem('mockDB',JSON.stringify(__DB))})()")
    await ad.close(); ad=await ctx.new_page(); ad.on('pageerror', lambda e: errs.append(str(e))); await ad.goto('http://app.test/arc-admin/'); await ad.wait_for_timeout(1500)
    if await ad.locator('#g').count() and await ad.locator('#g').is_visible(): await ad.click('#g'); await ad.wait_for_timeout(1500)
    await ad.click('[data-ct=active]'); await ad.wait_for_timeout(300)
    print('3 list', await ad.evaluate("[...document.querySelectorAll('.clist [data-c]')].map(x=>x.innerText.split('\\n')[0]).join(' | ')"))
    await ad.click('[data-c=u7]'); await ad.wait_for_timeout(300); print('3b page', await ad.inner_text('.cp-name'), '|', await ad.inner_text('.cp-hero .own') if await ad.locator('.cp-hero .own').count() else '')
    await ad.screenshot(path=OUT+'/v77-admin-name.png')
    print('errors', errs); await b.close()
asyncio.run(main())
