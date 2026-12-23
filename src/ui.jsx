import React, { useState } from 'react'
import { ArrowRight, Copy, Printer, ArrowUpRight, Check } from 'lucide-react'
export function Btn({ children, onClick, disabled, plain = false, ...props }) {
  return (
    <button
      className={plain ? 'btn plain' : 'btn'}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  )
}
export function Next({ children, ...props }) {
  return (
    <Btn {...props}>
      {children} <ArrowRight size={19} />
    </Btn>
  )
}
export function Link({ url, children }) {
  return (
    <a target="_blank" rel="noopener noreferrer" href={url}>
      {children} <ArrowUpRight size={15} />
    </a>
  )
}
export function Field({ label, value, onChange, options, multi = false, ...attrs }) {
  const [draft, setDraft] = useState(null)
  if (attrs.type === 'date')
    return (
      <label className="field">
        <span>{label}</span>
        <input
          {...attrs}
          value={draft ?? value ?? ''}
          onChange={(e) => {
            setDraft(e.target.value)
            onChange(e.target.value)
          }}
          onBlur={() => setDraft(null)}
        />
      </label>
    )
  const Tag = options ? 'select' : multi ? 'textarea' : 'input'
  return (
    <label className="field">
      <span>{label}</span>
      <Tag value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...attrs}>
        {options
          ? options.map((o) => (
              <option key={o.value ?? o} value={o.value ?? o}>
                {o.label ?? o}
              </option>
            ))
          : undefined}
      </Tag>
    </label>
  )
}
export function Tick({ children, checked, onChange }) {
  return (
    <label className="tick">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}
export function download(body, name, type = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export function Paper({ text, enabled = true, children }) {
  const [copy, set] = useState('')
  return (
    <>
      <article className={enabled ? 'letter' : 'letter locked'}>{text}</article>
      {children}
      <div className="buttons">
        <Btn disabled={!enabled} onClick={() => window.print()}>
          <Printer /> Print / Save PDF
        </Btn>
        <Btn
          plain
          disabled={!enabled}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              set('Copied')
            } catch {
              set('Select text to copy')
            }
          }}
        >
          {copy === 'Copied' ? <Check /> : <Copy />}
          {copy || 'Copy'}
        </Btn>
        <Btn plain disabled={!enabled} onClick={() => download(text, 'RTI-letter.txt')}>
          Save text
        </Btn>
      </div>
    </>
  )
}
export function Notice({ children }) {
  return (
    <div role="status" className="notice">
      {children}
    </div>
  )
}
export const locales = {
  en: [
    'New request',
    'My cases',
    'Guide',
    'What do you want to know?',
    'Describe the problem in your own words. We’ll help you ask for the right records and track the reply.',
    'Your request',
    'For example, my pension stopped in July and I haven’t been told why…',
    'Saved only on this device',
    'Plan my request',
    'Try an example',
    'Your request plan',
    'Review the draft',
    'Track this request',
    'Review the reply',
    'First appeal',
    'Second appeal',
  ],
  hi: [
    'नया आवेदन',
    'मेरे मामले',
    'मार्गदर्शिका',
    'आप क्या जानना चाहते हैं?',
    'अपनी समस्या अपने शब्दों में लिखें। हम सही रिकॉर्ड माँगने और जवाब का ध्यान रखने में मदद करेंगे।',
    'आपका अनुरोध',
    'उदाहरण के लिए, जुलाई से मेरी पेंशन बंद है…',
    'केवल इस डिवाइस पर सहेजा गया',
    'आवेदन तैयार करें',
    'एक उदाहरण देखें',
    'आवेदन की योजना',
    'मसौदा जाँचें',
    'आवेदन की स्थिति',
    'जवाब जाँचें',
    'पहली अपील',
    'दूसरी अपील',
  ],
  mr: [
    'नवीन अर्ज',
    'माझी प्रकरणे',
    'मार्गदर्शक',
    'तुम्हाला काय जाणून घ्यायचे आहे?',
    'तुमची समस्या तुमच्या शब्दांत लिहा. योग्य नोंदी मागण्यासाठी आणि उत्तराचा मागोवा घेण्यासाठी आम्ही मदत करू.',
    'तुमची विनंती',
    'उदाहरणार्थ, जुलैपासून माझे पेन्शन बंद झाले आहे…',
    'फक्त या डिव्हाइसवर जतन केले',
    'अर्ज तयार करा',
    'उदाहरण पाहा',
    'अर्जाची योजना',
    'मसुदा तपासा',
    'अर्जाची स्थिती',
    'उत्तर तपासा',
    'प्रथम अपील',
    'द्वितीय अपील',
  ],
}
