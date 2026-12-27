"""Drive all eight guided tours with the browser game's static collisions.

Run against a built preview server. This is not a frame-rate benchmark.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright


def run(url, channel):
    errors = []
    results = []
    script = Path(__file__).with_name('routes-check.js').read_text(encoding='utf-8')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=channel, headless=True, args=['--mute-audio'])
        try:
            page = browser.new_page(viewport={'width': 1280, 'height': 720})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.goto(url, wait_until='domcontentloaded', timeout=120000)
            page.wait_for_function('!!window.__game', timeout=180000)
            page.locator('#overlay-text').click()
            page.wait_for_function('__game.player.active')
            ids = page.evaluate('__game.island.courses.map(c => c.id)')
            for course in ids:
                result = page.evaluate(script, course)
                print(json.dumps(result, ensure_ascii=False), flush=True)
                results.append(result)
        finally:
            browser.close()
    if errors:
        raise RuntimeError(errors)
    if len(results) != 8 or not all(r.get('status') == 'done' for r in results):
        raise SystemExit('One or more routes failed')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--url', required=True, help='Full URL of the island preview')
    cli.add_argument('--channel', default='chrome', choices=['chrome', 'chromium'])
    args = cli.parse_args()
    run(args.url, args.channel)
