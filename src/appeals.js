import { fmt, today } from './core.js'
import { legalPoints, letterDate, outstanding } from './law.js'
const list = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1))
function position(r) {
  if (r.status === 'Missing')
    return r.claim === 'Promised'
      ? 'This record has not arrived.'
      : 'I did not receive this record.'
  if (r.status === 'Partly') return 'I received only part of this record.'
  if (r.claim === 'Refused') return 'I request a review of this refusal.'
  if (r.claim === 'Not mentioned') return 'I request a response on this point.'
  if (r.claim === 'Explicitly not enclosed') return 'I request a copy of this record.'
  return ''
}
export function issue(r) {
  const fact = r.quote
    ? 'The reply states “' + r.quote + '”'
    : 'I could not identify an answer to this point in the reply.'
  return [`Item ${r.id} (${r.name}): ${fact}`, position(r), r.note.trim()].filter(Boolean).join(' ')
}
// One reply to the whole request becomes one ground instead of the same sentence repeated.
export function grounds(rows) {
  const done = new Set(),
    out = []
  for (const r of rows) {
    if (done.has(r)) continue
    const group = r.whole
      ? rows.filter(
          (x) =>
            x.whole &&
            x.quote === r.quote &&
            x.claim === r.claim &&
            x.status === r.status &&
            x.after === r.after,
        )
      : []
    if (group.length < 2) {
      out.push(issue(r) + since(r))
      continue
    }
    group.forEach((x) => done.add(x))
    const notes = group.filter((x) => x.note.trim()).map((x) => `Item ${x.id}: ${x.note.trim()}`)
    const plural = {
      Missing: 'I did not receive these records.',
      Partly: 'I received only part of these records.',
    }[r.status]
    out.push(
      [
        `Items ${list(group.map((x) => x.id))}: The reply answers these items together, stating “${r.quote}”`,
        plural || position(r),
        ...notes,
      ]
        .filter(Boolean)
        .join(' ') + since(r),
    )
  }
  return out.join('\n\n')
}
const since = (r) =>
  r.after === 'Partly'
    ? ' Since the first appeal, I have received part of this.'
    : r.after === 'Missing'
      ? ' This remains outstanding after the first appeal.'
      : ''
export function appeal(c, second = false) {
  const date = letterDate(c, today())
  const auth =
    c.level === 'Central'
      ? 'Central Information Commission'
      : 'Maharashtra State Information Commission'
  const open = c.replyDate ? outstanding(c, second) : []
  const received = c.replyDate
    ? (c.rows || []).filter((r) => r.status === 'Received' || (second && r.after === 'Received'))
    : []
  const facts = c.replyDate
    ? grounds(open)
    : 'I have not received a decision on my application. I request review of this non-response.'
  const ledger = received.length
    ? `\nRecords I received: ${received.map((r) => `item ${r.id} (${r.name})`).join('; ')}.\n`
    : ''
  const points = legalPoints(c, second, date).filter((p) => p.on)
  const law = points.length
    ? '\nLegal points:\n' + points.map((p, i) => i + 1 + '. ' + p.text).join('\n') + '\n'
    : ''
  return `To the ${second ? auth : 'First Appellate Authority, ' + c.office}
${second ? c.commission || '' : c.faa || ''}

Subject: ${second ? 'Second' : 'First'} appeal under section 19(${second ? 3 : 1}) of the RTI Act, 2005

Applicant: ${c.applicant}
${c.address}
Public authority: ${c.office}
RTI reference: ${c.ref}
Application received: ${fmt(c.receipt)}
${c.replyDate ? 'Reply received: ' + fmt(c.replyDate) : 'No reply recorded at first appeal.'}
${
  second
    ? 'First appeal filed: ' +
      fmt(c.first) +
      '\nFirst Appellate Authority: ' +
      c.faa +
      '\n' +
      (c.orderDate
        ? 'Decision received: ' + fmt(c.orderDate) + '\nDecision summary: ' + c.order
        : 'No first appeal decision received.') +
      '\n\nGrounds now raised:\n' +
      (c.secondGrounds || '') +
      (open.length ? '\n\nPoints still outstanding:\n' + facts : '')
    : '\nGrounds:\n' + facts
}
${ledger}${law}
Relief requested: ${second ? c.secondRelief : c.relief}
${(second ? c.delay2 : c.delay) ? '\nReason for delay: ' + (second ? c.delay2 : c.delay) + '\n' : ''}
Documents: ${packet(c, second).join(', ')}.
I verify that the facts stated here are true to the best of my knowledge.

${c.applicant}
Date: ${date}
Signature: __________________`
}
export function packet(c, second) {
  return [
    'RTI application',
    'Proof of receipt and applicable fee',
    ...(c.replyDate ? ['Reply and the enclosures you received'] : []),
    ...(second
      ? [
          'First appeal and filing proof',
          ...(c.orderDate ? ['First appeal order'] : []),
          'Index of supporting documents',
        ]
      : []),
  ]
}
