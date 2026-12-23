import test from 'node:test'
import assert from 'node:assert/strict'
import { guided, migrate, unfinished, validateAI, wholeReply } from '../src/core.js'
import { appeal, grounds, issue } from '../src/appeals.js'
import { exemptions, legalPoints } from '../src/law.js'
import { agentPayload, askAgent, ruleStep, steps, validateStep, withLog } from '../src/agent.js'
import { plan } from '../src/directory.js'
const items = plan('pension representation')
const refusal = 'The information sought is exempt from disclosure under section 8(1)(j).'
const row = (patch) => ({
  id: '1',
  name: 'File notings',
  item: 1,
  quote: 'File notings enclosed.',
  claim: 'Enclosed',
  status: 'Review',
  note: '',
  source: 'Guided',
  ...patch,
})
const base = {
  level: 'Central',
  mode: 'normal',
  receipt: '2026-08-01',
  replyDate: '2026-08-20',
  reply: 'File notings enclosed.',
  demo: true,
  clock: '2026-08-25',
  stage: 'reply',
  office: 'Sample office',
  faa: 'Sample authority',
  relief: 'Please provide the records.',
  applicant: 'A. Sample',
  address: 'Sample address',
  ref: 'DEMO-1',
  rows: [],
}
const refused = (patch = {}) => {
  const reply = patch.reply || refusal
  return {
    ...base,
    reply,
    rows: guided(items, reply).map((r) => ({ ...r, status: 'Raise' })),
    ...patch,
  }
}
const ids = (c, second = false) =>
  legalPoints(c, second, c.clock)
    .filter((p) => p.on)
    .map((p) => p.id)

