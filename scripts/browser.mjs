/**
 * A headless browser for checking the page. Playwright is this project's one
 * package, and only the browser tests and `make-art.mjs` need it: the page and
 * the fast tests run without it.
 */
export async function chromium() {
  try {
    return (await import('playwright')).chromium;
  } catch (cause) {
    throw new Error('Playwright is not installed here. Run `npm install`, then `npx playwright install chromium`.', { cause });
  }
}
