// Runs against a fresh demo database. Do not aim this at an existing workspace.
import { chromium, expect } from '@playwright/test'
import { app, owner } from '../server/app'
import { temporary } from './database'
import { seed } from './seed'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const database = await temporary()
const { db } = database
await seed(db, await owner(db, 'demo@example.test', 'codesquare-demo'))
const server = app(db, true).listen(0, '127.0.0.1')
await once(server, 'listening')
const addr = server.address()
assert.ok(addr && typeof addr !== 'string')
const url = 'http://127.0.0.1:' + addr.port
const record = process.env.VIDEO_DIR
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: process.env.CHROMIUM_PATH ? ['--disable-gpu', '--no-zygote', '--disable-webgl'] : [],
})
const page = await browser.newPage({
  viewport: { width: 1440, height: 960 },
  timezoneId: 'Asia/Kolkata',
  recordVideo: record ? { dir: record, size: { width: 1440, height: 960 } } : undefined,
})
page.setDefaultTimeout(22000)
const errors: string[] = []
page.on('pageerror', (e) => errors.push(e.message))
const wait = async (ms = 1300) => page.waitForTimeout(record ? ms : 80)
const button = (name: string) => page.getByRole('button', { name, exact: true }).first()
const fill = (name: string, text: string) => page.getByLabel(name).first().fill(text)
async function shot(name: string, fullPage = false) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.waitForTimeout(260)
  if (process.env.SCREENSHOTS)
    await page.screenshot({ path: 'docs/screenshots/' + name + '.png', fullPage })
  console.log('Verified', name)
}
try {
  await page.goto(url + '/login')
  await button('Enter demo workspace').waitFor()
  await shot('login')
  await wait(1400)
  await button('Enter demo workspace').click()
  await page.getByRole('heading', { name: 'Assignments', exact: true }).waitFor()
  await page.locator('.card').first().waitFor()
  await page.mouse.move(0, 0)
  await shot('assignments')
  await button('Use dark mode').click()
  await page.reload()
  await page.locator('.card').first().waitFor()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await shot('dark')
  await button('List view').click()
  await page.locator('.grid.aslist').waitFor()
  await button('Grid view').click()
  await button('Use light mode').click()
  await wait(2200)
  await page.getByRole('link', { name: 'New assignment' }).click()
  await fill('Assignment title', 'Software Developer Intern')
  const next = new Date(Date.now() + 2 * 86400000)
  await page.getByLabel('Deadline').fill(next.toISOString().slice(0, 10) + 'T10:24')
  await wait()
  await button('Continue').click()
  await button('Quick preset').click()
  await page.getByLabel('Show Project title').check()
  await page.getByLabel('Show Live site').check()
  await page.getByLabel('Show Additional documents').check()
  await shot('builder', true)
  await wait(1600)
  await button('Continue').click()
  await button('Single score').click()
  await wait()
  await button('Preview').click()
  await wait()
  await button('Publish link').click()
  const link = await page.locator('dialog input').inputValue()
  await wait()
  assert.ok(link.startsWith(url + '/a/'))
  await expect(page.locator('dialog')).toContainText('only on this computer')
  await shot('share')
  await page.goto(link)
  await fill('Full name', 'Asha Rao')
  await fill('Project title', 'Orbit')
  await fill('Email address', 'asha@example.test')
  await button('Use sample repository').click()
  await button('Check repository').click()
  await page.getByText('Sample ·').waitFor()
  await button('Add document').click()
  await fill('Document title', 'Architecture notes')
  await page.getByLabel('Document type').selectOption('link')
  await fill('Document URL', 'https://example.org/architecture')
  await page.evaluate(
    () => document.activeElement instanceof HTMLElement && document.activeElement.blur(),
  )
  await shot('candidate', true)
  await wait(2000)
  await button('Submit project').click()
  const edit = await page.getByLabel('Private edit link').inputValue()
  const sid = new URL(edit).pathname.split('/').pop()!
  await wait(1600)
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('receipt', true)
  await button('Edit submission').click()
  await page.getByRole('heading', { name: 'Edit submission' }).waitFor()
  await shot('mobile-edit', true)
  await page.setViewportSize({ width: 1440, height: 960 })
  await fill('Live site', 'https://example.org/orbit')
  await wait()
  await button('Save changes').click()
  await page.getByText('Changes saved').waitFor()
  await expect(page.getByText(/Software Developer Intern · Revision 2/)).toBeVisible()
  await wait()
  await page.goto(url + '/assignments')
  await page.getByText('Software Developer Intern').first().click()
  await page.getByText('Asha Rao').first().click()
  await page.getByText('Revision 2 · Current').first().waitFor({ state: 'attached' })
  await page.getByRole('heading', { name: 'Orbit', exact: true }).first().waitFor()
  await wait(1600)
  await button('Evidence').click()
  await page.getByText(/express, mongodb declared/).waitFor()
  await wait(1700)
  await page.getByText('server', { exact: true }).first().click()
  await page.getByText('routes', { exact: true }).first().click()
  await page.getByText('tasks.ts', { exact: true }).first().click()
  await button('6').click()
  await button('10').click({ modifiers: ['Shift'] })
  await button('Note · 6–10').click()
  await page.getByLabel('Note type').selectOption('Concern')
  await fill(
    'Review note',
    'The endpoint caps results at 25 tasks. Add a cursor so the next page can be retrieved.',
  )
  await wait(1300)
  await button('Add note to draft').click()
  await button('Save draft').click()
  await page.getByText('Draft saved').waitFor()
  await page.getByText('server/routes/tasks.ts · 6–10').click()
  await button('Use dark mode').click()
  await shot('note')
  await wait(2000)
  await button('Score').click()
  await page.locator('input[type=number]').fill('86')
  await fill('Feedback', 'Clear separation of services and routes. Add a pagination test.')
  await wait()
  page.once('dialog', async (d) => {
    await d.accept()
  })
  await shot('score')
  await button('Mark reviewed').click()
  await page.getByText('Review completed').waitFor()
  await wait()
  await page.getByRole('link', { name: 'Back to submissions' }).click()
  await page.getByText('Reviewed', { exact: true }).first().waitFor({ state: 'attached' })
  await expect(page.locator('.tablerow .tag')).toHaveText('Reviewed')
  await wait(1800)
  await page.goto(url + '/assignments')
  await page.getByText('Full-stack engineering').first().click()
  await page.getByText('Asha Rao').first().waitFor()
  await button('Use light mode').click()
  await page.mouse.move(0, 0)
  await shot('queue')
  await button('Next page').click()
  await page.getByText('Showing 7–12 of 12').waitFor()
  await button('Previous page').click()
  await page.getByText('Showing 1–6 of 12').waitFor()
  await wait()
  await page.getByText('Asha Rao').first().click()
  await page.getByRole('heading', { name: 'Getting started' }).waitFor()
  await shot('review')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('mobile-reader')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1440, height: 960 })
  await wait(1500)
  assert.equal((await db.entries.findOne({ _id: sid }))?.reviewState, 'Reviewed')
  if (!record) {
    await page.goto(edit)
    await fill('Live site', 'https://example.org/updated')
    await button('Save changes').click()
    await page.getByText('Changes saved').waitFor()
    assert.equal((await db.entries.findOne({ _id: sid }))?.reviewState, 'Unreviewed')
    await page.goto(url + '/review/' + sid + '/r/2')
    await page.getByText('Historical submission · Read only').waitFor()
    await button('Score').click()
    await page.getByText('86 / 100 assessed').waitFor()
    await page.setViewportSize({ width: 390, height: 844 })
    await button('Files').click()
    await page.getByText('README.md', { exact: true }).first().waitFor()
    await button('Code').click()
    await page.getByRole('heading', { name: 'Getting started' }).waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.goto(url + '/assignments')
    await page.getByRole('heading', { name: 'Assignments', exact: true }).waitFor()
    await page.locator('.card').first().waitFor()
    await shot('mobile')
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  if (!record) await verifyPublicLink()
  assert.deepEqual(errors, [])
  console.log('Browser scenario passed.')
} finally {
  await page.close()
  await browser.close()
  server.close()
  await database.close()
}

