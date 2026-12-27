"""Ride the coffee route with keyboard input or Chrome's touch emulation.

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
    q.update(start="ride", show="coffee", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    wait("!!window.__game", timeout=180_000)
    ev = page.evaluate
    game = "window.__game"
    route = game + ".island.coffee"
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

    def choose(thing):
        thing.tap() if touch else thing.click()

    def guide():
        if touch:
            choose(page.locator("[data-code=KeyI]").first)
        else:
            page.keyboard.press("i")

    def ticket():
        page.wait_for_selector(".mh-boxoffice[open] a.mh-stubs[href^='data:image/png']")
        box = page.locator(".mh-boxoffice[open]")
        link = box.locator("a.mh-stubs")
        assert link.get_attribute("download") == "Elm-Theatre-42nd-1.png"
        assert box.evaluate("""e => {
            const c=e.querySelector('canvas'), size=e.getBoundingClientRect();
            return c.width===1776 && c.height===1124 && size.height>=250 &&
                e.scrollWidth <= e.clientWidth+2 && size.width <= window.innerWidth;
        }""")
        uri = link.get_attribute("href")
        assert len(uri) > 20000
        if touch:
            choose(box.locator(".mh-home"))
        else:
            page.keyboard.press("Escape")
        page.wait_for_selector(".mh-boxoffice", state="detached")
        return uri

    for i in (0, 1):
        pedal(True)
        try:
            wait(f"{route}.phase==='wait' && {route}.index==={i}", timeout=95_000)
            assert abs(ev(game + ".cycle.speed")) < .09
            assert ev(f"{route}.castAt[{i}].root.visible")
            assert ev(f"{route}.cup.root.visible")
            pos = ev(game + ".player.pos.toArray()")
            dist = ev(game + ".cycle.distance")
            assert (31 < dist < 36) if not i else (335 < dist < 341)
            assert ev(game + ".traffic.cars.length>0")
        finally:
            pedal(False)
        ring()
        wait(f"{route}.phase==='handover'")
        wait(f"{route}.phase==='{'lights' if i else 'ride'}'", timeout=17_000)
        assert pos == ev(game + ".player.pos.toArray()")
        assert ev(route + ".index") == 1
        assert ev(route + ".shows") == i
        if i == 0:
            assert ev(f"{route}.cup.root.position.distanceTo({route}.cup.target({game}.cycle.rig))") < .002
        print(f"Stop {i+1} at {dist:.2f} m. The cup changed hands.")

    assert ev(route + ".fresh")
    guide()
    stubs = ticket()
    wait(game + ".player.active")
    assert not ev(route + ".fresh")
    pedal(True)
    try:
        wait(f"!{route}.active && {game}.cycle.distance>365", timeout=25_000)
    finally:
        pedal(False)
    assert ev(game + ".player.cycling")
    page.reload(wait_until="domcontentloaded")
    wait("!!window.__game", timeout=180_000)
    assert ev(route + ".shows") == 1
    choose(page.locator("#overlay-text")) if touch else page.keyboard.press("Enter")
    wait(game + ".player.active")
    guide()
    choose(page.locator("#island-map .mh-people"))
    choose(page.locator("#island-map .mh-seats"))
    assert ticket() == stubs
    assert ev("document.querySelector('#island-map').open")
    assert not errors, errors
    print("Free riding resumed. Both seats survived reload.")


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
