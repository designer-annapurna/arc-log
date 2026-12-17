# v86 admin: no plan bars, new Clients home (Active / PT / ₹ this month), Payments tab (month total, UPI / cash, add / edit / delete),
# ₹ Paise on the client page, "Payment bhi likh lo?" after giving a plan, More = exercise library + record + WhatsApp + logout
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from t50 import route
from playwright.async_api import async_playwright
OUT=os.environ.get('OUT','/tmp/shots'); os.makedirs(OUT,exist_ok=True)
W=int(os.environ.get('W','390'))
SEED = """(()=>{localStorage.setItem('mockGoogle','adv12rocks@gmail.com'); const s=Math.floor(Date.now()/1000), n=Date.now(), D={};
  const d0=new Date(), ymd=x=>{const a=new Date(n-x*864e5); return a.getFullYear()+'-'+String(a.getMonth()+1).padStart(2,'0')+'-'+String(a.getDate()).padStart(2,'0')};
  D['access/u1']={status:'active',email:'ravi@x.com',name:'Ravi Kumar',phone:'+919811122233',age:29,gender:'Male',approvedAt:{seconds:s-40*86400},expiresAt:{seconds:s+50*86400},planDays:90,isPTClient:true};
  D['access/u2']={status:'active',email:'neha@x.com',name:'Neha Sharma',phone:'+919811122244',age:31,gender:'Female',approvedAt:{seconds:s-25*86400},expiresAt:{seconds:s+4*86400},planDays:30};
  D['access/u3']={status:'active',email:'abhi@x.com',name:'Abhinav Vyas',phone:'+916375996245',unlimited:true,approvedAt:{seconds:s-90*86400}};
  D['access/u4']={status:'pending',email:'new@x.com',name:'Kunal',phone:'+919800000000',age:24,gender:'Male',requestedAt:{seconds:s-3600}};
  D['access/u5']={status:'active',email:'old@x.com',name:'Purana Client',approvedAt:{seconds:s-100*86400},expiresAt:{seconds:s-3*86400},planDays:90};
  D['payments/p1']={uid:'u1',name:'Ravi Kumar',amount:6000,mode:'upi',date:ymd(0),note:'90 din plan + PT',at:n};
  D['payments/p2']={uid:'u2',name:'Neha Sharma',amount:2500,mode:'cash',date:ymd(0),note:'30 din plan',at:n-1000};
  D['payments/p3']={uid:'u1',name:'Ravi Kumar',amount:5500,mode:'upi',date:ymd(40),note:'90 din plan',at:n-40*864e5};
  localStorage.setItem('mockDB',JSON.stringify(D));})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':W,'height':800}, device_scale_factor=2); await ctx.route('**/*', route)
    ad=await ctx.new_page(); errs=[]; ad.on('pageerror', lambda e: errs.append(str(e)))
    await ad.goto('http://app.test/arc-admin/'); await ad.evaluate(SEED); await ad.reload(); await ad.wait_for_timeout(500); await ad.click('#g'); await ad.wait_for_timeout(1800)
    await ad.click('[data-ct=active]'); await ad.wait_for_timeout(400)
    print('1 kpis', (await ad.inner_text('.kpis')).replace('\n',' / '), '| rails', await ad.locator('.rail').count(), '| nav', await ad.evaluate("[...document.querySelectorAll('#tabs button')].map(b=>b.textContent.trim()).join(',')"))
    await ad.screenshot(path=OUT+'/v86-1-clients.png', full_page=True)
    # Payments tab
    await ad.click('#tabs [data-t=pay]'); await ad.wait_for_timeout(400)
    print('2 pay hero', (await ad.inner_text('.pay-hero')).replace('\n',' / '), '| rows', await ad.locator('.prow').count(), '| fab', await ad.inner_text('#fab'))
    await ad.screenshot(path=OUT+'/v86-2-payments.png', full_page=True)
    await ad.click('[data-pm="-1"]'); await ad.wait_for_timeout(300); print('2b prev month rows', await ad.locator('.prow').count(), (await ad.inner_text('.ph-big')))
    await ad.click('[data-pm="1"]'); await ad.wait_for_timeout(300)
    # add a payment from the FAB: validation, pick client, cash
    await ad.click('#fab'); await ad.wait_for_timeout(300); await ad.click('.modal [data-save]'); await ad.wait_for_timeout(200); print('3 err', await ad.inner_text('#pErr'))
    await ad.fill('#pS','neha'); await ad.wait_for_timeout(200); await ad.click('.modal [data-pick="u2"]'); await ad.wait_for_timeout(200)
    print('3b who', (await ad.inner_text('.pwho')).replace('\n',' / '), '| quick', await ad.inner_text('#pQ'))
    await ad.click('.modal [data-save]'); await ad.wait_for_timeout(200); print('3c err', await ad.inner_text('#pErr'))
    await ad.fill('#pA','3,0a00'); print('3d typed', await ad.input_value('#pA'))
    await ad.click('.modal [data-mode=cash]'); await ad.fill('#pN','Dec PT'); await ad.screenshot(path=OUT+'/v86-3-add.png')
    await ad.click('.modal [data-save]'); await ad.wait_for_timeout(600)
    print('3e saved', await ad.evaluate("JSON.stringify(Object.entries(JSON.parse(localStorage.getItem('mockDB')||'{}')).length)"), '| hero', await ad.inner_text('.ph-big'), '| toast', await ad.locator('.toast').inner_text() if await ad.locator('.toast').count() else '')
    # edit + delete
    await ad.locator('.prow').first.click(); await ad.wait_for_timeout(300); print('4 edit title', await ad.inner_text('.modal h2'))
    await ad.click('.modal [data-pdel]'); await ad.wait_for_timeout(300); await ad.click('.modal [data-ok]'); await ad.wait_for_timeout(600); print('4b after delete', await ad.inner_text('.ph-big'))
    # client page: ₹ Paise
    await ad.click('#tabs [data-t=cl]'); await ad.wait_for_timeout(600); await ad.click('[data-ct=active]'); await ad.wait_for_timeout(300)
    await ad.click('[data-c="u1"]'); await ad.wait_for_timeout(600)
    print('5 segs', await ad.evaluate("[...document.querySelectorAll('.seg button')].map(b=>b.textContent).join('|')"), '| rails', await ad.locator('.rail').count())
    await ad.screenshot(path=OUT+'/v86-5-client.png')
    await ad.click('[data-sec=pay]'); await ad.wait_for_timeout(400); print('5b', (await ad.inner_text('.pay-sum')).replace('\n',' / '), '| rows', await ad.locator('#cpBody .prow').count())
    await ad.screenshot(path=OUT+'/v86-5b-client-pay.png', full_page=True)
    # give a plan → payment sheet offered
    await ad.click('[data-sec=plan]'); await ad.wait_for_timeout(300); await ad.click('[data-d="30"]'); await ad.click('[data-go]'); await ad.wait_for_timeout(1200)
    print('6 ask card', (await ad.inner_text('.payask')).replace('\n',' / ') if await ad.locator('.payask').count() else None, '| modal', await ad.locator('.modal').count())
    await ad.screenshot(path=OUT+'/v86-6-ask.png')
    await ad.click('[data-paask]'); await ad.wait_for_timeout(300); print('6b sheet note', await ad.input_value('#pN')); await ad.fill('#pA','2000'); await ad.click('.modal [data-save]'); await ad.wait_for_timeout(600)
    print('6c card gone', await ad.locator('.payask').count())
    await ad.go_back(); await ad.wait_for_timeout(400)
    # More + exercises
    await ad.click('#tabs [data-t=more]'); await ad.wait_for_timeout(300); print('7 more', (await ad.inner_text('.mlist')).replace('\n',' / ')[:200])
    await ad.screenshot(path=OUT+'/v86-7-more.png')
    await ad.click('[data-go=ex]'); await ad.wait_for_timeout(400); print('7b ex rows', await ad.locator('.row').count(), '| fab', await ad.inner_text('#fab'), '| nav more', await ad.locator('#tabs [data-t=more][aria-current=page]').count())
    await ad.click('.backl'); await ad.wait_for_timeout(300); print('7c back', await ad.locator('.mlist').count())
    ov=await ad.evaluate("document.documentElement.scrollWidth>innerWidth"); print('8 sideways overflow', ov)
    print('errors', errs)
    await b.close()
asyncio.run(main())
