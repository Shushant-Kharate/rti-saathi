import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
// Each case uses its own browser profile, so the three can run together.
const url = process.env.URL || 'http://localhost:5197/'
const dir = process.env.SHOTS || 'test-results'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: process.env.BROWSER || 'msedge' })
async function run(name, viewport, body) {
  const page = await (await browser.newContext({ viewport })).newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const btn = (name) => page.getByRole('button', { name })
  const click = (name) => btn(name).click()
  const fill = (label, v) => page.getByLabel(label).fill(v)
  const suggested = page.getByLabel('Suggested next step')
  const step = (name) => suggested.getByRole('heading', { name }).waitFor()
  const go = () => suggested.getByRole('button', { name: 'Do this step' }).click()
  const letter = () => page.locator('article').innerText()
  const shot = async (file) => {
    await page.evaluate(() => document.fonts.ready)
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      file + ': horizontal overflow',
    )
    // Every link must have a real address.
    for (const a of await page.locator('main a').all())
      assert.match((await a.getAttribute('href')) || '', /^https:/, file + ': broken link')
    await page.screenshot({ path: dir + '/' + file + '.png', fullPage: true })
  }
  const all = async () => {
    for (const el of await page.getByRole('checkbox').all()) await el.check()
    await page.getByLabel(/I checked the facts/).check()
  }
  const opened = async (sample) => {
    await page.goto(url)
    await click(/Pension stopped/)
    await click('Plan my request')
    await click(/^Central Railway Central/)
    await page.getByLabel(/I checked that this office/).check()
    await click('Review the draft')
    await click(/Use sample receipt/)
    await click('Track this request')
    await shot(name + '-timeline')
    await click('I received a reply')
    await click(sample)
    await click('Review in guided mode')
  }
  try {
    await body({ page, btn, click, fill, suggested, step, go, letter, shot, all, opened })
    assert.deepEqual(errors, [])
  } catch (e) {
    console.error(name, errors, (await page.locator('body').innerText()).slice(-700))
    throw e
  }
}
const phone = { width: 390, height: 844 },
  desktop = { width: 1280, height: 820 }
