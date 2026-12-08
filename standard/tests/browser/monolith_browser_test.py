"""Browser test for monolith-m.html (R59). Runs the page in headless Chromium and checks what only a browser can show:
no page errors; the verdict line; each known-bad makes the right noise and restore clears it; the signed examples run on
WebCrypto Ed25519; the v0+4 crack follows a forged signature; the menu reaches all five layers.
Known-bad for the test itself: a copy of the page with one registry byte changed must FAIL the Core check.
Run:  python3 tests/browser/monolith_browser_test.py   (needs: pip install playwright && playwright install chromium)"""
import asyncio, os, sys, tempfile, pathlib
from playwright.async_api import async_playwright
PAGE = pathlib.Path(__file__).resolve().parents[2] / "monolith-m.html"
results = []
def check(ok, what): results.append(ok); print(f"{'pass' if ok else 'FAIL'}  {what}")
async def text(pg, sel): return await pg.inner_text(sel)
async def verdict(pg): return await pg.evaluate("document.getElementById('verdict').innerText")   # v0+5 replaced v0+3's line
async def wait_signed(pg):
    for _ in range(60):
        t = await text(pg, "#sout")
        if "signed, in the stone:" in t or "no WebCrypto Ed25519" in t: return t
        await pg.wait_for_timeout(100)
    return await text(pg, "#sout")
async def run(url, b, quiet=False):
    pg = await b.new_page(viewport={"width": 1500, "height": 1000}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(url); await pg.wait_for_timeout(800); sout = await wait_signed(pg); await pg.wait_for_timeout(500)
    core = "CONFORMS" in (await text(pg, "#herobar")) and "DOES NOT" not in (await text(pg, "#herobar"))
    return pg, errs, core, sout
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); print("chromium", b.version)
        pg, errs, core, sout = await run(PAGE.as_uri(), b)
        check(core, "v0 Core: the registry conforms in the browser")
        check("11/11" in sout, "v0+3 signed examples on WebCrypto Ed25519: 11/11")
        check("15/15" in (await text(pg, "#mout")), "v0+2 unsigned examples: 15/15")
        v = await verdict(pg); check("3 of 3 proven here" in v and "DACI registered" in v, "verdict at rest: 3 of 3 proven here + DACI registered")
        d = await pg.evaluate("(()=>{const s=strokeState('DACI');return s.status+'/'+s.trusted})()"); check(d == "SPECIFIED/true", f"v0+5 DACI stroke is stone: {d}")
        u = await pg.evaluate("window.stoneDaciUndefined"); v2 = await verdict(pg)
        check(u == 0 and "all 5 Core principles declared" in v2 and "not defined" not in v2, f"v0+6 DACI aligned: {u} principles undefined; verdict says all 5 declared")
        check(await pg.evaluate("window.stoneSignedCrack") is False, "v0+4 no signed crack at rest")
        await pg.click('button[onclick="hBad()"]'); await pg.wait_for_timeout(300)
        check("WARNING" in (await text(pg, "#hout")) and "document warns" in (await verdict(pg)), "KNOWN-BAD v0+1 open fence → HACI warns, verdict says so")
        await pg.reload(); await pg.wait_for_timeout(800); await wait_signed(pg); await pg.wait_for_timeout(500)   # fresh page: the HACI known-bad must not leak into the next section
        await pg.click('button[onclick="mBad()"]'); await pg.wait_for_timeout(300)
        check("14/15" in (await text(pg, "#mout")), "KNOWN-BAD v0+2 changed expected answer → 14/15")
        await pg.click('button[onclick="mRestore()"]'); await pg.wait_for_timeout(300)
        check("15/15" in (await text(pg, "#mout")), "v0+2 restore → 15/15")
        await pg.click('button[onclick="sBad()"]'); await pg.wait_for_timeout(1200)
        check("10/11" in (await text(pg, "#sout")) and await pg.evaluate("window.stoneSignedCrack") is True and "2 of 3 proven here" in (await verdict(pg)),
              "KNOWN-BAD v0+3 forged signature → 10/11, MACI crack, verdict 2 of 3")
        await pg.click('button[onclick="sRestore()"]'); await pg.wait_for_timeout(1200)
        check("11/11" in (await text(pg, "#sout")) and await pg.evaluate("window.stoneSignedCrack") is False, "v0+3 restore → 11/11, crack clears")
        ids = await pg.evaluate("window.stoneLayers"); ok = len(ids) == 5 and await pg.evaluate("window.stoneLayers.every(i=>i&&document.getElementById(i))")
        jumps = 0
        for i in ids[1:]:
            await pg.click(f'nav a[href="#{i}"]'); await pg.wait_for_timeout(250)
            jumps += await pg.evaluate(f"(()=>{{const t=document.getElementById('{i}').getBoundingClientRect().top;const atEnd=Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2;return Math.abs(t)<5||(atEnd&&t>=0&&t<innerHeight)}})()")   # lands: flush at the top, or in view when the page can't scroll further
        check(ok and jumps == 4, f"v0+4 menu: 5 layers resolve, {jumps}/4 jumps land")
        check(not errs, f"no page errors ({len(errs)})")
        # the test's own known-bad: one changed registry byte must fail the Core check
        src = PAGE.read_text(encoding="utf-8"); i = src.index('"name":"HACI"'); bad = src[:i] + '"name":"HACX"' + src[i + 13:]
        d = tempfile.mkdtemp(); f = pathlib.Path(d) / "bad.html"; f.write_text(bad, encoding="utf-8")
        pg2, _, core2, _ = await run(f.as_uri(), b)
        check(not core2 and "chain cracks" in (await text(pg2, "#herobar")), "KNOWN-BAD (test itself): one changed registry byte → the page reports a cracked chain")
        await b.close()
    print(f"{sum(results)}/{len(results)} browser checks"); sys.exit(0 if all(results) else 1)
asyncio.run(main())
