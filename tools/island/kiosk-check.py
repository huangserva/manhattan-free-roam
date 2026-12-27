"""Ride to a street portrait without moving the player by script.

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
    q.update(start="ride", news="1", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    wait = page.wait_for_function
    wait("!!window.__game", timeout=180_000)
    ev = page.evaluate
    game = "window.__game"
    news = game + ".island.news"
    people = game + ".island.locals.album"
    assert ev(news + ".available")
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

    wait(news + ".at() && /报亭|newsstand/.test(document.querySelector('.mh-street').textContent)", timeout=15_000)
    start = ev(game + ".player.pos.toArray()")
    ring()
    wait(news + ".target?.stop && " + game + ".nav.route?.legs?.length === 1")
    assert ev(game + ".player.pos.toArray()") == start
    assert ev(game + ".nav.dest.target.key") == 'murray'
    assert ev("document.querySelector('.mh-street').textContent").strip()
    guided = ev(game + ".nav.route.length")
    assert 38 < guided < 38.6
    pedal(True)
    try:
        wait(game + ".cycle.speed > 2")
        wait(news + ".target === null && " + game + ".island.locals.subject?.key === 'murray' && "
             + game + ".cycle.speed < .04", timeout=44_000)
        distance = ev(game + ".cycle.distance")
        assert abs(distance - guided) < .32
    finally:
        pedal(False)
    assert not ev(people + ".cover")
    ring()
    wait(news + ".issued", timeout=18_000)
    assert ev(people + ".cover.site.id") == "local-murray"
    read()
    assert "East 36th Street" in page.locator(".mh-news canvas").get_attribute("aria-label")
    leave()
    assert not ev(news + ".issued")
    pedal(True)
    try:
        wait(game + ".cycle.speed > 1", timeout=7_500)
    finally:
        pedal(False)
    control = page.locator("[data-code=KeyI]").first
    control.tap() if touch else page.keyboard.press("i")
    who = page.locator("#island-map[open] .mh-people")
    who.tap() if touch else who.click()
    question = page.locator("#island-map[open] .mh-question")
    question.tap() if touch else question.click()
    wait(game + ".player.active && !!" + news + ".at()")
    assert ev(people + ".taken.size") == 1
    page.reload(wait_until="domcontentloaded", timeout=120_000)
    wait("!!window.__game", timeout=180_000)
    assert ev(people + ".cover.site.id") == "local-murray"
    assert not errors, errors
    print(f"Newsstand to birthday party, {guided:.2f} m guided, stopped at {distance:.2f} m.")
    print("Newspaper opened once, map revisited, photo restored on reload.")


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
