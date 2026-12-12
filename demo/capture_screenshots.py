from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / "screenshots"
BASE_URL = "http://127.0.0.1:3000"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


def settle(page):
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(250)


with sync_playwright() as playwright:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    browser = playwright.chromium.launch(executable_path=CHROME, headless=True)
    context = browser.new_context(
        viewport={"width": 1440, "height": 1000},
        device_scale_factor=1,
        reduced_motion="reduce",
    )
    page = context.new_page()
    page.goto(BASE_URL)
    settle(page)

    page.evaluate("window.scrollTo(0, 0)")
    page.screenshot(path=OUTPUT / "home.png")

    page.locator("#destination").select_option("moon")
    page.locator("#passengers").select_option("1")
    page.get_by_role("button", name="Найти рейсы").click()
    page.locator("#results-section").scroll_into_view_if_needed()
    page.screenshot(path=OUTPUT / "search-results.png")

    page.locator("#destination").select_option("mars")
    page.locator("#passengers").select_option("2")
    page.get_by_role("button", name="Найти рейсы").click()
    flight = page.locator(".flight-card")
    flight.get_by_role("radio", name="Бизнес").check()
    flight.get_by_role("button", name="Выбрать билет").click()
    page.get_by_role("button", name="Место 1A").click()
    page.get_by_role("button", name="Место 1B").click()
    page.get_by_label("Космическое меню").check()
    page.locator("#booking-modal").screenshot(path=OUTPUT / "booking.png")

    page.get_by_role("button", name="Подтвердить бронирование").click()
    page.locator("#my-tickets-section").scroll_into_view_if_needed()
    page.screenshot(path=OUTPUT / "my-tickets.png")

    page.locator("#destination").select_option("titan")
    page.locator("#passengers").select_option("3")
    page.get_by_role("button", name="Найти рейсы").click()
    page.locator("#results-section").scroll_into_view_if_needed()
    page.screenshot(path=OUTPUT / "no-results.png")

    mobile = browser.new_context(
        viewport={"width": 375, "height": 812},
        device_scale_factor=1,
        reduced_motion="reduce",
    )
    mobile_page = mobile.new_page()
    mobile_page.goto(BASE_URL)
    settle(mobile_page)
    mobile_page.evaluate("window.scrollTo(0, 0)")
    mobile_page.screenshot(path=OUTPUT / "mobile.png")

    mobile.close()
    context.close()
    browser.close()
