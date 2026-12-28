"""Ride the circle, launch a paper boat and enter the atrium with keyboard input or Chrome's touch emulation.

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
    q.update(start="ride", show="sail", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    wait("!!window.__game", timeout=180_000)
    ev = page.evaluate
    game = "window.__game"
    route = game + ".island.sail"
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

    def choose(thing):
        thing.tap() if touch else thing.click()

    def guide():
        if touch:
            choose(page.locator("[data-code=KeyI]").first)
        else:
            page.keyboard.press("i")

    def postcard(enter=False):
        page.wait_for_selector(".mh-boxoffice[open] a.mh-stubs[href^='data:image/png']")
        box = page.locator(".mh-boxoffice[open]")
        link = box.locator("a.mh-stubs")
        assert link.get_attribute("download") == "Columbus-Circle-1.png"
        assert box.evaluate("""e => {
            const c=e.querySelector('canvas'), size=e.getBoundingClientRect();
            return c.width===1800 && c.height===1260 && size.height>=250 &&
                e.scrollWidth <= e.clientWidth+2 && size.width <= window.innerWidth;
        }""")
        uri = link.get_attribute("href")
        assert len(uri) > 20000
        if enter:
            choose(box.locator(".mh-dock"))
        elif touch:
            choose(box.locator(".mh-news-back"))
        else:
            page.keyboard.press("Escape")
        page.wait_for_selector(".mh-boxoffice", state="detached")
        return uri

    assert ev(route + ".shows===0")
    assert ev(game + ".traffic.cars.length>0")
    wait(route + ".keeper?.root.visible")
    assert ev(route + ".keeper.hand.distanceTo(" + route + ".keeper.boat.position)") < .05
    pedal(True)
    try:
        for i in (1, 2, 3):
            wait(f"{route}.track?.stamp >= {i}", timeout=36_000)
            print(i, "banks", ev(game + ".cycle.distance"))
        wait(route + ".phase==='launch'", timeout=20_000)
        assert abs(ev(game + ".cycle.speed")) < .18
        assert 64 < ev(game + ".cycle.distance") < 66
        assert not ev(route + ".fresh")
    finally:
        pedal(False)
    wait(route + ".phase==='card'", timeout=20_000)
    assert ev(route + ".shows===1 && " + route + ".fresh")
    assert ev(f"""{game}.player.colliders.water({route}.keeper.boat.position.x,
                                                    {route}.keeper.boat.position.z)""")
    guide()
    picture = postcard(enter=True)
    wait(game + ".player.active")
    assert not ev(route + ".fresh")
    assert ev(route + ".phase==='hall'")
    assert ev(game + ".player.camera.zoom===1")
    entry = f"""{game}.landmarks.circle.plan.span.toLocal(
        {game}.player.pos.x,{game}.player.pos.z)[1]"""
    assert ev(entry) > 10
    pedal(True)
    try:
        wait(route + ".phase==='moored'", timeout=23_000)
        assert -8 < ev(entry) < -7.25
        print("In the atrium", ev(entry))
    finally:
        pedal(False)
    assert ev(game + ".player.cycling")
    choose(page.locator("[data-code=KeyL]").first) if touch else page.keyboard.press("l")
    wait(route + ".phase==='farewell'")
    wait(game + ".landmarks.circle.display.vane.rotation.x < -3.14")
    page.reload(wait_until="domcontentloaded", timeout=120_000)
    wait("!!window.__game", timeout=180_000)
    assert ev(route + ".shows") == 1
    choose(page.locator("#overlay-text")) if touch else page.keyboard.press("Enter")
    wait(game + ".player.active")
    guide()
    choose(page.locator("#island-map .mh-people"))
    choose(page.locator("#island-map .mh-postcard"))
    assert postcard() == picture
    assert ev("document.querySelector('#island-map').open")
    choose(page.locator("#island-map .mh-sail"))
    wait(game + ".player.active")
    assert ev(route + ".phase==='ride'")
    if not touch:
        page.keyboard.press("b")
        wait("!" + route + ".active")
        assert not ev(game + ".player.cycling")
    assert not errors, errors
    print("The voyage, indoor ride and saved postcard passed.")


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
