import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Languages,
  ChevronDown,
  Settings,
  Coins,
  GraduationCap,
  ArrowUpRight,
  LockKeyhole,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Plus,
  Download,
  X,
} from 'lucide-react'
import { Field, Next, Btn, Link, Paper, Tick, Notice, locales, download } from './ui'
import { samples, offices, plan, route, sources, portals } from './directory'
import { act, cic, letter, today, check, warnings, sensitive, migrate } from './core'
import Workflow from './Workflow'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource-variable/source-serif-4/index.css'
import './style.css'
const storage = 'rti.saathi.cases.v1'
function read() {
  try {
    const a = JSON.parse(localStorage.getItem(storage) || '[]')
    return Array.isArray(a) ? a.map(migrate) : []
  } catch {
    return []
  }
}
const titles = { plan: 10, draft: 11, track: 12, reply: 13, first: 14, second: 15, closed: 1 }
const road = (
  <svg viewBox="0 0 32 26" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M2 25 11 2M30 25 21 2M16 2v4m0 4v5m0 4v6" />
  </svg>
)
function App() {
  const [cases, setCases] = useState(read),
    [active, setActive] = useState(null),
    [view, V] = useState('home'),
    [error, E] = useState('')
  const [lang, L] = useState('en'),
    [text, T] = useState(() => {
      try {
        return sessionStorage.getItem('intake') || ''
      } catch {
        return ''
      }
    }),
    [sample, S] = useState(-1),
    [msg, M] = useState('')
  const [key, K] = useState(''),
    [model, G] = useState('gemini-3.5-flash-lite'),
    [modal, D] = useState(''),
    [aiCase, A] = useState('')
  const t = locales[lang],
    dialog = useRef(),
    entry = useRef()
  const c = cases.find((x) => x.id === active)
  function save(next) {
    setCases(next)
    try {
      localStorage.setItem(storage, JSON.stringify(next))
      E('')
    } catch {
      E('Storage unavailable. Changes are in memory only. Save a copy before leaving.')
    }
  }
  function go(v) {
    V(v)
    M('')
    window.scrollTo(0, 0)
  }
  function update(p) {
    const n = { ...c, ...p, updated: Date.now() }
    save([n, ...cases.filter((x) => x.id !== active)])
    if (p.stage && c.stage !== p.stage) go('case')
  }
  useEffect(() => {
    try {
      if (text && !sensitive(text) && sample === -1) sessionStorage.setItem('intake', text)
      else sessionStorage.removeItem('intake')
    } catch {}
  }, [text, sample])
  function start() {
    const s = text.trim()
    if (s.length < 5 || !/\p{L}/u.test(s))
      return M('Please describe a specific issue in a few words.')
    if (sensitive(s))
      return M(
        'Remove any Aadhaar or PAN number before continuing. For a 12-digit pension reference use PPO followed by the number without spaces.',
      )
    const demo = sample >= 0 && s === samples[sample][2]
    const n = {
      id: crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),
      updated: Date.now(),
      stage: 'plan',
      text: s,
      subject: demo ? samples[sample][3] : '',
      period: demo ? samples[sample][4] : '',
      demo,
      sample,
      items: plan(s),
      office: '',
      level: 'Central',
      fee: 'Online payment',
      mode: 'normal',
      reason: '',
      date: today(),
      applicant: demo ? 'Asha Patil (fictional)' : '',
      address: demo ? '12 Sample Road, Vashi, Navi Mumbai (demo)' : '',
      citizen: demo,
      reply: '',
      rows: [],
      rev: 0,
      log: [],
      points: {},
      checks: [],
      relief:
        'Please review the outstanding points and provide the requested records to the extent available.',
      secondRelief:
        'Please review my appeal and direct disclosure of the outstanding records as appropriate.',
    }
    save([n, ...cases])
    setActive(n.id)
    T('')
    S(-1)
    go('case')
  }
  useEffect(() => {
    if (modal) dialog.current.showModal()
    else dialog.current.close()
  }, [modal])
  useEffect(() => {
    const sync = (e) => {
      if (e.key === storage) {
        setCases(read())
        go('cases')
        E('Cases changed in another tab. Reopen the latest copy.')
      }
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  const home = view === 'home'
  const input = (k, label, attrs = {}) => (
    <Field label={label} value={c[k]} onChange={(v) => update({ [k]: v })} {...attrs} />
  )
  const tick = (k, label) => (
    <Tick checked={c[k]} onChange={(v) => update({ [k]: v })}>
      {label}
    </Tick>
  )
  return (
    <>
      <header>
        <div className="bar">
          <button className="logo" onClick={() => go('home')}>
            <img src="./bird.svg" alt="" />
            RTI Saathi
          </button>
          <nav>
            {['home', 'cases', 'guide'].map((v, i) => (
              <button
                key={v}
                className={view === v || (v === 'cases' && view === 'case') ? 'active' : ''}
                onClick={() => go(v)}
              >
                {t[i]}
              </button>
            ))}
          </nav>
          <div className="tools">
            <label className="language">
              <Languages />
              <select aria-label="Language" value={lang} onChange={(e) => L(e.target.value)}>
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="mr">मराठी</option>
              </select>
              <ChevronDown size={16} />
            </label>
            <button aria-label="Settings" onClick={() => D('Settings')}>
              <Settings />
            </button>
          </div>
        </div>
      </header>
      <main className={home ? 'home' : 'inner'}>
        {error && <Notice>{error}</Notice>}
        {home ? (
          <>
            <section className="intro">
              <div>
                <h1>{t[3]}</h1>
                <p>{t[4]}</p>
              </div>
              <img src="./stamp.webp" alt="" />
            </section>
            <section className="sheet compose">
              <label htmlFor="request">{t[5]}</label>
              <textarea
                id="request"
                ref={entry}
                maxLength={2000}
                placeholder={t[6]}
                value={text}
                onChange={(e) => {
                  T(e.target.value)
                  M('')
                  S(-1)
                }}
              />
              <div className="counter">{text.length.toLocaleString('en-IN')} / 2,000</div>
              {msg && <Notice>{msg}</Notice>}
              {lang !== 'en' && (
                <p>
                  {lang === 'hi' ? 'आगे के फ़ॉर्म और पत्र अंग्रेज़ी में हैं।' : 'पुढील फॉर्म आणि पत्रे इंग्रजीत आहेत.'}
                </p>
              )}
              <div className="composebar">
                <span>
                  <LockKeyhole size={18} />
                  {sample >= 0 ? 'Fictional example · Edit for a new case' : t[7]}
                </span>
                <Next onClick={start}>{t[8]}</Next>
              </div>
            </section>
            <section className="examples">
              <h2>{t[9]}</h2>
              {samples.map(([name, desc, example], i) => (
                <button
                  className="row"
                  key={name}
                  onClick={() => {
                    T(example)
                    S(i)
                    M('')
                    entry.current.focus()
                  }}
                >
                  {[<Coins />, road, <GraduationCap />][i]}
                  <b>{name}</b>
                  <span>{desc}</span>
                  <ArrowUpRight />
                </button>
              ))}
            </section>
          </>
        ) : view === 'cases' ? (
          <>
            <div className="heading">
              <h1>{t[1]}</h1>
              <Btn onClick={() => go('home')}>
                <Plus />
                {t[0]}
              </Btn>
            </div>
            <p>Stored in this browser. Clearing site data removes your cases.</p>
            {!cases.length ? (
              <div className="sheet">
                <h2>No saved cases yet</h2>
                <p>Plan a request or try a fictional example to start.</p>
              </div>
            ) : (
              cases.map((x) => (
                <div key={x.id} className="caseRow">
                  <button
                    onClick={() => {
                      setActive(x.id)
                      go('case')
                    }}
                  >
                    <b>
                      {x.demo ? 'Demo · ' : ''}
                      {x.subject || x.text.slice(0, 90)}
                    </b>
                    <small>
                      {x.stage === 'closed' ? 'Closed' : t[titles[x.stage]]} ·{' '}
                      {new Date(x.updated).toLocaleDateString('en-IN')}
                    </small>
                  </button>
                  <button
                    aria-label="Export case"
                    onClick={() =>
                      download(JSON.stringify(x, null, 2), 'RTI-case.json', 'application/json')
                    }
                  >
                    <Download />
                  </button>
                  <button
                    aria-label="Delete case"
                    onClick={() => {
                      if (confirm('Delete this case from this browser?'))
                        save(cases.filter((y) => x !== y))
                    }}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))
            )}
          </>
        ) : view === 'guide' ? (
          <Guide />
        ) : (
          c && (
            <>
              <div className="heading">
                <button className="back" onClick={() => go('cases')}>
                  <ArrowLeft /> {t[1]}
                </button>
                <span>{c.demo ? 'Fictional example · Demo dates' : 'Private to this browser'}</span>
              </div>
              <div className="caseTitle">
                <div>
                  <h1>{c.stage === 'closed' ? 'Case closed' : t[titles[c.stage]]}</h1>
                  <p>{c.stage === 'plan' ? c.text : c.subject + ' · ' + c.office}</p>
                </div>
                <img src="./stamp.webp" alt="" />
              </div>
              {c.stage !== 'closed' && (
                <ol className="stages">
                  {['Request', 'Letter', 'Track', 'First appeal', 'Second appeal'].map((s, i) => {
                    const current =
                      c.stage === 'plan'
                        ? 0
                        : c.stage === 'draft'
                          ? 1
                          : c.stage === 'second' || c.secondFiled
                            ? 4
                            : c.stage === 'first' || c.first
                              ? 3
                              : 2
                    return (
                      <li
                        aria-current={i === current ? 'step' : undefined}
                        className={i <= current ? 'reached' : ''}
                        key={s}
                      >
                        {i + 1} <span>{s}</span>
                      </li>
                    )
                  })}
                </ol>
              )}
              {c.stage === 'plan' ? (
                <Plan {...{ c, input, tick, update, t }} />
              ) : c.stage === 'draft' ? (
                <Draft {...{ c, update, t, input }} />
              ) : (
                <Workflow
                  key={c.id + c.stage}
                  {...{ c, input, tick, update, t, model }}
                  apiKey={key}
                  settings={() => D('Settings')}
                  allowAI={aiCase === c.id}
                  setAllowAI={(v) => A(v ? c.id : '')}
                />
              )}
            </>
          )
        )}
      </main>
      <footer>
        <span>Independent drafting tool &nbsp;·&nbsp; Not a government portal</span>
        <button onClick={() => D('Privacy')}>Privacy policy</button>
      </footer>
      <dialog ref={dialog} onCancel={() => D('')}>
        <div className="heading">
          <h2>{modal}</h2>
          <button aria-label="Close" onClick={() => D('')}>
            <X />
          </button>
        </div>
        {modal === 'Settings' ? (
          <>
            <p>
              Guided mode works without a key. For optional reply matching and next-step
              suggestions, enter your own Gemini key. It stays in memory until refreshed or
              forgotten.
            </p>
            <p>
              Use a restricted API key. Check{' '}
              <Link url="https://ai.google.dev/gemini-api/docs/models">available models</Link> and
              your quota before sending. Your key is never saved with cases.
            </p>
            <Field
              type="password"
              autoComplete="off"
              label="Gemini API key"
              value={key}
              onChange={K}
            />
            <Field label="Model ID" value={model} onChange={G} />
            <div className="buttons">
              <Btn onClick={() => D('')}>Done</Btn>
              <Btn plain onClick={() => K('')}>
                Forget key
              </Btn>
            </div>
            <hr />
            <button
              className="danger"
              onClick={() => {
                if (confirm('Permanently delete all local cases?')) {
                  save([])
                  D('')
                  go('home')
                  T('')
                  S(-1)
                }
              }}
            >
              Delete all cases
            </button>
          </>
        ) : (
          <>
            <p>
              Plans and replies are stored unencrypted in this browser on this device. Anyone using
              this browser profile can see them. Avoid personal identifiers and delete cases on
              shared devices.
            </p>
            <p>
              Only if you choose Gemini and confirm the preview will the listed case details go to
              Google. If you allow next-step suggestions, an updated summary goes after each change
              until you turn them off or edit the reply. Check its{' '}
              <Link url="https://ai.google.dev/gemini-api/terms">data terms</Link> first. No
              analytics, accounts or automatic filing.
            </p>
            <p>
              Delete local cases in Settings. Exports, calendar events and printed copies are
              separate.
            </p>
          </>
        )}
      </dialog>
    </>
  )
}
function Plan({ c, input, tick, update, t }) {
  const matches = route(c.text),
    errors = check(c)
  const select = (office, level) => update({ office, level, confirmed: false })
  const [manual, setManual] = useState(!!c.office && !offices.some((o) => o.name === c.office))
  return (
    <>
      <section className="sheet">
        <h2>1. Define the records</h2>
        <p>
          Keep a single subject. Check every suggestion against your situation. Remove anything you
          did not ask for.
        </p>
        <div className="grid">
          {input('subject', 'Subject or reference', {
            placeholder: 'Scheme, location or file reference',
          })}
          {input('period', 'Period covered', { placeholder: 'e.g. July to October 2026' })}
        </div>
        {c.items.map((v, i) => (
          <div className="item" key={i}>
            <b>{i + 1}.</b>
            <textarea
              aria-label={'Record ' + (i + 1)}
              rows={2}
              value={v}
              onChange={(e) =>
                update({ items: c.items.map((x, j) => (i === j ? e.target.value : x)) })
              }
            />
            <button
              aria-label={'Remove record ' + (i + 1)}
              disabled={c.items.length === 1}
              onClick={() => update({ items: c.items.filter((_, j) => j !== i) })}
            >
              <X />
            </button>
          </div>
        ))}
        <button
          className="back"
          disabled={c.items.length >= 12}
          onClick={() => update({ items: [...c.items, ''] })}
        >
          <Plus />
          Add a record
        </button>
      </section>
      <section className="sheet">
        <h2>2. Who holds the records?</h2>
        {/road|रस्त|सड़क|pothole/i.test(c.text) && (
          <Notice>
            Who maintains this road? Check the work sign or tender. A city road, state highway and
            national highway may have different record holders.
          </Notice>
        )}
        {/pension|पेंशन|निवृत्तिवेतन/i.test(c.text) && (
          <Notice>
            Check which office issued the pension order. A bank that pays the pension may not hold
            the decision.
          </Notice>
        )}
        <p>
          {matches.length
            ? 'Based on words in your request. Verify the office before continuing.'
            : 'No clear match. Check the official lists or enter a record holder manually.'}
        </p>
        {matches.map((o) => (
          <button
            key={o.name}
            className={'choice ' + (c.office === o.name ? 'selected' : '')}
            onClick={() => {
              select(o.name, o.level)
              setManual(false)
            }}
          >
            <b>{o.name}</b>
            <small>
              {o.level} · matched “{o.hits.join('”, “')}”
            </small>
          </button>
        ))}
        <Field
          label="All offices"
          value={manual ? 'custom' : c.office}
          options={[
            { label: 'Choose an office', value: '' },
            ...offices.map((o) => o.name),
            { value: 'custom', label: 'Enter manually…' },
          ]}
          onChange={(v) => {
            setManual(v === 'custom')
            select(v === 'custom' ? '' : v, offices.find((o) => o.name === v)?.level || 'Central')
          }}
        />
        {manual && (
          <div className="grid">
            <Field label="Public authority" value={c.office} onChange={(v) => select(v, c.level)} />
            <Field
              label="Jurisdiction"
              value={c.level}
              options={Object.keys(portals)}
              onChange={(v) => select(c.office, v)}
            />
          </div>
        )}
        <p>
          Official lists · <Link url={sources.Central}>Central</Link> &nbsp;{' '}
          <Link url={sources.Maharashtra}>Maharashtra</Link>
        </p>
        {tick(
          'confirmed',
          'I checked that this office holds the records and the jurisdiction is correct.',
        )}
      </section>
      <section className="sheet">
        <h2>3. Applicant details</h2>
        <div className="grid">
          {input('applicant', 'Full name')}
          {input('address', 'Postal address', { multi: true, rows: 2 })}
          {input('fee', 'Fee method', { options: ['Online payment', 'Postal payment', 'BPL'] })}
          {input('mode', 'Receipt route or special handling', {
            options: [
              { value: 'normal', label: 'Ordinary request' },
              { value: 'assistant', label: 'Through Assistant PIO' },
              { value: 'third', label: 'Third party formally consulted' },
              { value: 'urgent', label: 'Life or liberty' },
            ],
          })}
        </div>
        {c.mode === 'urgent' && input('reason', 'Facts supporting urgency', { multi: true })}
        {c.fee === 'BPL' && tick('proof', 'I will attach my BPL certificate.')}
        {tick('citizen', 'I am an Indian citizen.')}
        <p>
          {c.level === 'Central'
            ? 'Central application fee ₹10 unless exempt.'
            : 'Check current state fees and forms with the authority before filing.'}{' '}
          <Link url={portals[c.level]}>Official portal</Link>
        </p>
        {warnings(c.text + ' ' + c.items.join(' ')).map((x) => (
          <Notice key={x}>{x}</Notice>
        ))}
        {errors.length > 0 && <Notice>{errors.join(' ')}</Notice>}
        <Next disabled={!!errors.length} onClick={() => update({ stage: 'draft', date: today() })}>
          {t[11]}
        </Next>
      </section>
    </>
  )
}
function Draft({ c, update, t, input }) {
  const body = letter(c)
  return (
    <>
      <button className="back" onClick={() => update({ stage: 'plan' })}>
        <ArrowLeft />
        Edit plan
      </button>
      {body.length > 3000 && (
        <Notice>Over 3,000 characters. Shorten the request or attach a PDF where permitted.</Notice>
      )}
      {body.split(/\s+/).length > 500 && (
        <Notice>Consider shortening the request to 500 words.</Notice>
      )}
      <Paper text={body} />
      <section className="sheet">
        <h2>Record a filing</h2>
        {c.demo && (
          <Notice>
            Fictional example. Do not submit this letter. Start a new request to enter real details.
          </Notice>
        )}
        <p>
          Review, sign and submit separately via the{' '}
          <Link url={portals[c.level]}>official portal</Link> or by post. For mail, use the delivery
          date, not the posting date. This app never submits a request.
        </p>
        {c.demo && (
          <Btn
            plain
            onClick={() =>
              update({ ref: 'DEMO-104', receipt: c.date, clock: c.date, time: '10:00' })
            }
          >
            Use sample receipt
          </Btn>
        )}
        <div className="grid">
          {input('ref', 'Receipt / tracking reference')}
          {input('receipt', 'Received by office (IST)', {
            type: 'date',
            min: c.date,
            max: today(),
          })}
          {c.mode === 'urgent' && input('time', 'Receipt time (IST)', { type: 'time' })}
        </div>
        {sensitive(c.ref) && (
          <Notice>Use a short tracking reference without identity numbers.</Notice>
        )}
        {c.mode === 'urgent' &&
          c.receipt === today() &&
          c.time &&
          Date.parse(c.receipt + 'T' + c.time + ':00+05:30') > Date.now() &&
          !c.demo && <Notice>Receipt time cannot be in the future.</Notice>}
        {c.receipt && c.receipt < c.date && (
          <Notice>Receipt cannot predate this application.</Notice>
        )}
        <Next
          disabled={
            !c.ref?.trim() ||
            sensitive(c.ref) ||
            !c.receipt ||
            c.receipt < c.date ||
            c.receipt > today() ||
            (c.mode === 'urgent' &&
              (!c.time ||
                (!c.demo && Date.parse(c.receipt + 'T' + c.time + ':00+05:30') > Date.now())))
          }
          onClick={() => update({ stage: 'track', filed: body, clock: c.receipt })}
        >
          {t[12]}
        </Next>
      </section>
    </>
  )
}
function Guide() {
  return (
    <>
      <h1>How to use RTI Saathi</h1>
      <section className="sheet">
        <h2>Ask for records</h2>
        <p>
          Describe one issue and a time period. Name the scheme, road or office. Ask for records
          that already exist. Leave out identity numbers. The planner uses templates. Check
          suggestions and verify the office in the official directory.
        </p>
        <h2>File it yourself</h2>
        <p>
          Check current forms, fees, exemptions and submission rules. Save the letter as a PDF using
          Print. File through the appropriate channel and keep proof of delivery.
        </p>
        <h2>Follow the case</h2>
        <p>
          Log delivery, add calendar reminders and paste the reply. The app suggests one next step
          at a time and you decide. For each record, say whether it arrived in full, in part or not
          at all. Only raise points you want to challenge. You can record a first appeal and prepare
          a second appeal packet. A refusal, transfer or fee notice may need different handling.
        </p>
        <h2>Try the sample</h2>
        <p>
          Choose Pension stopped, plan the request, select the office and confirm. Review the draft,
          use the sample receipt and open the tracker. Advance the demo clock, or try the partial
          reply and full refusal samples.
        </p>
        <h2>Sources and limits</h2>
        <p>
          Estimates are planning aids, not legal advice. Verify current amendments, holidays and
          special procedures independently. The app covers routine central and Maharashtra cases. It
          does not calculate complex transfers, overlapping exceptions or state-specific appeal
          deadlines.
        </p>
        <p>
          <Link url={act}>RTI Act · original text sections 5–7, 11, 19</Link>
        </p>
        <p>
          <Link url={cic}>Central Information Commission · second appeals</Link>
        </p>
        <p>
          <Link url={sources.Central}>Central directory</Link> ·{' '}
          <Link url={sources.Maharashtra}>Maharashtra directory</Link>
        </p>
        <small>
          Directory names checked 19 December 2026. Matching keywords are suggestions. Verify the
          office and address before sending.
        </small>
      </section>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
if (import.meta.env.PROD && location.protocol !== 'file:' && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js')
