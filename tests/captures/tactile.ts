import type { Page } from "@playwright/test";

/**
 * Gestes tactiles simulés avec le protocole de Chrome (CDP) : de vrais événements
 * « touch » (et donc des pointerType = "touch"), comme sur un téléphone.
 */
export async function balayer(page: Page, de: { x: number; y: number }, a: { x: number; y: number }, duree = 220, etapes = 12) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: de.x, y: de.y }] });
  for (let i = 1; i <= etapes; i++) {
    const x = de.x + ((a.x - de.x) * i) / etapes;
    const y = de.y + ((a.y - de.y) * i) / etapes;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
    await page.waitForTimeout(duree / etapes);
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}

/** Double toucher rapide au même endroit. */
export async function doubleToucher(page: Page, x: number, y: number) {
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(90);
  await page.touchscreen.tap(x, y);
}
