import { deadlines, fmt, raised } from './core.js'
// Wording checked against the CIC copy of the Act on 23 December 2026.
// That copy predates the November 2025 change to section 8(1)(j).
export const lawChecked = '23 December 2026'
export const amendment =
  'https://sflc.in/sflc-ins-statement-on-the-operationalisation-of-amendment-to-the-rti-act/'
const tidy = (s) => s.replace(/\s+/g, '').toLowerCase()
export function sections(text) {
  const s = String(text || '').replace(/\s+/g, ' ')
  const found = []
  for (const m of s.matchAll(
    /clause\s*\(([a-j])\)\s*of\s*(?:sub-?\s*section\s*\(1\)\s*of\s*)?section\s*8\b/gi,
  ))
    found.push('8(1)(' + m[1].toLowerCase() + ')')
  for (const m of s.matchAll(/\b8\s*\(\s*1\s*\)\s*\(\s*[a-j]\s*\)/gi)) found.push(tidy(m[0]))
  for (const m of s.matchAll(
    /\b(?:sections?|sec\.?|u\/s\.?)\s*((?:\d{1,2}(?:\s*\(\s*[0-9a-z]{1,4}\s*\))*(?:\s*(?:,|and|&|or|read with|r\/w)\s*(?=\d))?)+)/gi,
  ))
    for (const n of m[1].matchAll(/\d{1,2}(?:\s*\(\s*[0-9a-z]{1,4}\s*\))*/gi))
      found.push(tidy(n[0]))
  return [...new Set(found)]
}
export const exemptions = (text) => sections(text).filter((x) => /^(?:8|9|11|24)(?:\(|$)/.test(x))
export const letterDate = (c, today) => (c.demo ? c.clock : today)
export const outstanding = (c, second) =>
  (c.rows || []).filter((r) => raised(r) && !(second && r.after === 'Received'))
// Each point appears only when the recorded facts support it. The applicant can remove any.
export function legalPoints(c, second, clock) {
  const { response, outer } = deadlines(c)
  const open = c.replyDate ? outstanding(c, second) : []
  const refused = open.filter((r) => r.claim === 'Refused')
  const quoted = exemptions(refused.map((r) => r.quote).join(' '))
  const cited = quoted.length ? quoted : refused.length ? exemptions(c.reply) : []
  const clauses = cited.filter((x) => /^8(?:\(|$)/.test(x))
  // A refusal can give a reason without naming an exemption. Do not claim that it gave none.
  const explained =
    sections(c.reply).length > 0 ||
    /\b(?:because|since|hence|therefore|due to|reasons?|grounds?|as (?:it|the|they|this|per)|voluminous|vague|third party|confidential|personal|investigation|not covered)\b/i.test(
      c.reply || '',
    )
  const points = []
  const point = (id, basis, why, text, on = true) =>
    points.push({ id, basis, why, text, on: c.points?.[id] ?? on })
  const past = response && (c.mode === 'urgent' ? clock >= response : clock > response)
  if (!c.replyDate && past)
    point(
      'deemed',
      'Section 7(2)',
      'No reply is recorded and the calculated time limit has passed.',
      `I have no record of a decision within the time limit, which I calculate ended on ${fmt(response)}. Section 7(2) treats a failure to decide within that period as a deemed refusal.`,
    )
  if (c.replyDate && response && c.replyDate > response)
    point(
      'late',
      'Section 7(6)',
      'The reply arrived after the calculated time limit.',
      `The reply reached me on ${fmt(c.replyDate)}. I calculate that the time limit ended on ${fmt(response)}. If the limit was missed, I request the information free of charge under section 7(6).`,
    )
  if (open.some((r) => r.claim === 'Enclosed' && ['Missing', 'Partly'].includes(r.status)))
    point(
      'enclosures',
      'Facts you confirmed',
      'The office says it enclosed records that did not fully reach you.',
      'The reply says records were enclosed, but they did not reach me in full. Please direct the office to send them again with an index and proof of dispatch.',
    )
  if (refused.length) {
    if (!cited.length)
      point(
        'reasons',
        'Section 7(8)(i)',
        'No exemption section was found in the reply. Check the full letter first.',
        'The reply does not identify an exemption under the Act for the refusal. Section 7(8)(i) requires the reasons for a rejection to be communicated.',
        !explained,
      )
    point(
      'onus',
      'Section 19(5)',
      'The office refused at least one item you are raising.',
      'Under section 19(5), the Public Information Officer who denied the request must show that the denial was justified.',
    )
    if (clauses.length)
      point(
        'interest',
        'Section 8(2)',
        'The refusal relies on section 8. Add your own reason if you can.',
        'If an exemption under section 8 applies, please consider under section 8(2) whether the public interest in disclosure outweighs the harm to the protected interest.' +
          (c.interest?.trim() ? ' My reason: ' + c.interest.trim() : ''),
      )
    point(
      'severable',
      'Section 10(1)',
      'Part of a record may be disclosable even if another part is exempt.',
      'If any part is exempt, please provide the remaining part that can reasonably be severed, under section 10(1).',
    )
    if (cited.includes('8(1)(j)'))
      point(
        'own',
        'A fact only you can confirm',
        'Use this only if every record concerns you and nobody else.',
        'The personal information requested is my own.',
        false,
      )
    if (cited.some((x) => /^24/.test(x)))
      point(
        'corruption',
        'Section 24, first proviso',
        'Use this only if your request is about corruption or a human rights violation.',
        'The information pertains to allegations of corruption or human rights violations, which the proviso to section 24 does not exclude.',
        false,
      )
    if (!/appellate|appeal/i.test(c.reply || ''))
      point(
        'appellate',
        'Section 7(8)(ii) and (iii)',
        'The pasted text has no appeal details. Check the complete letter before using this.',
        'The reply did not communicate the period for an appeal or the particulars of the appellate authority, as section 7(8) requires.',
        false,
      )
  }
  if (second && !c.orderDate && outer && clock > outer)
    point(
      'undecided',
      'Section 19(6)',
      'No first appeal order is recorded after the 45-day outer limit.',
      `I have received no order on my first appeal. I calculate that the 45-day outer limit in section 19(6) ended on ${fmt(outer)}.`,
    )
  return points
}
export const personalChange = {
  text: 'Section 8(1)(j) changed in November 2025. The earlier public-interest test inside that clause is no longer there. Section 8(2) is a separate provision. Check the current position before filing.',
  url: amendment,
}
