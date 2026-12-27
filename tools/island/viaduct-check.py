"""Photograph the elevated train and follow the paper to Double Dutch.

Chrome and optional touch emulation. No changes to traffic or storage.
"""

import argparse
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import sync_playwright


def check(page, base, touch):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    parts = urlsplit(base)
    q = dict(parse_qsl(parts.query))
    q.update(start="ride", show="train", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    wait("!!window.__game", timeout=180_000)
    ev = page.evaluate
    game = "window.__game"
    line = game + ".island.railway"
    people = game + ".island.locals.album"
    assert ev("!!" + line)
    page.locator("#overlay-text").tap() if touch else page.keyboard.press("Enter")
    wait(game + ".player.active && " + game + ".player.cycling")
    cdp = page.context.new_cdp_session(page) if touch else None

    def pedal(held):
        if not touch:
            (page.keyboard.down if held else page.keyboard.up)("w")
            return
        box = page.locator("#pad-stick").bounding_box()
        centre = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] * .15}
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if held else "touchEnd",
            "touchPoints": [centre] if held else [],
        })

    def ring():
        if touch:
            page.locator("[data-code=KeyL]").first.tap()
        else:
            page.keyboard.press("l")

    def read():
        guide()
        page.wait_for_selector(".mh-news[open] .mh-news-save[href^='data:image/jpeg']")

    def leave():
        if touch:
            page.locator(".mh-news-back").tap()
        else:
            page.keyboard.press("i")
        wait(game + ".player.active")

    def click(selector):
        loc = page.locator(selector)
        loc.tap() if touch else loc.click()

    def guide():
        if touch:
            page.locator("[data-code=KeyI]").first.tap()
        else:
            page.keyboard.press("i")

    wait(line + ".count()>=0")
    start = ev(game + ".player.pos.toArray()")
    # A long shader compilation can cost a whole cycle on a cold visit.
    wait(line + ".count()===2 && document.querySelector('.mh-street').innerText.match(/Two trains|双车/)",
         timeout=83_000)
    tick = ev(line + ".time")
    ring()
    wait(people + ".train?.site.count===2 && !" + people + ".active", timeout=15_000)
    assert ev(people + ".cover === " + people + ".train")
    assert ev(people + ".taken.size === 0")
    assert ev(game + ".player.pos.toArray()") == start
    image = ev(people + ".train.data")
    assert image.startswith("data:image/") and len(image)>6500
    read()
    assert "125th" in page.locator(".mh-news canvas").get_attribute("aria-label")
    save = ".mh-news-save"
    with page.expect_download() as downloaded:
        click(save)
    result = downloaded.value
    assert result.suggested_filename == "The-Manhattan-Post-west-125-2.jpg"
    assert result.path().stat().st_size>36000
    print(f"Both trains at t={tick:.3f}. Got {result.path().stat().st_size} bytes on the front page.")

    # Take an ordinary picture later and make sure the first meet is kept.
    leave()
    wait(line + ".count()>=0 && " + line + ".count()<2")
    ring()
    wait(people + ".cover.site.count<2 && !"+people+".active")
    assert ev(people + ".train.data") == image
    read()
    click(".mh-news-visit")
    wait(game + ".player.active && " + game + ".island.locals.subject?.key==='harlem-rope'")
    assert ev(game + ".player.cycling")
    who = game + ".island.locals"
    show = who + ".live.get(" + who + ".list.find(s=>s.key==='harlem-rope'))"
    wait(game + ".blocks.stats.remaining===0",timeout=45_000)
    ring()
    wait(show + ".pose.stage==='cue'")
    ring()
    wait(show + ".state.encore")
    wait(people + ".cover?.site.key==='harlem-rope' && !"+people+".active")
    assert ev(people + ".taken.size === 1")
    assert ev(people + ".train.data") == image
    print("A second photo, Double Dutch and a spin. One street portrait, no double counting.")

    page.reload(wait_until="domcontentloaded", timeout=120_000)
    wait("!!window.__game", timeout=180_000)
    assert ev(people + ".cover.site.key") == "harlem-rope"
    assert ev(people + ".train.data") == image
    page.locator("#overlay-text").tap() if touch else page.keyboard.press("Enter")
    wait(game + ".player.active && " + game + ".player.cycling")
    guide()
    click("#island-map[open] .mh-people")
    click("#island-map[open] .mh-special")
    page.wait_for_selector(".mh-news[open] .mh-news-save[href^='data:image/jpeg']")
    assert ev("document.querySelector('.mh-news-save').download.endsWith('-125-2.jpg')")
    click(".mh-news-back")
    click("#island-map[open] .mh-train")
    wait(game + ".player.active && " + line + ".count()>=0")
    before = ev(game + ".cycle.distance")
    pedal(True)
    try:
        wait(game + f".cycle.distance > {before+22}",timeout=21_000)
    finally:
        pedal(False)
    assert ev(people + ".taken.size === 1")
    assert not errors, errors
    print("Restored the special on reload. Returned to the bridge from the album and rode 22 m.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:4173/")
    parser.add_argument("--channel", default="chrome")
    parser.add_argument("--touch", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as w:
        browser = w.chromium.launch(channel=args.channel, headless=True)
        try:
            size = (390, 844) if args.touch else (1340, 790)
            page = browser.new_page(viewport=dict(zip(("width", "height"), size)),
                                    has_touch=args.touch, is_mobile=args.touch)
            check(page, args.url, args.touch)
            page.close()
        finally:
            browser.close()
