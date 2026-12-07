// B7: a fresh PRD Builder opens on Set up, and starts no session until the operator is named. The desktop checks start
// with an empty data folder, so each first does what a new user does: sees the welcome, names the operator, saves, and
// lands on Sessions.
import { expect, type Page } from '@playwright/test'

export async function setUpFirst(win: Page, timeout = 15_000): Promise<void> {
  await expect(win.getByRole('heading', { name: 'Set up', level: 1 })).toBeVisible({ timeout })
  await expect(win.getByText(/^Welcome to PRD Builder\./)).toBeVisible()
  await win.getByLabel('Name', { exact: true }).fill('O. Operator')
  await win.getByRole('button', { name: 'Save and continue' }).click()
}
