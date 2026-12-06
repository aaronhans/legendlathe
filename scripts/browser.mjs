/**
 * A headless browser for checking the page. Playwright is not one of this
 * project's own packages; it is borrowed from Mapfix, in the folder beside
 * this one, unless it has been installed here.
 */
import { createRequire } from 'module';

export async function chromium() {
  try {
    return (await import('playwright')).chromium;
  } catch {
    return createRequire(new URL('../../maps/', import.meta.url))('playwright').chromium;
  }
}
