"""Exercise the real island map, bell and local album in an isolated browser.

This checks every destination independently via 'Ride there'. It does not
claim to have cycled the streets between all destinations. No photo is sent
to a server or left on the machine. Use with Python 3.10+, Playwright and
a WebGL 2 capable browser. Point --url at the built game's ride entry.
"""
import argparse

from playwright.sync_api import sync_playwright


def begin(page, url):
    page.goto(url, wait_until="domcontentloaded", timeout=120_000)
    page.wait_for_function("!!window.__game?.island?.locals", timeout=180_000)
    ride = page.locator("#ride-now")
    if ride.is_visible():
        ride.click()
    else:
        page.keyboard.press("Enter")
    page.wait_for_function("window.__game.player.cycling && window.__game.player.active")


def album(page):
    page.keyboard.press("i")
    page.locator("#island-map[open] .mh-people").click()
    rows = page.locator(".mh-place")
    assert rows.count() == 40, rows.count()
    return rows


def run(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(20_000)
    begin(page, url)
    visited = set()
    for index in range(40):
        rows = album(page)
        assert page.locator(".mh-place .mh-thumb").count() == index
        # The map sorts by distance on each open. Don't depend on list order.
        row = rows.filter(has_not=page.locator("img")).first
        site = row.evaluate("b => b.site.key")
        assert site not in visited, site
        row.click()
        page.locator(".mh-quick .mh-primary").click()
        page.wait_for_function("""key => {
          const {island, player, cycle} = window.__game;
          const {x, z} = player.pos;
          return player.active && player.cycling && island.locals.subject?.key === key
            && !cycle.obstacle(x, z, 0, player.yaw);
        }""", arg=site)
        page.keyboard.press("l")
        page.wait_for_function("""key => {
          const {album} = window.__game.island.locals;
          return !album.active && album.taken.has('local-' + key);
        }""", arg=site)
        visited.add(site)
        print(f"{len(visited):02d}/40 {site}", flush=True)

    # A real reload tests persistence and the alternative primary button
    # for somebody who already has a photograph.
    begin(page, url)
    rows = album(page)
    assert page.locator(".mh-place .mh-thumb").count() == len(visited)
    page.locator(".mh-format:visible").select_option("portraits")
    assert rows.count() == len(visited)
    assert set(rows.evaluate_all("rows => rows.map(b => b.site.key)")) == visited
    page.locator(".mh-thumb").evaluate_all("""async thumbs => {
      await Promise.all(thumbs.map(t => t.decode()));
      if (thumbs.some(t => t.naturalWidth !== 768 || t.naturalHeight !== 528))
        throw Error("Unexpected portrait dimensions");
    }""")
    editions = set()
    for index in range(rows.count()):
        rows.nth(index).click()
        page.locator(".mh-quick .mh-primary").click()
        lightbox = page.locator("dialog.mh-lightbox[open]")
        lightbox.wait_for()
        volume = lightbox.locator(".mh-volume")
        assert volume.is_enabled()
        title = volume.get_attribute("title")
        assert title
        if title not in editions:
            volume.click()
            page.wait_for_function("""() => {
              const photo = document.querySelector('.mh-lightbox[open] img');
              return photo?.naturalWidth === 1728 && photo.naturalHeight === 1152;
            }""")
            editions.add(title)
        page.keyboard.press("Escape")
        lightbox.wait_for(state="detached")
    assert len(editions) == 8, editions
    assert not errors, errors
    print("40 bell interactions, 40 photos after reload, 8 complete prints")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://localhost:4173/?start=ride")
    parser.add_argument("--channel", default="chrome", help="Use chromium for Playwright Chromium")
    options = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=options.channel, headless=True)
        try:
            run(browser.new_page(viewport={"width": 1340, "height": 790}), options.url)
        finally:
            browser.close()
