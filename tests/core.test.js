import test from 'node:test'
import assert from 'node:assert/strict'
import {
  deadlines,
  add,
  valid,
  ics,
  check,
  letter,
  parts,
  classify,
  guided,
  validateAI,
  sensitive,
} from '../src/core.js'
import { appeal, packet } from '../src/appeals.js'
import { route, samples, plan, offices } from '../src/directory.js'
const base = { level: 'Central', receipt: '2026-12-20', mode: 'normal' }
for (const [k, patch, expected] of [
  ['response', {}, '2027-01-19'],
  ['appeal', {}, '2027-02-18'],
  ['response', { mode: 'assistant' }, '2027-01-24'],
  ['response', { mode: 'urgent' }, '2026-12-22'],
  ['response', { mode: 'third' }, '2027-01-29'],
  ['response', { feeSent: '2026-12-25' }, ''],
  ['response', { feeSent: '2026-12-25', paid: '2027-01-01' }, '2027-01-26'],
  ['appeal', { replyDate: '2027-01-02' }, '2027-02-01'],
  ['decision', { first: '2027-01-25' }, '2027-02-24'],
  ['outer', { first: '2027-01-25' }, '2027-03-11'],
  ['early', { first: '2027-01-25' }, '2027-05-25'],
  ['second', { first: '2027-01-25' }, '2027-06-09'],
  ['second', { orderDate: '2027-01-31' }, '2027-05-01'],
])
  test(k + ' ' + JSON.stringify(patch), () =>
    assert.equal(deadlines({ ...base, ...patch })[k], expected),
  )
test('leap and invalid dates', () => {
  assert.equal(add('2028-02-28', 1), '2028-02-29')
  assert.equal(valid('2027-02-29'), false)
})
test('calendar alerts', () => {
  assert.match(ics('2027-02-01', 'Review', 'id'), /VALUE=DATE:20270201/)
  assert.match(ics('2027-02-01', 'Review', 'id', '09:00'), /033000Z/)
})
const req = plan('pension representation'),
  reply =
    'No withholding order was issued. File notings enclosed. Your representation is under process.'
test('linked reply', () =>
  assert.deepEqual(
    guided(req, reply).map((r) => r.claim),
    ['No record stated', 'Enclosed', 'Unclear', 'Unclear', 'Status only'],
  ))
test('made-up passage', () =>
  assert.throws(() =>
    validateAI(['X'], reply, [{ id: '1', quote: 'new sentence', claim: 'Enclosed' }]),
  ))
test('partial quotation', () =>
  assert.equal(
    validateAI(['Order'], 'Order not enclosed.', [
      { id: '1', quote: 'enclosed', claim: 'Enclosed' },
    ])[0].claim,
    'Unclear',
  ))
test('unknown model id', () =>
  assert.throws(() => validateAI(['X'], reply, [{ id: '2', quote: '', claim: 'Not mentioned' }])))
test('identity warning', () => {
  for (const s of ['ABCDE1234J', '1234 4567 8901', '1111-2222-3333']) assert(sensitive(s))
})
test('missing address and proof block', () =>
  assert(check({ items: req, mode: 'normal', fee: 'BPL' }).length > 1))
test('no reply must not allege refusal', () => assert.doesNotMatch(appeal(base), /refus/i))
test('second packet', () =>
  assert(packet({ orderDate: '2027-01-01' }, true).includes('First appeal order')))
test('unknown routing', () => assert.deepEqual(route('I cannot find my records'), []))
test('directory has unique names', () => assert.equal(new Set(offices.map((x) => x.name)).size, 36))
for (const [text, label] of [
  ['File notings enclosed.', 'Enclosed'],
  ['Order NOT enclosed.', 'Explicitly not enclosed'],
  ['No order was issued.', 'No record stated'],
  ['No entries exist for August.', 'No record stated'],
  ['Order will follow.', 'Promised'],
  ['Under process.', 'Status only'],
  ['Documents transferred.', 'Transferred'],
  ['Deposit copying charges.', 'Fee requested'],
  ['Denied.', 'Refused'],
  ['Ledger attached.', 'Enclosed'],
  ['File not traceable.', 'Unclear'],
  ['Only some files enclosed.', 'Unclear'],
  ['File not available.', 'Unclear'],
  ['File annexed.', 'Enclosed'],
  ['Your file is pending.', 'Status only'],
  ['Your record is not maintained.', 'No record stated'],
  ['Report refused.', 'Refused'],
  ['Order is not attached.', 'Explicitly not enclosed'],
  ['Ledger will be enclosed.', 'Promised'],
  ['No enclosures.', 'Explicitly not enclosed'],
])
  test(text, () => assert.equal(classify(text), label))
