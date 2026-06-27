import { mkdir } from "node:fs/promises"
import { expect, test } from "@playwright/test"

const visualDir = ".omo/evidence/visual"

test.beforeAll(async () => {
  await mkdir(visualDir, { recursive: true })
})

for (const viewport of [
  { name: "mobile", width: 375, height: 812 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 900 },
]) {
  test(`home screen is stable at ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height })
    await page.goto("/")
    await expect(page.getByRole("heading", { name: /역할을 선택/ })).toBeVisible()
    await expect(page.getByRole("link", { name: /발표자/ })).toBeVisible()
    await expect(page.getByRole("link", { name: /청중/ })).toBeVisible()
    await page.screenshot({
      path: `${visualDir}/${viewport.name}-home.png`,
      fullPage: true,
    })
  })
}
