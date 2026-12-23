import React, { useState, useEffect, useRef } from 'react'
import { ArrowLeft, ArrowRight, CalendarPlus, Check, ChevronRight } from 'lucide-react'
import { Next, Field, Link, Btn, Paper, Tick, Notice, download } from './ui'
import NextStep from './NextStep'
import { entry, sharedRows, withLog } from './agent'
import { appeal, issue, packet } from './appeals'
import { lawChecked, legalPoints, letterDate, exemptions, outstanding, personalChange } from './law'
import {
  act,
  cic,
  claims,
  deadlines,
  reviewTiming,
  fmt,
  add,
  ics,
  match,
  guided,
  today,
  payload,
  sensitive,
  valid,
  asksReceipt,
  needsNote,
  needsPassage,
  outcomes,
  raised,
  unfinished,
} from './core'
const afterLabels = {
  Missing: 'Still outstanding',
  Partly: 'Partly received',
  Received: 'Received',
}
export default function Workflow(props) {
  const { c, update, input, apiKey, model, settings, allowAI, setAllowAI } = props
  const [mode, setMode] = useState(''),
    [hint, H] = useState(''),
    [busy, B] = useState(false),
    [index, I] = useState(0)
  const alive = useRef(true)
  useEffect(
    () => () => {
      alive.current = false
    },
    [],
  )
  const [correction, C] = useState(c.receipt)
  const [now, N] = useState(Date.now())
  useEffect(() => {
    let timer = setInterval(() => N(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  const clock = c.demo ? c.clock : today()
  const dates = deadlines(c)
  const waitingFee = c.noticeType === 'Fee requested' && !c.feeSent
  const transfer = !!(c.transferOffice?.trim() || c.transferDate)
  const { response, pause, appeal: limit, decision, outer, second, early } = dates
  const urgent = c.mode === 'urgent'
  const dueTime = urgent && response ? Date.parse(response + 'T' + c.time + ':00+05:30') : 0
  const overdue = !waitingFee && response && (urgent && !c.demo ? now >= dueTime : clock > response)
  const nextStage = c.first ? 'second' : 'first'
  const canSecond = c.orderDate || clock > outer
  const reset = {
    approvalText: null,
    approved: false,
    checks: [],
    preview: false,
    delay: '',
    delay2: '',
  }
  const revise = (patch) =>
    update({ ...reset, rows: [], points: {}, interest: '', rev: c.rev + 1, ...patch })
  const say = (text, by = 'You') => entry(by, text, clock)
  const goTo = (id) =>
    setTimeout(() => {
      const el = document.getElementById(id)
      el?.scrollIntoView({ block: 'start' })
      el?.focus({ preventScroll: true })
    }, 0)
  const saveNotice = (kind, ...log) =>
    revise({
      stage: 'track',
      noticeType: kind,
      notices: [...(c.notices || []), { kind, date: c.replyDate, text: c.reply }],
      replyDate: '',
      reply: '',
      deliveryNote: '',
      ...(kind === 'Transferred' ? { transferOffice: 'Office to be confirmed' } : {}),
      ...withLog(c, ...log, say('Saved the reply as an interim notice: ' + kind + '.')),
    })
  // The applicant pressed a button. Opening a step never records a decision for them.
  function takeStep(step, suggested) {
    const by = suggested.by === 'Gemini' ? 'Gemini' : 'Rules'
    const log = [
      say('Suggested: ' + suggested.label + '. ' + suggested.why, by),
      say((step.id === suggested.id ? 'Accepted: ' : 'Chose instead: ') + step.label + '.'),
    ]
    const kind = step.id.split(':')[0]
    if (kind === 'record_fee') return saveNotice('Fee requested', ...log)
    if (kind === 'record_transfer') return saveNotice('Transferred', ...log)
    const stage = {
      open_reply: 'reply',
      appeal_no_reply: 'first',
      prepare_second: 'second',
      timeline: 'track',
      draft_appeal: 'first',
      close_case: 'closed',
    }[kind]
    if (stage)
      return update({
        ...(['first', 'second'].includes(stage) ? reset : {}),
        ...(kind === 'appeal_no_reply' ? { noReply: true } : {}),
        ...(stage === 'closed' ? { prior: c.stage } : {}),
        stage,
        ...withLog(c, ...log),
      })
    update(withLog(c, ...log))
    if (step.item) I(c.rows.findIndex((r) => r.id === step.item))
    goTo(
      {
        fee_dates: 'fee-dates',
        transfer_dates: 'transfer-dates',
        describe_order: 'appeal-order',
        record_order: 'appeal-order',
        check_whole: 'whole-reply',
      }[kind] || 'record-check',
    )
  }
  const nextStep = (
    <NextStep
      {...{ c, apiKey, model, settings, allowAI, setAllowAI }}
      onStep={takeStep}
      now={{ overdue, canSecond, transfer, pause, waitingFee }}
    />
  )
  function dateField(k, label, min = c.receipt, max = clock, extra = {}) {
    return (
      <Field
        type="date"
        value={c[k]}
        label={label}
        min={min}
        max={max}
        onChange={(v) => {
          if (v && (!valid(v) || v < min || v > max)) {
            H('Date must be between ' + fmt(min) + ' and ' + fmt(max) + '.')
            update({ ...(extra.approved ? {} : reset), [k]: '', ...extra })
            return
          }
          H('')
          update({ ...(extra.approved ? {} : reset), [k]: v, ...extra })
        }}
      />
    )
  }
  function reminder(date, label, time) {
    if (!date) return null
    return (
      <div className="deadline">
        <span>{label}</span>
        <b>
          {fmt(date)} {time && time + ' IST'}
        </b>
        <button
          aria-label={'Calendar reminder for ' + label}
          title="Save calendar reminder"
          onClick={() =>
            download(ics(date, label, c.id, time), 'RTI-reminder.ics', 'text/calendar')
          }
        >
          <CalendarPlus />
        </button>
      </div>
    )
  }
  const trace = (
    <details>
      <summary>Case record and decision notes</summary>
      <p>
        Filed with {c.office} · {c.ref} · received {fmt(c.receipt)}. {c.mode} handling.{' '}
        {c.demo ? 'Fictional clock.' : ''}
      </p>
      <p>
        Planner used an editable template. You confirmed the authority. Date calculations use rules.
      </p>
      {c.replyDate && (
        <>
          <p>Reply received {fmt(c.replyDate)}</p>
          <blockquote>{c.reply}</blockquote>
        </>
      )}
      {c.notices?.map((x, i) => (
        <blockquote key={i}>
          {fmt(x.date)} · {x.kind} · {x.text}
        </blockquote>
      ))}
      {c.deliveryNote && <p>Later receipt · {c.deliveryNote}</p>}
      {c.rows.map((r) => (
        <p key={r.id}>
          <b>
            {r.id}. {r.name}
          </b>
          <br />
          Office: {r.claim}
          {r.quote && ' · “' + r.quote + '”'} ({r.source === 'Applicant' ? 'set by you' : r.source})
          <br />
          You: {outcomes[r.status]}
          {r.note && ' · ' + r.note}
          {r.after && ' · After first appeal: ' + afterLabels[r.after]}
        </p>
      ))}
      {c.log?.length > 0 && (
        <details>
          <summary>Step history ({c.log.length})</summary>
          <ol className="log">
            {c.log.map((x, i) => (
              <li key={i}>
                <b>{x.by}</b> · {fmt(x.date)} · {x.text}
              </li>
            ))}
          </ol>
        </details>
      )}
      <details>
        <summary>Filed application</summary>
        <pre>{c.filed}</pre>
        <Btn plain onClick={() => download(c.filed, 'Filed-application.txt')}>
          Save filed copy
        </Btn>
      </details>
      {c.firstText && (
        <details>
          <summary>First appeal as filed</summary>
          <pre>{c.firstText}</pre>
        </details>
      )}
      {c.secondText && (
        <details>
          <summary>Second appeal as filed</summary>
          <pre>{c.secondText}</pre>
        </details>
      )}
    </details>
  )
  const back = (stage = 'track', text = 'Case timeline') => (
    <button className="back" onClick={() => update({ stage, approved: false })}>
      <ArrowLeft />
      {text}
    </button>
  )
  const error = hint && <Notice>{hint}</Notice>
  const close = (
    <button className="back" onClick={() => update({ stage: 'closed', prior: c.stage })}>
      Close this case
    </button>
  )
  const clockControl = c.demo && (
    <div className="demo">
      Demo · {fmt(clock)}{' '}
      <button onClick={() => update({ clock: add(clock, 1), approved: false })}>+1 day</button>
      <button onClick={() => update({ clock: add(clock, c.first ? 46 : 31), approved: false })}>
        +{c.first ? 46 : 31} days
      </button>
    </div>
  )
  if (c.stage === 'closed')
    return (
      <section className="sheet">
        {trace}
        <Btn onClick={() => update({ stage: c.prior })}>Reopen case</Btn>
      </section>
    )
  if (c.stage === 'track')
    return (
      <>
        {clockControl}
        {nextStep}
        <section className="sheet">
          <h2>
            {c.secondFiled
              ? 'Second appeal recorded'
              : c.first
                ? 'Awaiting the first appeal outcome'
                : c.replyDate
                  ? 'Reply received'
                  : pause
                    ? 'Fee notice recorded'
                    : overdue
                      ? 'Reply date passed'
                      : 'Waiting for a reply'}
          </h2>
          <p>
            Received {fmt(c.receipt)} · {c.ref}
          </p>
          {!c.first ? (
            <>
              <details>
                <summary>Correct receipt details</summary>
                <Field
                  type="date"
                  label="Corrected receipt date"
                  min={c.date}
                  max={clock}
                  value={correction}
                  onChange={C}
                />
                <Btn
                  plain
                  disabled={
                    !valid(correction) ||
                    correction < c.date ||
                    correction > clock ||
                    !![c.replyDate, c.feeSent, c.transferDate].find((v) => v && v < correction)
                  }
                  onClick={() => {
                    update({ ...reset, receipt: correction, firstDate: '', firstReceived: '' })
                    H('Receipt updated. Replace any previously saved calendar reminders.')
                  }}
                >
                  Recalculate dates
                </Btn>
                <small>
                  Use a date between application and first response. Replace earlier calendar events
                  yourself.
                </small>
              </details>
              {!transfer && !waitingFee && (
                <>
                  {reminder(response, 'Response estimate', urgent ? c.time : null)}
                  {reminder(limit, 'First appeal estimate')}
                  {c.replyDate && response && c.replyDate > response && (
                    <Notice>
                      Late reply. Also check the earlier non-response date of{' '}
                      {fmt(add(response, 30))}. Review section 7(6) before paying copying charges.
                    </Notice>
                  )}
                </>
              )}
              {waitingFee && (
                <Notice>
                  Enter the dispatch date below before relying on estimates. Only ordinary requests
                  support fee adjustments.{' '}
                  <button className="back" onClick={() => update({ noticeType: '', ...reset })}>
                    Dismiss and check dates manually
                  </button>
                </Notice>
              )}
              <p>
                {pause
                  ? 'Ordinary clock paused. Record payment to recalculate.'
                  : (urgent
                      ? '48 hours'
                      : c.mode === 'third'
                        ? '40 days'
                        : c.mode === 'assistant'
                          ? '30 + 5 days'
                          : '30 days') +
                    ' from receipt' +
                    (c.paid ? ' with a fee interval excluded' : '') +
                    '. Review appeal timing within 30 days of the response deadline or receipt of a decision. For late replies check both dates.'}{' '}
                <Link url={act}>RTI Act sections 5, 7, 11, 19</Link>
              </p>
              {(!c.replyDate || c.rows.some((r) => r.claim === 'Transferred')) && (
                <details
                  id="transfer-dates"
                  tabIndex={-1}
                  open={!!c.transferDate || c.noticeType === 'Transferred'}
                >
                  <summary>Transferred to another office</summary>
                  {input('transferOffice', 'Receiving office')}
                  {dateField('transferDate', 'New office receipt (if known)', c.receipt, clock)}
                  <p>
                    Keep the original dates for reference. Confirm any revised dates with the
                    receiving office. Do not treat a transfer as a missing reply.
                  </p>
                </details>
              )}
              {transfer && (
                <Notice>
                  Transfer to {c.transferOffice || 'an unconfirmed office'}. Original calendar
                  estimates may no longer apply. Check timing manually.
                </Notice>
              )}
              {c.mode === 'normal' &&
                (!c.replyDate || c.feeSent || c.rows.some((r) => r.claim === 'Fee requested')) && (
                  <details
                    id="fee-dates"
                    tabIndex={-1}
                    open={!!c.feeSent || c.noticeType === 'Fee requested'}
                  >
                    <summary>Additional fee notice</summary>
                    <div className="grid">
                      {dateField(
                        'feeSent',
                        'Notice dispatched',
                        c.receipt,
                        [clock, add(c.receipt, 30)].sort()[0],
                        { paid: '' },
                      )}
                      {c.feeSent && dateField('paid', 'Paid on', c.feeSent)}
                    </div>
                    <small>
                      Use for a single ordinary additional fee notice only. For disputed fees seek
                      guidance.
                    </small>
                  </details>
                )}
              {error}
              <div className="buttons">
                <Next onClick={() => update({ stage: 'reply' })}>
                  {c.replyDate ? 'Review or update reply' : 'I received a reply'}
                </Next>
                {overdue && !c.replyDate && !transfer && (
                  <Btn plain onClick={() => update({ ...reset, stage: 'first', noReply: true })}>
                    No reply · First appeal
                  </Btn>
                )}
                {!waitingFee &&
                  !transfer &&
                  !pause &&
                  c.replyDate &&
                  c.reply.trim() &&
                  !sensitive(c.reply) &&
                  c.rows.length > 0 &&
                  !c.rows.some((r) => unfinished(r) || needsPassage(r, c.reply)) &&
                  c.rows.some(raised) && (
                    <Btn plain onClick={() => update({ stage: 'first' })}>
                      Resume first appeal
                    </Btn>
                  )}
              </div>
              {c.demo && !overdue && <small>Use +31 days to try the no-reply path.</small>}
            </>
          ) : c.secondFiled ? (
            <p>
              Filed {fmt(c.secondFiled)}. Keep a copy of the submission and check the commission for
              updates.
            </p>
          ) : (
            <>
              <p>
                First appeal filed {fmt(c.first)} · received {fmt(c.firstReceived || c.first)}
              </p>
              {!c.orderDate && (
                <>
                  {reminder(decision, 'Ordinary decision estimate')}
                  {reminder(outer, 'Extended decision estimate')}
                  <p>
                    Extension to 45 days requires recorded reasons. Check the authority’s notice.
                  </p>
                </>
              )}
              {reminder(early, 'Early review reminder')}
              {reminder(second, 'Second appeal estimate')}
              {!c.orderDate && early && (
                <small>
                  Early planning reminder · {fmt(early)}. This is not a filing deadline.
                </small>
              )}
              <p>
                {c.level === 'Central' ? (
                  <Link url={cic}>CIC guidance on second appeals</Link>
                ) : (
                  'Check Maharashtra commission procedures before relying on these dates.'
                )}
              </p>
              <div id="appeal-order" tabIndex={-1}>
                {dateField(
                  'orderDate',
                  'First appeal decision received (leave empty if none)',
                  c.firstReceived || c.first,
                  clock,
                  { order: '', secondGrounds: '' },
                )}
                {c.orderDate && input('order', 'What did the authority decide?', { multi: true })}
              </div>
              {input('later', 'Later records received or other updates', {
                multi: true,
                onChange: (v) => update({ later: v, secondGrounds: '', ...reset }),
              })}
              {error}
              {canSecond ? (
                <Next
                  disabled={!!c.orderDate && !c.order?.trim()}
                  onClick={() => update({ stage: 'second' })}
                >
                  Prepare second appeal
                </Next>
              ) : (
                <Notice>
                  No order yet? Review the next step after {fmt(outer)}. Check local procedures.
                </Notice>
              )}
            </>
          )}
        </section>
        {trace}
        {close}
      </>
    )
  if (c.stage === 'reply') {
    const validInput =
      valid(c.replyDate) &&
      c.replyDate >= c.receipt &&
      c.replyDate <= clock &&
      !!c.reply.trim() &&
      !sensitive(c.reply)
    const row = c.rows[index] || c.rows[0]
    const setRow = (r, p, ...log) =>
      update({
        ...reset,
        rows: c.rows.map((x) => (x === r ? { ...x, ...p } : x)),
        rev: c.rev + 1,
        ...(log.length ? withLog(c, ...log) : {}),
      })
    const decide = (status) => {
      setRow(
        row,
        { status, note: status === row.status ? row.note : '' },
        say(`Item ${row.id}: ${outcomes[status]}. Office statement: ${row.claim}.`),
      )
      if (['Received', 'LeftOut'].includes(status)) {
        const next = c.rows.findIndex((x) => x !== row && x.status === 'Review')
        if (next !== -1) I(next)
      }
    }
    const shared = sharedRows(c.rows)
    const undecided = shared.filter((r) => r.status === 'Review')
    const decideAll = (status) =>
      update({
        ...reset,
        rows: c.rows.map((x) => (undecided.includes(x) ? { ...x, status, note: '' } : x)),
        rev: c.rev + 1,
        ...withLog(
          c,
          say(
            `Items ${undecided.map((r) => r.id).join(', ')}: ${outcomes[status]}. The same sentence answers each one.`,
          ),
        ),
      })
    const run = async (ai) => {
      B(true)
      H('')
      I(0)
      setMode('')
      let rows
      try {
        rows = ai ? await match(c, apiKey, model) : guided(c.items, c.reply)
      } catch {
        H('Model result unavailable or unsupported. Guided mode is active. Check each match.')
        rows = guided(c.items, c.reply)
      }
      if (!alive.current) return
      B(false)
      revise({
        rows,
        noReply: false,
        ...withLog(
          c,
          say(
            'Compared the reply with your request.',
            rows[0]?.source === 'Gemini' ? 'Gemini' : 'Rules',
          ),
        ),
      })
    }
    const pending = c.rows.filter((r) => unfinished(r) || needsPassage(r, c.reply))
    const included = c.rows.some(raised)
    return (
      <>
        {!busy && back()}
        <section className="sheet">
          <h2>What did the office say?</h2>
          <fieldset disabled={busy}>
            {c.demo && (
              <button
                className="back"
                onClick={() => {
                  setAllowAI(false)
                  revise({
                    reply: [
                      'No withholding order was issued. File notings enclosed. Your representation is under process.',
                      'Work order enclosed. Inspection reports will follow.',
                      'Application is pending. No objections were issued.',
                    ][c.sample || 0],
                    replyDate: clock,
                  })
                  H('')
                }}
              >
                Use partial sample reply <ChevronRight />
              </button>
            )}
            {c.demo && (
              <button
                className="back"
                onClick={() => {
                  setAllowAI(false)
                  revise({
                    reply:
                      'The information sought is exempt from disclosure under section 8(1)(j).',
                    replyDate: clock,
                  })
                  H('')
                }}
              >
                Use full refusal sample <ChevronRight />
              </button>
            )}
            {dateField('replyDate', 'Date received', c.receipt, clock)}
            {input('reply', 'Paste the reply without identity numbers', {
              multi: true,
              rows: 5,
              maxLength: 16000,
              onChange: (v) => {
                setAllowAI(false)
                revise({ reply: v })
                H('')
                setMode('')
              },
            })}
            {sensitive(c.reply) && (
              <Notice>Remove possible identity numbers before reviewing.</Notice>
            )}
            {c.rev > 0 && !row && (
              <Notice>
                Earlier assessments and drafts are out of date. Match the revised reply again.
              </Notice>
            )}
            {!row && (
              <div className="buttons">
                <Next disabled={!validInput} onClick={() => run(false)}>
                  Review in guided mode
                </Next>
                <Btn
                  plain
                  disabled={!validInput}
                  onClick={() => (apiKey ? setMode('preview') : settings())}
                >
                  {apiKey ? 'Preview Gemini input' : 'Set up Gemini'}
                </Btn>
              </div>
            )}
            {mode === 'preview' && (
              <>
                <Notice>
                  Review names, email addresses, phone numbers and private records. Redact them
                  before sharing.
                </Notice>
                <pre>{payload(c)}</pre>
                <p>
                  Send only these case details to Google Gemini? Remove identifying information
                  first.
                </p>
                <Btn disabled={!validInput || sensitive(payload(c))} onClick={() => run(true)}>
                  Send to Gemini
                </Btn>
              </>
            )}
          </fieldset>
          {busy && <Notice>Matching the reply…</Notice>}
          {error}
        </section>
        {!busy && nextStep}
        {shared.length > 1 && (
          <section className="sheet" id="whole-reply" tabIndex={-1}>
            <h2>One answer for the whole request</h2>
            <blockquote>{shared[0].quote}</blockquote>
            {undecided.length > 1 ? (
              <>
                <p>
                  {shared[0].claim === 'Refused'
                    ? `This looks like a refusal of ${undecided.length} items together. Read the full letter. Does the sentence cover each item you asked for?`
                    : `The office says it enclosed ${undecided.length} items together. What reached you?`}
                </p>
                <div className="buttons">
                  {shared[0].claim === 'Refused' ? (
                    <Btn onClick={() => decideAll('Raise')}>
                      Yes, challenge all {undecided.length}
                    </Btn>
                  ) : (
                    <>
                      <Btn plain onClick={() => decideAll('Received')}>
                        All {undecided.length} arrived in full
                      </Btn>
                      <Btn plain onClick={() => decideAll('Missing')}>
                        None of them arrived
                      </Btn>
                    </>
                  )}
                  <Btn plain onClick={() => goTo('record-check')}>
                    Check one by one
                  </Btn>
                </div>
              </>
            ) : (
              <p>You can still change any item below.</p>
            )}
          </section>
        )}
        {c.rows.length > 0 && (
          <details>
            <summary>Received more documents?</summary>
            <p>
              Keep the original reply. Record what arrived separately, then reassess the affected
              points. This clears previous approvals.
            </p>
            {input('deliveryNote', 'Later receipt · date and documents', {
              multi: true,
              onChange: (v) =>
                update({
                  ...reset,
                  deliveryNote: v,
                  rows: c.rows.map((r) => ({ ...r, status: 'Review', note: '' })),
                  rev: c.rev + 1,
                  ...(c.rows.some((r) => r.status !== 'Review')
                    ? withLog(c, say('Recorded a later delivery. Every item needs a fresh check.'))
                    : {}),
                }),
            })}
          </details>
        )}
        {row && (
          <section className="sheet">
            {(c.rows.some((r) => ['Transferred', 'Fee requested'].includes(r.claim)) ||
              /transfer|additional fee|copying charges|deposit/i.test(c.reply)) && (
              <Notice>
                Is this only an interim notice? Save it separately and enter its dates on the
                timeline.
                <div className="buttons">
                  {['Fee requested', 'Transferred'].map((kind) => (
                    <Btn plain key={kind} onClick={() => saveNotice(kind)}>
                      {kind}
                    </Btn>
                  ))}
                </div>
              </Notice>
            )}
            <h2 id="record-check" tabIndex={-1}>
              Check each record
            </h2>
            <p>
              {row.source} suggestions · {pending.length} to review. Select an item to correct it.
            </p>
            <div className="review">
              {c.rows.map((r, i) => (
                <button key={r.id} className={r === row ? 'selected' : ''} onClick={() => I(i)}>
                  {r.id} · {outcomes[r.status]}
                </button>
              ))}
            </div>
            <h3>
              {row.id}. {row.name}
            </h3>
            {row.quote && <blockquote>{row.quote}</blockquote>}
            <small>
              Filed request {row.item} · {c.items[row.item - 1]}
            </small>
            <Field
              label="Office statement"
              options={claims}
              value={row.claim}
              onChange={(claim) =>
                setRow(row, {
                  claim,
                  quote: claim === 'Not mentioned' ? '' : row.quote,
                  whole: false,
                  status: 'Review',
                  note: '',
                  source: 'Applicant',
                })
              }
            />
            {row.claim === 'Unclear' && !row.quote && (
              <Notice>
                No reliable match. Paste the relevant passage, or confirm that the reply says
                nothing about this point.{' '}
                <button
                  className="back"
                  onClick={() =>
                    setRow(row, { claim: 'Not mentioned', status: 'Review', source: 'Applicant' })
                  }
                >
                  Confirm not mentioned
                </button>
              </Notice>
            )}
            {row.claim !== 'Not mentioned' && (
              <Field
                multi
                label="Exact passage from the reply"
                value={row.quote}
                onChange={(quote) =>
                  setRow(row, {
                    quote,
                    whole: false,
                    status: 'Review',
                    note: '',
                    source: 'Applicant',
                  })
                }
              />
            )}
            {row.claim === 'Fee requested' && (
              <Notice>
                Record the dispatch date from the notice to adjust the clock. If this is only a fee
                notice, use the interim notice action above.
              </Notice>
            )}
            {row.claim === 'Transferred' && (
              <Notice>
                Record the new office and receipt in the timeline. Verify which authority is
                responsible before drafting.
              </Notice>
            )}
            {row.claim !== 'Not mentioned' &&
            (!row.quote.trim() || !c.reply.includes(row.quote)) ? (
              <Notice>Paste an exact passage or choose “Not mentioned”.</Notice>
            ) : (
              <>
                <h3>
                  {row.claim === 'Enclosed'
                    ? 'The office says this was enclosed. Did you actually receive it?'
                    : row.claim === 'Promised'
                      ? 'The office promised this record. Has it arrived?'
                      : row.claim === 'No record stated'
                        ? 'The office says no record exists. Do you want to question this?'
                        : row.claim === 'Transferred' || row.claim === 'Fee requested'
                          ? 'Check the new office or fee notice before continuing.'
                          : 'How should this point be handled?'}
                </h3>
                <div className="buttons">
                  {(asksReceipt(row)
                    ? [
                        ['Received', 'Yes, received'],
                        ['Partly', 'Partly received'],
                        ['Missing', 'Not received'],
                        ['LeftOut', 'Leave out'],
                        ['Review', 'Unsure'],
                      ]
                    : [
                        ['Raise', 'Raise this point'],
                        ['LeftOut', 'Leave out'],
                        ['Review', 'Unsure'],
                      ]
                  ).map(([status, label]) => (
                    <Btn
                      key={status}
                      plain={row.status !== status || status === 'Review'}
                      aria-pressed={row.status === status}
                      onClick={() => decide(status)}
                    >
                      {label}
                    </Btn>
                  ))}
                </div>
                {raised(row) && (
                  <>
                    <Field
                      label={
                        needsNote(row)
                          ? row.status === 'Partly'
                            ? 'What is missing? Use your own words.'
                            : 'What is still outstanding? Use your own words.'
                          : 'Add details in your own words (optional)'
                      }
                      multi
                      value={row.note}
                      onChange={(note) => setRow(row, { note })}
                    />
                    {sensitive(row.note) ? (
                      <Notice>Remove identity numbers.</Notice>
                    ) : (
                      !unfinished(row) && (
                        <>
                          <small>This will appear in your appeal</small>
                          <blockquote>{issue(row)}</blockquote>
                        </>
                      )
                    )}
                  </>
                )}
              </>
            )}
            {transfer || pause || waitingFee ? (
              <Notice>
                Resolve the transfer or additional fee dates on the case timeline before drafting.
                For transferred cases, check local requirements and start a separate case for the
                receiving office.
              </Notice>
            ) : pending.length > 0 ? (
              <button className="back" onClick={() => I(c.rows.indexOf(pending[0]))}>
                Review outstanding point {pending[0].id} <ArrowRight />
              </button>
            ) : included ? (
              <Next disabled={!validInput} onClick={() => update({ stage: 'first', ...reset })}>
                Prepare first appeal
              </Next>
            ) : (
              <>
                <Notice>No points selected for appeal.</Notice>
                {close}
              </>
            )}
          </section>
        )}
      </>
    )
  }
  const isSecond = nextStage === 'second'
  const { warn, afterEstimate: late } = reviewTiming(c, isSecond, clock)
  const body = appeal(c, isSecond)
  const list = packet(c, isSecond)
  const points = legalPoints(c, isSecond, letterDate(c, today()))
  const refusal = c.rows
    .filter((r) => r.claim === 'Refused')
    .map((r) => r.quote)
    .join(' ')
  const personal =
    points.some((p) => p.id === 'interest') &&
    exemptions(refusal + ' ' + c.reply).includes('8(1)(j)')
  const carried = isSecond && c.replyDate ? outstanding(c, false) : []
  const approved = c.approved && c.approvalText === body
  const ready =
    list.every((v) => c.checks.includes(v)) &&
    (isSecond
      ? c.commission?.trim() && c.secondGrounds?.trim() && c.secondRelief?.trim()
      : c.faa?.trim() && c.relief?.trim()) &&
    carried.every((r) => r.after) &&
    (!late || (isSecond ? c.delay2 : c.delay)?.trim()) &&
    !sensitive(body)
  const min = isSecond
    ? c.orderDate || add(outer, 1)
    : c.replyDate || (urgent ? response : add(response, 1))
  const filing = isSecond ? 'secondDate' : 'firstDate'
  const filingValid = valid(c[filing]) && c[filing] >= min && c[filing] <= clock
  function edit(k, label, multi = false) {
    return input(k, label, { multi, onChange: (v) => update({ [k]: v, approved: false }) })
  }
  return (
    <>
      {back()}
      {clockControl}
      <section className="sheet">
        <h2>Review the grounds</h2>
        {!isSecond && c.replyDate && back('reply', 'Correct the reply assessment')}
        {!isSecond && !c.replyDate && (
          <Notice>
            No reply recorded. If anything has arrived, return to the timeline before proceeding.
          </Notice>
        )}
        {isSecond && (
          <>
            <details>
              <summary>Previous appeal and updates</summary>
              <pre>{c.firstText}</pre>
              <p>
                {c.order || 'No decision recorded.'} {c.later}
              </p>
            </details>
            {carried.length > 0 && (
              <>
                <h3>What has changed since the first appeal?</h3>
                {carried.map((r) => (
                  <Field
                    key={r.id}
                    label={`Item ${r.id} · ${r.name}`}
                    value={r.after || ''}
                    options={[
                      { value: '', label: 'Choose one' },
                      ...Object.entries(afterLabels).map(([value, label]) => ({ value, label })),
                    ]}
                    onChange={(after) =>
                      update({
                        rows: c.rows.map((x) => (x === r ? { ...x, after } : x)),
                        approved: false,
                        ...withLog(
                          c,
                          say(
                            `Item ${r.id} after the first appeal: ${afterLabels[after] || 'not decided'}.`,
                          ),
                        ),
                      })
                    }
                  />
                ))}
              </>
            )}
            {edit('commission', 'Commission address and contact')}
            {edit('secondGrounds', 'Which points remain unresolved after the first appeal?', true)}
          </>
        )}
        {!isSecond && edit('faa', 'First Appellate Authority · designation and postal address')}
        {edit(isSecond ? 'secondRelief' : 'relief', 'What are you asking for?', true)}
        {warn && (
          <>
            <Notice>
              {late
                ? 'The filing estimate has passed. Check whether you need to explain a delay.'
                : 'The early review date has passed. Verify the actual filing deadline with the commission. This reminder does not establish a delay.'}
            </Notice>
            {edit(
              isSecond ? 'delay2' : 'delay',
              late ? 'Explanation for any delay' : 'Explanation for any delay (if applicable)',
              true,
            )}
          </>
        )}
        {points.length > 0 && (
          <>
            <h3>Legal points that fit your case</h3>
            <p>
              These come from fixed rules and the facts you recorded, not from AI. Remove any that
              do not fit. Wording checked {lawChecked} against the <Link url={act}>RTI Act</Link>
            </p>
            {points.map((p) => (
              <Tick
                key={p.id}
                checked={p.on}
                onChange={(v) => update({ points: { ...c.points, [p.id]: v }, approved: false })}
              >
                <b>{p.basis}</b> · {p.why}
                <small className="pointText">{p.text}</small>
              </Tick>
            ))}
            {personal && (
              <Notice>
                {personalChange.text} <Link url={personalChange.url}>About the change</Link>
              </Notice>
            )}
            {points.some((p) => p.id === 'interest' && p.on) &&
              edit('interest', 'Why does disclosure help the public? (optional)', true)}
          </>
        )}
        <h3>Prepare your enclosures</h3>
        <p>
          Confirm the documents you have assembled. Sign and verify your copies. Nothing is attached
          automatically.
        </p>
        {list.map((x) => (
          <Tick
            key={x}
            checked={c.checks.includes(x)}
            onChange={(v) =>
              update({
                checks: v ? [...c.checks, x] : c.checks.filter((y) => y !== x),
                approved: false,
              })
            }
          >
            {x}
          </Tick>
        ))}
      </section>
      <Paper text={body} enabled={!!ready && approved}>
        {sensitive(body) && <Notice>Remove possible Aadhaar or PAN numbers.</Notice>}
        {ready ? (
          <Tick
            checked={approved}
            onChange={(v) => update({ approved: v, approvalText: v ? body : null })}
          >
            I checked the facts, dates, documents and destination.
          </Tick>
        ) : (
          <Notice>Complete the fields and enclosure list before approving this draft.</Notice>
        )}
      </Paper>
      {!isSecond && c.replyDate && (
        <details>
          <summary>Check sources for this draft</summary>
          {c.rows.filter(raised).map((r) => (
            <details key={r.id}>
              <summary>
                Item {r.id} · {r.name}
              </summary>
              <p>Filed wording · {c.items[r.item - 1]}</p>
              <blockquote>{r.quote || 'Applicant confirmed no matching passage.'}</blockquote>
              <p>
                You · {outcomes[r.status]}
                {r.note && ' · ' + r.note}
              </p>
            </details>
          ))}
        </details>
      )}
      {ready && approved && (
        <section className="sheet">
          <h2>After filing separately</h2>
          {dateField(
            filing,
            'Filing date',
            min,
            clock,
            isSecond ? { approved: true } : { firstReceived: '', approved: true },
          )}
          {!isSecond &&
            filingValid &&
            dateField('firstReceived', 'First appeal received by authority', c.firstDate, clock, {
              approved: true,
            })}
          {error}
          <Next
            disabled={!filingValid || (!isSecond && !c.firstReceived)}
            onClick={() =>
              update(
                isSecond
                  ? {
                      stage: 'track',
                      secondFiled: c.secondDate,
                      secondText: body,
                      ...reset,
                      ...withLog(c, say('Recorded the second appeal you filed.')),
                    }
                  : {
                      stage: 'track',
                      first: c.firstDate,
                      firstText: body,
                      ...reset,
                      ...withLog(c, say('Recorded the first appeal you filed.')),
                    },
              )
            }
          >
            Record filed appeal
          </Next>
        </section>
      )}
      {trace}
    </>
  )
}