// Simulate a TLS-terminating host. Requests stay on the loopback interface.
// Use the real production handlers, with a signed-out context for the recipient.
async function verifyPublicLink() {
  const publicOrigin = 'https://codesquare.example'
  const previous = process.env.APP_ORIGIN
  process.env.APP_ORIGIN = publicOrigin
  const production = app(db).listen(0, '127.0.0.1')
  await once(production, 'listening')
  const address = production.address()
  assert.ok(address && typeof address !== 'string')
  const target = 'http://127.0.0.1:' + address.port
  const recruiter = await browser.newPage()
  const guest = await browser.newPage({ viewport: { width: 390, height: 844 } })
  try {
    for (const tab of [recruiter, guest]) {
      tab.on('pageerror', (e) => errors.push(e.message))
      await tab.route(publicOrigin + '/**', async (route) => {
        const request = route.request()
        const headers = await request.allHeaders()
        const response = await route.fetch({
          url: target + request.url().slice(publicOrigin.length),
          headers,
        })
        await route.fulfill({ response })
      })
    }
    await recruiter.goto(publicOrigin + '/login')
    await recruiter.locator('input[name=email]').fill('demo@example.test')
    await recruiter.locator('#password').fill('codesquare-demo')
    await recruiter.getByRole('button', { name: 'Sign in' }).click()
    await recruiter.getByRole('button', { name: 'Share Full-stack engineering' }).click()
    const link = await recruiter.getByLabel('Assignment link').inputValue()
    const active = await db.tasks.findOne({ title: 'Full-stack engineering' })
    assert.equal(link, publicOrigin + '/a/' + active?.slug)
    await recruiter.getByRole('button', { name: 'Copy public link' }).waitFor()
    await guest.goto(link)
    await guest.getByRole('heading', { name: 'Submit your project' }).waitFor()
    assert.equal(await guest.getByText('Use sample repository').count(), 0)
    assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    console.log(
      'Verified production share URL and signed-out public form on a simulated HTTPS domain.',
    )
  } finally {
    await Promise.all([recruiter.close(), guest.close()])
    production.close()
    if (previous === undefined) delete process.env.APP_ORIGIN
    else process.env.APP_ORIGIN = previous
  }
}