const results = await Promise.allSettled([
  run(
    'receipt',
    phone,
    async ({ page, btn, click, fill, suggested, step, go, letter, shot, all, opened }) => {
      // The office says a record was enclosed. The applicant says it never arrived.
      await opened('Use partial sample reply')
      await suggested.getByText(/Chosen by fixed rules/).waitFor()
      await step('Check whether you received item 2a')
      await go()
      await page.getByText(/Did you actually receive it/).waitFor()
      await shot('receipt')
      await click('Partly received')
      await step('Add what is missing for item 2a')
      await fill(/What is missing/, 'Pages 4 to 9 are missing.')
      await page.getByText(/I received only part of this record. Pages 4 to 9/).waitFor()
      await click('Not received')
      assert.equal(await page.getByLabel(/Add details in your own words/).inputValue(), '')
      await step('Decide whether to challenge item 1')
      await go()
      await click('Leave out')
      for (const id of ['2b', '3']) {
        await click(id + ' · Not decided')
        await click('Confirm not mentioned')
        await click('Leave out')
      }
      await click('4 · Not decided')
      await click('Leave out')
      await step('Prepare the first appeal')
      await go()
      assert.match(await letter(), /“File notings enclosed\.” I did not receive this record/)
      assert.match(await letter(), /send them again with an index and proof of dispatch/)
      await fill(/First Appellate Authority/, 'Sample office')
      await page.getByLabel(/Facts you confirmed/).uncheck()
      assert.doesNotMatch(await letter(), /proof of dispatch/)
      await page.getByLabel(/Facts you confirmed/).check()
      await all()
      await shot('receipt-appeal')
      const last = await page.getByLabel('Filing date').getAttribute('max')
      await fill('Filing date', last)
      await fill(/First appeal received by/, last)
      await click('Record filed appeal')
      await click('+46 days')
      await step('Prepare the second appeal')
      await go()
      await fill(/Commission address/, 'Sample commission')
      await fill(/Which points/, 'The notings are still missing.')
      assert.equal(await page.getByLabel(/I checked the facts/).count(), 0)
      await page.getByLabel(/^Item 2a/).selectOption('Missing')
      assert.match(await letter(), /remains outstanding after the first appeal/)
      assert.match(await letter(), /45-day outer limit/)
      await all()
      await page.getByText('Case record and decision notes').click()
      await page.getByText(/Step history/).click()
      await page.getByText('Accepted: Prepare the second appeal.').waitFor()
      await shot('history')
      console.log('Phone: claimed enclosure, missing record and second appeal OK')
    },
  ),
  run('refusal', desktop, async ({ page, btn, click, fill, step, go, letter, shot, opened }) => {
    // One sentence refuses everything.
    await opened('Use full refusal sample')
    await step('Check the one answer given for 5 items')
    assert.equal(await btn('Prepare first appeal').count(), 0)
    await shot('refusal')
    await click('Yes, challenge all 5')
    await go()
    const text = await letter()
    assert.match(text, /Items 1, 2a, 2b, 3 and 4: The reply answers these items together/)
    for (const part of [/section 19\(5\)/, /section 8\(2\)/, /section 10\(1\)/])
      assert.match(text, part)
    assert.doesNotMatch(text, /7\(6\)|7\(8\)|my own/)
    await page.getByText(/changed in November 2025/).waitFor()
    await fill(/Why does disclosure help/, 'It shows how pension stoppages are decided.')
    assert.match(await letter(), /how pension stoppages are decided/)
    await shot('refusal-appeal')
    console.log('Desktop: full refusal and matched legal points OK')
  }),
  run('agent', desktop, async ({ page, btn, click, fill, suggested, step, go, shot, opened }) => {
    // A model may choose from the allowed steps after consent, and nothing else.
    let calls = 0,
      choice = 'decide_point:1'
    await page.route('https://generativelanguage.googleapis.com/**', async (route) => {
      calls++
      const body = {
        step: choice,
        reason: 'The office denies that any order exists.',
        evidence: 'No withholding order was issued.',
      }
      await route.fulfill({
        json: { candidates: [{ content: { parts: [{ text: JSON.stringify(body) }] } }] },
      })
    })
    await opened('Use partial sample reply')
    await step('Check whether you received item 2a')
    await click('Let Gemini suggest next steps')
    await fill('Gemini API key', 'dummy-test-key')
    await click('Done')
    await click('Let Gemini suggest next steps')
    await page.waitForTimeout(900)
    assert.equal(calls, 0)
    await click('Allow for this case')
    await step('Decide whether to challenge item 1')
    await suggested.getByText(/Chosen by Gemini/).waitFor()
    await shot('agent')
    await go()
    choice = 'file_the_appeal'
    await click('Leave out')
    await suggested.getByText(/no usable answer/).waitFor()
    await step('Check whether you received item 2a')
    assert.equal(calls, 2)
    await suggested.getByText(/Choose a different step/).click()
    await suggested.getByRole('button', { name: /item 4$/ }).click()
    await page.getByRole('heading', { name: /^4\./ }).waitFor()
    await fill(/Paste the reply/, 'File notings enclosed.')
    await click('Review in guided mode')
    await suggested.getByText(/Chosen by fixed rules/).waitFor()
    await page.waitForTimeout(900)
    assert.equal(calls, 2)
    console.log('Next-step model: consent, choice, rejection and stop OK')
    // Cases saved by the earlier version still open.
    await page.evaluate(() => {
      const all = JSON.parse(localStorage.getItem('rti.saathi.cases.v1'))
      delete all[0].log
      delete all[0].points
      all[0].rows.forEach((r, i) =>
        Object.assign(r, { status: i ? 'Resolved' : 'Include', note: 'x' }),
      )
      localStorage.setItem('rti.saathi.cases.v1', JSON.stringify(all))
    })
    await page.reload()
    await page.getByRole('navigation').getByText('My cases').click()
    await click(/Demo · Central Railway pension .*reply/i)
    await btn('2a · Received').waitFor()
    await btn('3 · Left out').waitFor()
    console.log('Older saved case OK')
  }),
])
await browser.close()
const failed = results.filter((r) => r.status === 'rejected')
failed.forEach((r) => console.error(r.reason))
process.exit(failed.length ? 1 : 0)
