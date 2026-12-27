"""Raise both celestial discs at the Flatiron, save the paper and meet
a neighbour. Use a fresh Chrome profile, default traffic and normal inputs.
"""
import argparse
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import sync_playwright


def check(page, base, touch):
    parts = urlsplit(base)
    q = dict(parse_qsl(parts.query))
    q.update(start="ride", show="hour", touch=str(int(touch)))
    q.setdefault("lang", "zh" if touch else "en")
    url = urlunsplit(parts._replace(query=urlencode(q)))
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    game = "window.__game"
    album = game + ".island.locals.album"
    clock = game + ".island.clock"
    check = page.evaluate
    wait = page.wait_for_function

    def tap(css):
        node = page.locator(css).first
        node.tap() if touch else node.click()

    def key(letter):
        if touch:
            if letter == "T":
                tap("[data-code=menu]")
            tap("[data-code=Key" + letter + "]")
        else:
            page.keyboard.press(letter.lower())

    def play():
        wait("!!" + game, timeout=180_000)
        tap("#overlay-text") if touch else page.keyboard.press("Enter")
        wait(game + ".player.active && " + game + ".player.cycling")

    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    play()
    wait(clock + ".hud()")
    start = check(game + ".player.pos.toArray()")
    key("L")
    wait(album + ".hours[1] && !" + album + ".active", timeout=16_000)
    night = check(album + ".hours[1].data")
    assert night.startswith("data:image/") and len(night) > 6000
    assert check(album + ".taken.size===0")
    print("Moon at", start, "bytes in storage", len(night))

    # Ring immediately after changing the time, while the first
    # escapement can still be returning. No third press needed.
    key("T")
    key("L")
    wait(album + ".hours[0] && !" + album + ".active", timeout=23_000)
    day = check(album + ".hours[0].data")
    assert day != night and len(day) > 6000
    assert check(game + ".player.pos.toArray()") == start
    key("I")
    save = ".mh-news-save"
    page.wait_for_selector(save + "[download$='flatiron-duet.jpg']")
    with page.expect_download() as result:
        tap(save)
    image = result.value
    assert image.path().stat().st_size > 36_000
    print(image.suggested_filename, image.path().stat().st_size)
    tap(".mh-news-switch")
    assert "noon" in page.locator(save).get_attribute("download")
    tap(".mh-news-switch")
    tap(".mh-news-visit")
    wait(game + ".island.locals.subject?.key==='flatiron'")
    wait(game + ".blocks.stats.remaining===0", timeout=56_000)
    key("L")
    wait(album + ".cover.site.key==='flatiron' && !" + album + ".active")
    assert check(album + ".taken.size===1")
    print("The Broadway glider is a street portrait, the two clock prints are not.")

    page.reload(wait_until="domcontentloaded", timeout=120_000)
    play()
    assert check(album + ".cover.site.key") == "flatiron"
    assert check(album + ".hours.map(s=>s.data)") == [day, night]
    key("I")
    tap("#island-map[open] .mh-people")
    tap("#island-map[open] .mh-hour")
    wait(game + ".player.active && !!" + clock + ".hud()")
    assert not errors, errors
    print("Both photographs survived a reload and the guide returned to the clock.")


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
