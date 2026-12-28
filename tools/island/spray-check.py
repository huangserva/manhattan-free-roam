"""Ride under the volunteer's spray, keep a real picture, visit a second
street and reopen the saved pass. Actions use only keyboard or touch controls.
Traffic and walkers are live. Run in a clean Playwright context with WebGL 2.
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
    q.update(start="ride", show="spray", touch=str(int(touch)), district="east" if touch else "village")
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    ev = page.evaluate
    key = page.keyboard
    root = "window.__game"
    spray = root + ".island.spray"
    page.set_default_timeout(30_000)
    cdp = page.context.new_cdp_session(page) if touch else None

    def choose(locator):
        locator.tap() if touch else locator.click()

    def command(code):
        if touch:
            choose(page.locator("[data-code=Key" + code.upper() + "]:visible").first)
        else:
            key.press(code)

    def enter():
        wait("!!window.__game", timeout=180_000)
        choose(page.locator("#overlay-text")) if touch else key.press("Enter")
        wait(root + ".player.active && " + root + ".player.cycling")

    def pedal(held):
        if not touch:
            (key.down if held else key.up)("w")
            return
        box = page.locator("#pad-stick").bounding_box()
        centre = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] * .12}
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if held else "touchEnd",
            "touchPoints": [centre] if held else [],
        })

    def pass_card():
        box = page.locator(".mh-boxoffice[open]")
        action = box.locator(".mh-stubs")
        link = action.get_attribute("href")
        assert link.startswith("data:image/png;base64,") and len(link) > 90_000
        assert box.evaluate("""e=>{
          const c=e.querySelector('canvas'),size=e.getBoundingClientRect();
          return c.width===1280&&c.height===984&&size.width<=innerWidth+1&&
            size.height<=innerHeight+1&&e.scrollWidth<=e.clientWidth+2;
        }""")
        return action.get_attribute("download")

    def ride(number):
        wait(spray + ".asking")
        assert ev(root + ".traffic.cars.length && " + root + ".peds.people.length")
        assert ev(spray + ".cast.solids.length===2")
        start = ev(spray + ".current.id")
        command("l")
        wait(spray + ".age >= .68")
        assert ev(spray + ".cast.palm.distanceTo(" + spray + ".cast.anchor)") < .004
        pedal(True)
        try:
            wait(spray + ".fresh", timeout=35_000)
        finally:
            pedal(False)
        command("i")
        assert pass_card() == f"Manhattan-Spray-{start}-{number}.png"
        assert ev(spray + ".image.width===768 && " + spray + ".image.height===528")
        print("Photo", start, ev(spray + ".shows"), "stamps, traffic time", ev("12-" + spray + ".grace"))

    enter()
    assert ev(spray + ".sites.length===36 && " + spray + ".shows===0")
    ride(1)
    choose(page.locator(".mh-boxoffice[open] .mh-dock"))
    wait(root + ".player.active")
    ride(2)
    saved = pass_card()
    wait("localStorage.getItem('manhattan/splash/1/photo')?.startsWith('data:image/jpeg;base64,')")
    choose(page.locator(".mh-boxoffice[open] .mh-news-back"))
    wait(root + ".player.active")
    page.reload(wait_until="domcontentloaded", timeout=120_000)
    enter()
    wait(spray + ".shows===2 && " + spray + ".image?.complete")
    command("i")
    assert page.locator(".mh-quick button").filter(has_text="✓").count() >= 1
    choose(page.locator(".mh-people"))
    choose(page.locator(".mh-season"))
    assert pass_card() == saved
    if touch:
        choose(page.locator(".mh-boxoffice[open] .mh-news-back"))
    else:
        key.press("Escape")
    assert page.locator("#island-map[open]").is_visible()
    choose(page.locator(".mh-spray"))
    wait(root + ".player.active && " + spray + ".current?.id==='village'")
    assert ev(spray + ".shows===2")
    assert not errors, errors
    print("Two actual crossings, the next corner, entry from the map and reload passed.")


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