test('negations and order number are not invented findings', () => {
  assert.equal(classify('Order No 45 dated 3 July 2026 was issued'), 'Unclear')
  assert.notEqual(classify('Not exempt and is enclosed'), 'Refused')
  assert.equal(guided(['Order', 'Report'], '1. Not available. 2. Enclosed.')[1].claim, 'Enclosed')
  assert.equal(guided(['Order'], 'Order No. 41 is attached.')[0].quote, 'Order No. 41 is attached.')
  for (const input of ['उत्तर संलग्न आहे', 'Information is enclosed at pages 1 to 12'])
    assert.equal(guided(['Order'], input)[0].claim, 'Unclear')
})
test('PPO and periods', () => {
  for (const s of ['PPO No. 123456789012', '022-27571234 400703', '2025-26 2026-27'])
    assert(!sensitive(s))
  assert(sensitive('१२३४ ५६७८ ९०१२'))
})
test('response appeal estimate uses actual delivery', () =>
  assert.equal(deadlines({ ...base, replyDate: '2027-03-01' }).appeal, '2027-03-31'))
test('first appeal received by post', () =>
  assert.equal(
    deadlines({ ...base, first: '2027-01-25', firstReceived: '2027-01-28' }).decision,
    '2027-02-27',
  ))
import { reviewTiming } from '../src/core.js'
for (const ending of ['is denied', 'will follow'])
  test('mixed sentence about correspondence that ' + ending, () => {
    const t = 'File notings are enclosed; correspondence ' + ending + '.'
    const rows = guided(req, t).filter((r) => r.item === 2)
    assert.deepEqual(
      rows.map((r) => r.claim),
      ['Unclear', 'Unclear'],
    )
    assert(rows.every((r) => r.quote === t))
  })
test('shared model quote cannot decide two conflicting records', () => {
  const q = 'File notings enclosed; correspondence denied.'
  const rows = validateAI(['File notings and correspondence'], q, [
    { id: '1a', quote: q, claim: 'Enclosed' },
    { id: '1b', quote: q, claim: 'Refused' },
  ])
  assert(rows.every((r) => r.claim === 'Unclear'))
})
test('an unrelated no does not mean that no order exists', () => {
  const t = 'No objection was raised and the withholding order was issued.'
  assert.equal(guided(req, t)[0].claim, 'Unclear')
  assert.equal(
    validateAI(['Order'], t, [{ id: '1', quote: t, claim: 'No record stated' }])[0].claim,
    'Unclear',
  )
})
test('no order in Maharashtra still triggers a timing check', () =>
  assert.deepEqual(
    reviewTiming({ ...base, level: 'Maharashtra', first: '2027-01-25' }, true, '2028-06-01'),
    { warn: true, afterEstimate: false },
  ))
test('early reminder is separate from central estimate', () => {
  const c = { ...base, first: '2027-01-25' }
  assert.deepEqual(reviewTiming(c, true, '2027-06-01'), { warn: true, afterEstimate: false })
  assert.deepEqual(reviewTiming(c, true, '2027-06-10'), { warn: true, afterEstimate: true })
  assert.equal(reviewTiming({ ...c, orderDate: '2027-04-05' }, true, '2027-06-01').warn, false)
})
test('corporation is not a ration card', () =>
  assert.match(plan('Municipal Corporation road works')[0], /estimate/))
test('model evidence stops at the end of the quoted sentence', () => {
  const passage = 'File notings enclosed.'
  const rows = validateAI(['File notings'], reply, [{ id: '1', claim: 'Enclosed', quote: passage }])
  assert.equal(rows[0].claim, 'Enclosed')
})
for (const [text, item, claim] of [
  ['File notings are enclosed; the remaining documents are denied.', 'File notings', 'Refused'],
  ['File notings are enclosed, other papers will follow.', 'File notings', 'Promised'],
  ['File notings are enclosed, the rest are pending.', 'File notings', 'Status only'],
  ['File notings are enclosed; other papers transferred.', 'File notings', 'Transferred'],
  ['No dispute exists regarding the withholding order.', 'Withholding order', 'No record stated'],
  ['No discrepancy was found in the withholding order.', 'Withholding order', 'No record stated'],
  ['No delay occurred when the order was issued.', 'Order', 'No record stated'],
  [
    'No reason exists for delay in issuing the withholding order.',
    'Withholding order',
    'No record stated',
  ],
  ['No report was found regarding the order.', 'Order', 'No record stated'],
])
  test('ambiguous: ' + text, () => {
    assert.equal(guided([item], text)[0].claim, 'Unclear')
    assert.equal(validateAI([item], text, [{ id: '1', quote: text, claim }])[0].claim, 'Unclear')
  })