// Fix 1. What the office claims and what arrived are separate facts.
test('each receipt answer produces its own appeal wording', () => {
  assert.match(
    issue(row({ status: 'Missing' })),
    /“File notings enclosed\.” I did not receive this/,
  )
  assert.match(issue(row({ status: 'Partly', note: 'Page 4 is missing.' })), /only part.*Page 4/)
  assert.match(issue(row({ status: 'Missing', claim: 'Promised' })), /has not arrived/)
})
test('only partial receipt needs a written detail', () => {
  assert.equal(unfinished(row({ status: 'Missing' })), false)
  assert.equal(unfinished(row({ status: 'Partly' })), true)
  assert.equal(unfinished(row({ status: 'Partly', note: 'Page 4 is missing.' })), false)
  assert.equal(unfinished(row({ status: 'something else' })), true)
})
test('received and left out records are not raised, and only received ones are listed', () => {
  const text = appeal({
    ...base,
    rows: [
      row({ status: 'Received' }),
      row({ id: '2', name: 'Correspondence', status: 'Missing' }),
      row({ id: '3', name: 'Officer names', status: 'LeftOut' }),
    ],
  })
  assert.match(text, /Records I received: item 1 \(File notings\)\./)
  assert.match(text, /Item 2 \(Correspondence\).*I did not receive this record/)
  assert.match(text, /send them again with an index and proof of dispatch/)
  assert.doesNotMatch(text, /Officer names|undefined/)
})
test('older saved cases keep their meaning', () => {
  const old = {
    ...base,
    rows: [
      row({ status: 'Resolved' }),
      row({ claim: 'Refused', status: 'Resolved' }),
      row({ status: 'Include', note: 'x' }),
      row({ claim: 'Refused', status: 'Include', note: 'x' }),
    ],
  }
  assert.deepEqual(
    migrate(old).rows.map((r) => r.status),
    ['Received', 'LeftOut', 'Review', 'Raise'],
  )
  assert.equal(migrate({ ...old, stage: 'first' }).stage, 'reply')
  const current = { ...base, rows: [row({ status: 'Partly' })] }
  assert.equal(migrate(current), current)
  assert.equal(migrate(null), null)
})
test('second appeal carries only what is still outstanding', () => {
  const c = {
    ...base,
    first: '2026-08-26',
    clock: '2026-12-01',
    commission: 'Commission',
    secondGrounds: 'No order.',
    secondRelief: 'Direct disclosure.',
    rows: [
      row({ status: 'Missing', after: 'Received' }),
      row({ id: '2', name: 'Correspondence', status: 'Missing', after: 'Missing' }),
    ],
  }
  const text = appeal(c, true)
  assert.match(
    text,
    /Points still outstanding:\nItem 2 .*remains outstanding after the first appeal/,
  )
  assert.doesNotMatch(text, /Item 1 \(File/)
  assert.match(text, /Records I received: item 1/)
  assert(ids(c, true).includes('undecided'))
  assert(!ids({ ...c, orderDate: '2026-09-20' }, true).includes('undecided'))
})

// Fix 3. One sentence can refuse the whole request.
for (const text of [
  refusal,
  'The information sought is exempt under section 8(1)(j).',
  'Information requested by you cannot be provided under Section 8 (1) (h) of the RTI Act.',
  'Your RTI application is rejected u/s 8(1)(d).',
  'The information is exempt under section 8(1)(j).',
  'Your request is rejected.',
  'With reference to your RTI application dated 3 July 2026, the information sought by you is exempted u/s 8(1)(j).',
  'The information pertains to a third party and hence cannot be disclosed under section 8(1)(j).',
  'The documents asked for are denied under clause (j) of sub-section (1) of section 8.',
  'Dear Sir. The information sought is denied. You may prefer an appeal before the First Appellate Authority within 30 days.',
])
  test('whole refusal: ' + text.slice(0, 70), () => {
    const rows = guided(items, text)
    assert(rows.every((r) => r.claim === 'Refused' && r.whole && text.includes(r.quote)))
    assert(rows.every((r) => r.status === 'Review'))
  })
for (const text of [
  'The information sought is not exempt under section 8(1)(j).',
  'Some of the information sought is exempt under section 8(1)(j).',
  'The information sought is exempt except the file notings.',
  'The file notings sought are exempt under section 8(1)(j).',
  'Your pension application was rejected on 3 July 2026.',
  'If aggrieved, you may appeal against the information denied.',
  'The information sought will be supplied shortly.',
  'The information is enclosed at pages 1 to 12.',
  'Your scholarship application has been rejected.',
  'Your request for the file notings is under process.',
])
  test('not a whole refusal: ' + text, () => {
    assert.equal(wholeReply(items, text), null)
    assert(guided(items, text).some((r) => r.claim !== 'Refused'))
  })
test('a refusal beside an enclosure is never spread to every item', () => {
  const rows = guided(
    items,
    'File notings enclosed. The information sought is exempt under section 8(1)(j).',
  )
  assert.equal(rows.find((r) => r.id === '2a').claim, 'Enclosed')
  assert(rows.filter((r) => r.whole).every((r) => r.claim === 'Unclear'))
})
test('one sentence can also claim that everything was enclosed', () => {
  const rows = guided(items, 'The documents requested are enclosed herewith.')
  assert(rows.every((r) => r.claim === 'Enclosed' && r.status === 'Review'))
})
test('model rows sharing a whole refusal stay refused, and cannot soften it', () => {
  const all = (claim) =>
    ['1', '2a', '2b', '3', '4'].map((id) => ({
      id,
      claim,
      quote: claim === 'Not mentioned' ? '' : refusal,
    }))
  assert(validateAI(items, refusal, all('Refused')).every((r) => r.claim === 'Refused'))
  assert(validateAI(items, refusal, all('Not mentioned')).every((r) => r.claim === 'Refused'))
  assert(validateAI(items, refusal, all('Enclosed')).every((r) => r.claim === 'Unclear'))
})
test('a whole refusal becomes one ground and does not repeat the sentence', () => {
  const text = grounds(refused().rows)
  assert.equal(text.split(refusal).length, 2)
  assert.match(text, /^Items 1, 2a, 2b, 3 and 4:/)
})
test('exemption sections are read from common spellings', () => {
  assert.deepEqual(exemptions('Exempt u/s 8 (1) (j) and section 11 of the Act'), ['8(1)(j)', '11'])
  assert.deepEqual(exemptions('Denied under Sections 8(1)(h) and 24(1).'), ['8(1)(h)', '24(1)'])
  assert.deepEqual(exemptions('See section 6(1) and paragraph 8.'), [])
})
test('legal points follow the recorded facts', () => {
  assert.deepEqual(ids(refused()), ['onus', 'interest', 'severable'])
  assert.deepEqual(ids(refused({ reply: 'The information sought is denied.' })), [
    'reasons',
    'onus',
    'severable',
  ])
  assert(ids(refused({ replyDate: '2026-09-15' })).includes('late'))
  assert.deepEqual(ids({ ...base, rows: [row({ status: 'Missing' })] }), ['enclosures'])
  assert.deepEqual(ids({ ...base, rows: [row({ status: 'Received' })] }), [])
  assert.deepEqual(ids({ ...refused(), rows: guided(items, refusal) }), [])
})
test('a refusal that gives any reason is not described as unexplained', () => {
  for (const reply of [
    'The information sought is voluminous and cannot be provided under section 7(9).',
    'The information sought is denied because it is with a third party.',
  ])
    assert(!ids(refused({ reply })).includes('reasons'))
})
test('time limits are not alleged before they pass or while the clock is paused', () => {
  const none = { ...base, replyDate: '', rows: [], stage: 'first' }
  assert.deepEqual(ids({ ...none, clock: '2026-08-31' }), [])
  assert.deepEqual(ids({ ...none, clock: '2026-09-01' }), ['deemed'])
  assert.deepEqual(ids({ ...none, clock: '2026-10-01', feeSent: '2026-08-10' }), [])
  assert(!ids(refused({ replyDate: '2026-08-31' })).includes('late'))
})
test('claims only the applicant can make start switched off', () => {
  const c = refused()
  const own = legalPoints(c, false, c.clock).find((p) => p.id === 'own')
  assert.equal(own.on, false)
  assert.doesNotMatch(appeal(c), /is my own/)
  assert.match(appeal({ ...c, points: { own: true } }), /is my own/)
  assert.doesNotMatch(appeal({ ...c, points: { onus: false } }), /19\(5\)/)
})

// Fix 2. The code sets the allowed steps. A model can only choose among them.
const partial = () => {
  const reply =
    'No withholding order was issued. File notings enclosed. Your representation is under process.'
  return { ...base, reply, rows: guided(items, reply) }
}
test('receipt comes first and drafting is not allowed until every item is checked', () => {
  const c = partial()
  const allowed = steps(c)
  assert.equal(ruleStep(allowed).id, 'ask_receipt:2a')
  assert(!allowed.some((s) => /draft|close/.test(s.id)))
  const done = {
    ...c,
    rows: c.rows.map((r) => ({
      ...r,
      claim: 'Refused',
      quote: 'File notings enclosed.',
      status: 'Raise',
    })),
  }
  assert.deepEqual(
    steps(done).map((s) => s.id),
    ['draft_appeal'],
  )
  assert.deepEqual(
    steps({ ...done, rows: done.rows.map((r) => ({ ...r, status: 'LeftOut' })) }).map((s) => s.id),
    ['close_case'],
  )
})
test('the next step changes as facts change', () => {
  const c = partial()
  const after = { ...c, rows: c.rows.map((r) => (r.id === '2a' ? { ...r, status: 'Partly' } : r)) }
  assert.equal(ruleStep(steps(after)).id, 'add_detail:2a')
  after.rows = after.rows.map((r) => (r.id === '2a' ? { ...r, note: 'Page 4 is missing.' } : r))
  assert.equal(ruleStep(steps(after)).id, 'decide_point:1')
})
test('whole refusals, fee notices, transfers and timelines get their own steps', () => {
  assert.equal(
    ruleStep(steps({ ...base, reply: refusal, rows: guided(items, refusal) })).id,
    'check_whole',
  )
  const say = (reply) => ({ ...base, reply, rows: guided(['Ledger'], reply) })
  assert.equal(ruleStep(steps(say('Deposit copying charges for the ledger.'))).id, 'record_fee')
  assert.equal(ruleStep(steps(say('The ledger request is transferred.'))).id, 'record_transfer')
  const track = { ...base, stage: 'track', replyDate: '', reply: '', rows: [] }
  assert.equal(ruleStep(steps(track)).id, 'open_reply')
  assert.equal(ruleStep(steps(track, { overdue: true })).id, 'appeal_no_reply')
  assert(!steps(track, { overdue: true, transfer: true }).some((s) => s.id === 'appeal_no_reply'))
  assert.equal(ruleStep(steps({ ...track, first: 'x' }, { canSecond: true })).id, 'prepare_second')
  assert.equal(steps({ ...track, first: 'x', secondFiled: 'x' }).length, 0)
})
test('drafting stays blocked while a fee or transfer is open', () => {
  const c = { ...base, rows: [row({ status: 'Missing' })] }
  assert.deepEqual(
    steps(c, { transfer: true }).map((s) => s.id),
    ['timeline'],
  )
})
test('model steps are limited to the list, with checked evidence and reasons', () => {
  const c = partial(),
    allowed = steps(c)
  const good = {
    step: 'ask_receipt:2a',
    reason: 'The office says the notings were sent.',
    evidence: 'File notings enclosed.',
  }
  assert.equal(validateStep(good, allowed, c).by, 'Gemini')
  assert.equal(validateStep(good, allowed, c).why, good.reason)
  for (const bad of [
    { ...good, step: 'draft_appeal' },
    { ...good, step: 'file_appeal' },
    { ...good, evidence: 'The notings were lost.' },
    { ...good, evidence: undefined },
    { ...good, reason: 7 },
    null,
  ])
    assert.throws(() => validateStep(bad, allowed, c))
  for (const reason of [
    'Section 20 lets you demand a penalty.',
    'See https://example.com now',
    'ok',
  ])
    assert.equal(
      validateStep({ ...good, reason }, allowed, c).why,
      allowed.find((s) => s.id === good.step).why,
    )
})
test('the summary sent for next steps leaves out notes and identity', () => {
  const c = partial()
  c.rows[0].note = 'private note'
  const sent = agentPayload(c, steps(c))
  assert.doesNotMatch(sent, /private note|A\. Sample|Sample address|DEMO-1/)
  assert.match(sent, /File notings enclosed/)
})
test('the model call sends only the summary and rejects a step outside the list', async (t) => {
  const c = partial()
  let sent
  const reply = (step) =>
    t.mock.method(globalThis, 'fetch', async (url, options) => {
      sent = { url, options }
      const text = JSON.stringify({ step, reason: 'This settles the main fact.', evidence: '' })
      return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
    })
  reply('ask_receipt:2a')
  assert.equal((await askAgent(c, steps(c), 'test-key', 'gemini-test')).id, 'ask_receipt:2a')
  assert.doesNotMatch(sent.url, /test-key/)
  assert.doesNotMatch(sent.options.body, /Sample address/)
  reply('submit_appeal')
  await assert.rejects(askAgent(c, steps(c), 'test-key', 'gemini-test'))
})
test('step history is kept to a fixed length', () => {
  assert.equal(withLog({ log: Array(200).fill({}) }, { text: 'last' }).log.length, 200)
  assert.equal(withLog({}, { text: 'first' }).log.length, 1)
})
