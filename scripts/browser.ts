// Runs against a fresh demo database. Do not aim this at an existing workspace.
import { chromium, expect } from '@playwright/test'
import { app, owner } from '../server/app'
import { temporary } from './database'
import { fixtureUrl } from '../server/github'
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
  await page.waitForTimeout(process.env.SCREENSHOTS ? 950 : 250)
  if (process.env.SCREENSHOTS)
    await page.screenshot({ path: 'docs/screenshots/' + name + '.png', fullPage })
  console.log('Verified', name)
}
try {
  // Exercise the opt-in UI with a local fixture. No demo content goes to an AI provider.
  await page.route('**/api/v1/info', async (route) => {
    const res = await route.fetch()
    await route.fulfill({ response: res, json: { ...(await res.json()), groq: true } })
  })
  let assistantRequests = 0
  await page.route('**/assistant', (route) => {
    const body = route.request().postDataJSON()
    assert.equal(body.consent, true)
    assistantRequests++
    return route.fulfill({
      json: {
        answer:
          'The route limits results to 25 tasks per request. The query also filters by workspace. The submitted tests do not establish pagination coverage.',
        sources: ['server/routes/tasks.ts'],
        partial: false,
      },
    })
  })
  await page.route('**/api/v1/webpage', (route) =>
    route.fulfill({ json: { html: '<h2>Project deliverables</h2><ul><li>Repository</li></ul>' } }),
  )
  await page.goto(url + '/login')
  await button('Sign in').waitFor()
  await shot('login')
  await wait(1400)
  await button('Sign in').click()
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
  await expect(page.locator('.steps button').nth(1)).toBeDisabled()
  await expect(page.locator('.steps button').nth(3)).toBeDisabled()
  await fill('Assignment title', 'Software Developer Intern · Autumn')
  let receivedWarning = ''
  page.once('dialog', async (dialog) => {
    receivedWarning = dialog.message()
    await dialog.dismiss()
  })
  await page.locator('header nav a[href="/review-queue"]').click()
  assert.match(receivedWarning, /without saving/)
  await expect(page.getByLabel('Assignment title')).toHaveValue(
    'Software Developer Intern · Autumn',
  )
  page.once('dialog', (d) => d.accept())
  await button('Convert to HTML with Groq').click()
  await button('Use this web page').click()
  await expect(page.getByLabel('Web page HTML')).toHaveValue(/Project deliverables/)
  await button('Web page').click()
  await fill(
    'Web page HTML',
    '<style>h2{color: red}</style><h2>Build a project</h2><script>top.location="/unwanted"</script>',
  )
  const frame = page.frameLocator('iframe').first()
  await expect(frame.locator('h2')).toHaveCSS('color', 'rgb(255, 0, 0)')
  await expect(frame.locator('script')).toHaveCount(0)
  await fill(
    'Web page HTML',
    '<style>body{font:15px system-ui;background:#fbfaf6} h2{color:#c14318}li{margin:8px 0}</style><h2>Build a task board</h2><p>Create a shared board for small engineering teams.</p><h3>Deliverables</h3><ul><li>Public GitHub repository</li><li>Working deployment</li><li>Setup and test instructions</li></ul>',
  )
  await shot('html', true)
  await button('Document').click()
  await expect(page.locator('.step-buttons .primary')).toBeDisabled()
  await page.getByLabel('Assignment PDF').setInputFiles({
    name: 'Developer challenge.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\n% Assignment\n%%EOF'),
  })
  const next = new Date(Date.now() + 2 * 86400000)
  await page.getByLabel('Deadline').fill(next.toISOString().slice(0, 10))
  await page.getByLabel('Time', { exact: true }).fill('10:24')
  await page.getByLabel('Time', { exact: true }).blur()
  await shot('brief')
  await wait()
  await button('Submission form').click()
  await button('Quick preset').click()
  await page.getByLabel('Show Project title').check()
  await page.getByLabel('Show Live site').check()
  await page.getByLabel('Show Additional documents').check()
  await page.getByLabel('Require Project title').check()
  await page.getByLabel('Require Public GitHub repository').uncheck()
  await expect(page.locator('.steps button').nth(2)).toBeDisabled()
  await button('Developer preset').click()
  await shot('builder', true)
  await wait(1600)
  await button('Review settings').click()
  await shot('rubric')
  await fill('Maximum 1', '24')
  await expect(page.locator('.steps button').nth(3)).toBeDisabled()
  await fill('Maximum 1', '25')
  await button('Single score').click()
  await expect(page.getByLabel('Maximum 1')).toHaveValue('100')
  await button('Rubric').click()
  await wait()
  await button('Preview').click()
  await page.getByRole('heading', { name: 'Submit your project' }).waitFor()
  await button('Close').click()
  await button('Preview & publish').click()
  await shot('publish')
  await wait()
  await button('Publish assignment').click()
  const link = await page.locator('dialog input').inputValue()
  await wait()
  assert.ok(link.startsWith(url + '/a/'))
  await expect(page.locator('dialog')).toContainText('Candidate link')
  await expect(page.locator('dialog')).not.toContainText('Local preview')
  await page.goto(link)
  await fill('Full name', 'Asha Rao')
  await fill('Project title', 'Orbit')
  await fill('Email address', 'asha@example.test')
  await fill('Public GitHub repository', 'https://invalid.example/repo')
  await button('Check repository').click()
  await button('Retry').waitFor()
  await shot('retry')
  await fill('Public GitHub repository', fixtureUrl)
  await page.getByText('Verified', { exact: true }).waitFor()
  await fill('Live site', 'https://orbit.example')
  await button('Add PDF or link').click()
  await fill('Document title', 'Architecture notes')
  await page.getByLabel('Document type').selectOption('link')
  await fill('Document URL', 'https://example.org/architecture')
  await button('Done').click()
  await page.evaluate(
    () => document.activeElement instanceof HTMLElement && document.activeElement.blur(),
  )
  await shot('candidate', true)
  await wait(2000)
  await button('Submit project').click()
  const edit = await page.getByLabel('Private edit link').inputValue()
  const sid = new URL(edit).pathname.split('/').pop()!
  await wait(1600)
  await shot('desktop-receipt')
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('receipt', true)
  await button('Edit submission').click()
  await page.getByRole('heading', { name: 'Edit submission' }).waitFor()
  await shot('mobile-edit', true)
  await expect(page.getByLabel('Live site').first()).toHaveValue('https://orbit.example')
  await page.setViewportSize({ width: 1440, height: 960 })
  await fill('Live site', 'https://orbit.example/app')
  await shot('edit')
  await wait()
  await button('Save changes').click()
  await page.getByText('Changes saved').waitFor()
  await expect(page.locator('.recdata strong').nth(1)).toHaveText('2')
  await wait()
  await page.goto(url + '/assignments')
  await page.getByText('Software Developer Intern · Autumn').first().click()
  const sourceRequests: string[] = []
  page.on('request', (request) => {
    if (/\/revisions\/[^/]+\/(tree|commits|evidence|file|branches)/.test(request.url()))
      sourceRequests.push(request.url())
  })
  await page.getByText('Asha Rao').first().click()
  await page.getByRole('link', { name: 'Review code' }).waitFor()
  await expect(page.getByRole('dialog')).toContainText('orbit.example/app')
  assert.equal(sourceRequests.length, 0)
  await page.getByRole('link', { name: 'Review code' }).click()
  await page.getByText('Revision 2 · Current').first().waitFor({ state: 'attached' })
  await page.getByRole('heading', { name: 'Orbit', exact: true }).first().waitFor()
  await wait(1600)
  await button('Compare revisions').click()
  await expect(page.locator('.diff.new')).toContainText('https://orbit.example/app')
  await shot('compare')
  await button('Close').click()
  await button('Evidence').click()
  await page.getByText(/express, mongodb declared/).waitFor()
  await wait(1700)
  await page.getByText('server', { exact: true }).first().click()
  await page.getByText('routes', { exact: true }).first().click()
  await page.getByText('tasks.ts', { exact: true }).first().click()
  await button('9').click()
  await button('13').click({ modifiers: ['Shift'] })
  await button('Note · 9–13').click()
  await page.getByLabel('Note type').selectOption('Concern')
  await fill(
    'Review note',
    'The endpoint caps results at 25 tasks. Add a cursor so the next page can be retrieved.',
  )
  await wait(1300)
  await shot('composer')
  await button('Comment').click()
  await page.getByText('Draft saved').waitFor()
  await button('Open comment 1').waitFor()
  await page.getByText('server/routes/tasks.ts · 9–13').click()
  const line = page.locator('[data-code-line="12"]')
  await line.evaluate((el) => {
    const selection = window.getSelection()!
    const r = document.createRange()
    r.selectNodeContents(el)
    selection.removeAllRanges()
    selection.addRange(r)
    el.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }))
  })
  await expect(page.locator('dialog blockquote')).toContainText('limit')
  await fill('Review note', 'Consider an explicit page size.')
  await button('Comment').click()
  await button('Open comment 2').waitFor()
  await page.getByRole('button', { name: 'README.md', exact: true }).last().click()
  await page.getByText('server/routes/tasks.ts · 12–12').click()
  await expect(page.locator('#L12')).toHaveClass('marked')
  await button('Open comment 1').click()
  await button('Use dark mode').click()
  await page.getByText('Draft saved').waitFor({ state: 'hidden' })
  await shot('note')
  await wait(2000)
  await button('Score').click()
  const gradeInputs = page.locator('.score input[type=number]')
  for (const [index, score] of [22, 17, 13, 12, 9, 9, 4].entries())
    await gradeInputs.nth(index).fill(String(score))
  await expect(page.locator('.score-summary')).toContainText('86')
  await fill('Feedback', 'Clear separation of services and routes. Add a pagination test.')
  await wait()
  page.once('dialog', async (d) => {
    await d.accept()
  })
  await page.getByLabel('Reviewer feedback').blur()
  await shot('score')
  await button('Mark reviewed').click()
  await page.getByText('Review completed').waitFor()
  await wait()
  await page.getByRole('link', { name: 'Back to submissions' }).click()
  await page.getByText('Reviewed', { exact: true }).first().waitFor({ state: 'attached' })
  await expect(page.locator('.tablerow .tag')).toHaveText('Reviewed')
  await wait(1800)
  await page.goto(url + '/assignments')
  await page.getByRole('link', { name: 'Software Developer Intern', exact: true }).click()
  await page.getByText('Asha Rao').first().waitFor()
  await button('Use light mode').click()
  await page.mouse.move(0, 0)
  await shot('queue')
  const save = page.waitForEvent('download')
  await button('Export XLSX').click()
  assert.match((await save).suggestedFilename(), /xlsx$/)
  await button('Edit deadline').click()
  await page
    .getByLabel('Deadline', { exact: true })
    .fill(new Date(Date.now() + 6 * 86400000).toISOString().slice(0, 10))
  await shot('deadline')
  await button('Update deadline').click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await button('Next page').click()
  await page.getByText('Showing 7–12 of 12').waitFor()
  await button('Previous page').click()
  await page.getByText('Showing 1–6 of 12').waitFor()
  await wait()
  await page.getByText('Asha Rao').first().click()
  await shot('profile')
  await page.getByRole('link', { name: 'Review code' }).click()
  await page.getByRole('heading', { name: 'Getting started' }).waitFor()
  await shot('review')
  const orb = button('Open review assistant')
  const original = (await orb.boundingBox())!
  await page.mouse.move(original.x + 10, original.y + 10)
  await page.mouse.down()
  await page.mouse.move(original.x - 50, original.y - 20, { steps: 4 })
  await page.mouse.up()
  await expect(page.locator('.agent-box')).toHaveCount(0)
  assert.ok((await orb.boundingBox())!.x < original.x)
  await button('Open review assistant').click()
  await button('Allow for this submission').waitFor()
  assert.equal(assistantRequests, 0)
  await shot('consent')
  await button('Allow for this submission').click()
  await fill('Project question', 'How does the task list limit results?')
  await button('Send question').click()
  await page.getByText(/The route limits results/).waitFor()
  await shot('assistant')
  assert.equal(assistantRequests, 1)
  await button('Close assistant').click()
  await button('Commits').click()
  await button('Expand graph').click()
  await page.getByText('Merge board and API changes').last().waitFor()
  await shot('graph')
  await button('Close').click()
  await button('Switch branch').click()
  await shot('branches')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /feature\/board/ })
    .click()
  await page.getByText('Exploring feature/board', { exact: false }).waitFor()
  await page.getByRole('heading', { name: 'Getting started' }).waitFor()
  await page.getByPlaceholder('Find a file').fill('layout.css')
  await page.getByText('layout.css').first().click()
  await page.locator('.code').waitFor()
  await button('1').click()
  await expect(page.getByRole('button', { name: /Note ·/ })).toHaveCount(0)
  await button('Notes').click()
  await button('New note').click()
  await fill('Review note', 'Consider a mobile layout in this branch.')
  await button('Comment').click()
  await page.getByText('About feature/board').waitFor()
  await page.getByText('Draft saved').waitFor()
  await shot('explore')
  const beforeJump = sourceRequests.length
  await page.locator('.note p').last().click()
  assert.equal(sourceRequests.length, beforeJump)
  await button('Return to submitted code').click()
  await page.getByRole('heading', { name: 'Getting started' }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('mobile-reader')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.setViewportSize({ width: 1440, height: 960 })
  await wait(1500)
  assert.equal((await db.entries.findOne({ _id: sid }))?.reviewState, 'Reviewed')
  if (!record) {
    await page.goto(url + '/review-queue')
    await page.locator('button.tablerow').first().waitFor()
    await shot('inbox')
    await page.locator('button.tablerow').first().click()
    await page.getByRole('link', { name: 'Review code' }).click()
    await button('Next review').first().waitFor()
    const firstReview = page.url()
    await button('Next review').first().click()
    await page.waitForURL((u) => u.href !== firstReview)
    await page.locator('.review-person').waitFor()
    const secondReview = page.url()
    await button('Next review').first().click()
    await page.waitForURL((u) => u.href !== secondReview)
    assert.notEqual(page.url(), firstReview)
    await page.locator('.review-person').waitFor()
    await page.goto(edit)
    await fill('Live site', 'https://example.org/updated')
    await button('Save changes').click()
    await page.getByText('Changes saved').waitFor()
    assert.equal((await db.entries.findOne({ _id: sid }))?.reviewState, 'Unreviewed')
    await page.goto(url + '/review/' + sid + '/r/2')
    await page.getByText('Historical submission · Read only').waitFor()
    await button('Open review assistant').click()
    await button('Allow for this submission').waitFor()
    await button('Close assistant').click()
    await button('Score').click()
    await expect(page.locator('.score-summary')).toContainText('86')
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
  if (errors.length) console.log('Browser errors', errors)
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
  const recruiter = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  })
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
    await recruiter
      .getByRole('button', { name: 'Actions for Software Developer Intern', exact: true })
      .click()
    await recruiter
      .getByRole('button', { name: 'Share Software Developer Intern', exact: true })
      .click()
    const link = await recruiter.getByLabel('Assignment link').inputValue()
    const active = await db.tasks.findOne({ title: 'Software Developer Intern' })
    assert.equal(link, publicOrigin + '/a/' + active?.slug)
    await recruiter.getByRole('button', { name: 'Copy link' }).waitFor()
    assert.match(
      await recruiter
        .locator('dialog')
        .evaluate((d) => getComputedStyle(d, '::backdrop').backdropFilter),
      /blur/,
    )
    if (process.env.SCREENSHOTS) await recruiter.screenshot({ path: 'docs/screenshots/share.png' })
    await guest.goto(link)
    await guest.getByRole('heading', { name: 'Submit your project' }).waitFor()
    assert.equal(await guest.getByText('Use sample repository').count(), 0)
    assert.ok(await guest.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    const closed = await db.tasks.findOne({ title: 'Data Engineer' })
    await guest.goto(publicOrigin + '/a/' + closed!.slug)
    await guest.getByRole('heading', { name: 'Submissions are closed' }).waitFor()
    if (process.env.SCREENSHOTS)
      await guest.screenshot({ path: 'docs/screenshots/closed.png', fullPage: true })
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
