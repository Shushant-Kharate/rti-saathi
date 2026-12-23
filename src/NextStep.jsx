import React, { useEffect, useState } from 'react'
import { Btn, Next, Notice } from './ui'
import { agentPayload, askAgent, ruleStep, steps } from './agent'
import { sensitive } from './core'
export default function NextStep({ c, now, apiKey, model, settings, allowAI, setAllowAI, onStep }) {
  const allowed = steps(c, now)
  const data = agentPayload(c, allowed)
  const [answer, setAnswer] = useState(null),
    [preview, setPreview] = useState(false)
  const useAI = allowAI && !!apiKey
  const blocked = useAI && sensitive(data)
  const ask = useAI && allowed.length > 1 && !blocked
  // Each change to the case is a new event. An answer about an earlier state is ignored.
  const current = answer?.data === data ? answer : null
  useEffect(() => {
    if (!ask) return
    const stop = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const step = await askAgent(c, allowed, apiKey, model, stop.signal)
        if (!stop.signal.aborted) setAnswer({ data, step })
      } catch {
        if (!stop.signal.aborted) setAnswer({ data, failed: true })
      }
    }, 600)
    return () => {
      clearTimeout(timer)
      stop.abort()
    }
  }, [data, ask, apiKey, model])
  if (!allowed.length) return null
  const waiting = ask && !current
  const step = (ask && current?.step) || ruleStep(allowed)
  const others = allowed.filter((s) => s.id !== step.id)
  const how = waiting
    ? 'Gemini is choosing from the allowed steps. The rule-based choice is shown until it answers.'
    : step.by === 'Gemini'
      ? 'Chosen by Gemini from the steps this app allows. You decide.'
      : current?.failed
        ? 'Gemini gave no usable answer, so fixed rules chose this step.'
        : blocked
          ? 'Possible identity number found. Nothing was sent, so fixed rules chose this step.'
          : useAI
            ? 'Only one step is allowed now, so no AI was used.'
            : 'Chosen by fixed rules. No AI was used.'
  return (
    <section className="sheet nextStep" aria-label="Suggested next step">
      <small>Suggested next step</small>
      <h2>{step.label}</h2>
      <p>{step.why}</p>
      {step.evidence && <blockquote>{step.evidence}</blockquote>}
      <div className="buttons">
        <Next onClick={() => onStep(step, step)}>Do this step</Next>
      </div>
      <small role="status">{how}</small>
      {others.length > 0 && (
        <details>
          <summary>Choose a different step ({others.length})</summary>
          <div className="review">
            {others.map((s) => (
              <button key={s.id} onClick={() => onStep(s, step)}>
                {s.label}
              </button>
            ))}
          </div>
        </details>
      )}
      {useAI ? (
        <button className="back" onClick={() => setAllowAI(false)}>
          Stop using Gemini for next steps
        </button>
      ) : allowed.length < 2 ? null : (
        <button
          className="back"
          onClick={() => (apiKey ? setPreview(!preview) : settings())}
          aria-expanded={apiKey ? preview : undefined}
        >
          Let Gemini suggest next steps
        </button>
      )}
      {preview && !useAI && allowed.length > 1 && (
        <>
          <Notice>
            Gemini will receive the summary below now, and an updated one after each change to this
            case. It stops when you turn it off or edit the reply. Your notes, name and address are
            not included. Check the reply passages for private details first.
          </Notice>
          <pre>{data}</pre>
          <Btn
            disabled={sensitive(data)}
            onClick={() => {
              setPreview(false)
              setAllowAI(true)
            }}
          >
            Allow for this case
          </Btn>
        </>
      )}
    </section>
  )
}
