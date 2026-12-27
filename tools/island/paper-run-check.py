"""Ride the morning route with a real keyboard or Chrome's touch emulation.

Use an isolated Playwright context against a built game with WebGL 2 enabled.
The test reads the simulation but never places the rider or clears traffic.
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
    q.update(start="ride", post="1", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    wait("!!window.__game", timeout=180_000)
    ev = page.evaluate
    game = "window.__game"
    route = game + ".island.route"
    people = game + ".island.locals.album"
    assert ev(route + ".active")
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
        if touch:
            page.locator("[data-code=KeyI]").first.tap()
        else:
            page.keyboard.press("i")
        page.wait_for_selector(".mh-news[open] .mh-news-save[href^='data:image/jpeg']")

    def leave():
        if touch:
            page.locator(".mh-news-back").tap()
        else:
            page.keyboard.press("i")
        wait(game + ".player.active")

    for i, number in enumerate([38, 53, 83]):
        pedal(True)
        try:
            wait(f"{route}.target?.number === {number} && {route}.stage === 'ride' && "
                 f"Math.abs({game}.cycle.speed)<.08 && {game}.cycle.brake && "
                 f"/送报|Deliver/.test({route}.hud().hint)", timeout=85_000)
        finally:
            pedal(False)
        position = ev(game + ".player.pos.toArray()")
        for attempt in range(4):
            ring()
            page.wait_for_timeout(450)
            wait(f"{route}.stage !== 'toss'", timeout=15_000)
            if ev(route + ".stage") in ("steps", "hello"):
                break
            page.wait_for_timeout(650)
        wait(route + ".stage === 'hello'", timeout=22_000)
        assert ev(game + ".player.pos.toArray()") == position
        assert ev(route + ".arc.landing.entry.number") == number
        assert ev(game + ".island.subscriber.current.entry.number") == number
        assert ev(game + ".island.subscriber.current.closed")
        ring()
        wait(route + ".issued", timeout=12_000)
        assert ev(people + ".clippings.size") == i + 1
        assert ev(people + ".taken.size") == 0
        read()
        if number == 83:
            page.wait_for_selector(".mh-news-switch")
            link = page.locator(".mh-news-save")
            assert link.get_attribute("download") == "The-Manhattan-Post-perry.jpg"
            switch = page.locator(".mh-news-switch")
            switch.tap() if touch else switch.click()
            assert link.get_attribute("download") == "The-Manhattan-Post-83.jpg"
        leave()
        print(f"No. {number}  {ev(game + '.cycle.distance'):.1f} m  {i + 1} portraits")

    pedal(True)
    try:
        wait(f"!{route}.active && {game}.cycle.speed > 1", timeout=9_000)
        assert ev(game + ".player.camera.zoom") == 1
    finally:
        pedal(False)
    page.reload(wait_until="domcontentloaded", timeout=120_000)
    wait("!!window.__game", timeout=180_000)
    assert ev(people + ".clippings.size") == 3
    assert ev(people + ".cover.site.no") == 83
    assert ev(people + ".taken.size") == 0
    assert not errors, errors
    print("Back to free riding. Three distinct clippings survived reload.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:4173/")
    parser.add_argument("--channel", default="chrome")
    parser.add_argument("--touch", action="store_true")
    args = parser.parse_args()
    with sync_playwright() as w:
        browser = w.chromium.launch(channel=args.channel, headless=True)
        try:
            size = (390, 844) if args.touch else (1280, 720)
            page = browser.new_page(viewport=dict(zip(("width", "height"), size)),
                                    has_touch=args.touch, is_mobile=args.touch)
            check(page, args.url, args.touch)
            page.close()
        finally:
            browser.close()
