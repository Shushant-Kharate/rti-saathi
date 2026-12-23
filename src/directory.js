export const portals = {
  Central: 'https://rtionline.gov.in/',
  Maharashtra: 'https://rtionline.maharashtra.gov.in/',
}
export const sources = {
  Central: portals.Central + 'request/allpa.php',
  Maharashtra: portals.Maharashtra + 'organizationChart.php',
}
// Names checked against the two portal lists on 19 Dec 2026. Tags are suggestions.
const central = [
  [
    'Central Pension Accounting Office',
    'cpao|civil pension|central government pension|pension|पेंशन|निवृत्तिवेतन',
  ],
  ['Central Railway', 'central railway|मध्य रेल|railway pension|railway|रेलवे|रेल्वे'],
  ['Western Railway', 'western railway|पश्चिम रेल|railway pension|railway|रेलवे|रेल्वे'],
  [
    'Employees Provident Fund Organisation',
    'epfo|pf|provident fund|uan|eps pension|भविष्य निधि|भविष्य निर्वाह',
  ],
  ['Employees State Insurance Corporation', 'esic|esi hospital|employees state insurance'],
  ['National Pension System Trust', 'nps|national pension system|pran'],
  ['Pension Fund Regulatory and Development Authority', 'pfrda|pension fund'],
  ['Department of Posts', 'speed post|india post|post office|postal|डाक|टपाल'],
  ['University Grants Commission (UGC)', 'ugc|fellowship|scholarship|छात्रवृत्ति|शिष्यवृत्ती'],
  [
    'All India Council for Technical Education (AICTE)',
    'aicte|technical college|pragati scholarship',
  ],
  ['National Testing Agency', 'jee|neet|cuet|nta|ugc net'],
  ['Central Board of Secondary Education', 'cbse|ctet'],
  ['Unique Identification Authority of India', 'uidai|aadhaar|आधार'],
  [
    'National Highways Authority of India (NHAI)',
    'national highway|nhai|toll plaza|राष्ट्रीय महामार्ग|राष्ट्रीय राजमार्ग',
  ],
  ['Central Pollution Control Board, Delhi', 'cpcb|central pollution|air quality'],
  ['Indian Council of Medical Research', 'icmr|medical research'],
  ['Food Corporation of India', 'fci|food corporation|foodgrain storage'],
]
const state = [
  ['Navi Mumbai Municipal Corporation', 'nmmc|navi mumbai|vashi|नवी मुंबई|वाशी'],
  ['Thane Municipal Corporation', 'thane city|thane municipal|ठाणे महानगरपालिका'],
  ['Pune Municipal Corporation', 'pune municipal|pmc|pune city|पुणे शहर'],
  ['Nagpur Municipal Corporation', 'nagpur municipal|nagpur city|नागपूर'],
  ['Panvel Municipal Corporation', 'panvel|पनवेल'],
  ['Nashik Municipal Corporation', 'nashik city|nashik municipal|नाशिक'],
  ['Public Works Department', 'pwd|state highway|road repair|road|pothole|सड़क|रस्ता|रस्त्य|खड्डे'],
  ['Agriculture Department', 'agriculture|farm subsidy|शेती|कृषि'],
  [
    'Social Justice and Special Assistance Department',
    'social justice|mahadbt|scholarship|शिष्यवृत्ती|छात्रवृत्ति',
  ],
  [
    'Higher and Technical Education Department',
    'technical education|higher education|college scholarship|mahadbt|scholarship|शिष्यवृत्ती|छात्रवृत्ति',
  ],
  ['School Education Department', 'school education|school admission|शाळा|स्कूल'],
  ['Food, Civil Supplies and Consumer Protection Department', 'ration|pds|राशन|रेशन|शिधापत्रिका'],
  ['Housing Department', 'housing department|housing scheme|गृहनिर्माण'],
  ['Rural Development Department', 'gram panchayat|rural development|ग्रामपंचायत|ग्राम पंचायत'],
  ['Public Health Department', 'public health|district hospital|जिला अस्पताल|जिल्हा रुग्णालय'],
  ['Water Resources Department', 'irrigation|dam project|जलसंपदा'],
  ['Water Supply and Sanitation Department', 'water supply|drinking water|पाणीपुरवठा|जल आपूर्ति'],
  ['Women and Child Development Department', 'anganwadi|आंगनवाड़ी|अंगणवाडी'],
  ['Tribal Development Department', 'tribal development|tribal scholarship|आदिवासी'],
]
export const offices = [...central, ...state].map(([name, keys], i) => ({
  name,
  keys: keys.split('|'),
  level: i < central.length ? 'Central' : 'Maharashtra',
}))
export function route(raw) {
  const s = raw.toLowerCase().replace(/\s+/g, ' ')
  return offices
    .map((o) => {
      let hits = o.keys.filter((k) =>
        /^[a-z]/.test(k) ? new RegExp('\\b' + k + 's?\\b').test(s) : s.includes(k),
      )
      let score = hits.reduce(
        (a, k) =>
          Math.max(a, k.length + (k === 'mahadbt' || k === 'nmmc' || k === 'cpao' ? 18 : 0)),
        0,
      )
      if (o.level === 'Maharashtra' && /maharashtra|महाराष्ट्र/.test(s) && score) score += 6
      if (s.includes(o.name.toLowerCase())) {
        score += 100
        hits = [o.name]
      }
      return { ...o, hits, score }
    })
    .filter((o) => o.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}
export const samples = [
  [
    'Pension stopped',
    'Find the order and correspondence behind a stopped pension.',
    'My Central Railway pension stopped in July 2026. What happened to my representation dated 12 August 2026?',
    'Central Railway pension',
    'July 2026 to the application date',
  ],
  [
    'Road repairs',
    'Check the work order, cost and progress of a local repair.',
    'Who repaired the road outside Vashi station in Navi Mumbai in September 2026? How much was spent?',
    'Road outside Vashi station, Navi Mumbai',
    'September 2026',
  ],
  [
    'Scholarship delayed',
    'Trace a scholarship application and any recorded objections.',
    'My Maharashtra MahaDBT scholarship for 2025–26 has not arrived. Where is my application stuck?',
    'MahaDBT scholarship application',
    'Academic year 2025–26',
  ],
]
export function plan(text) {
  if (/\brations?\b|राशन|रेशन|शिधापत्रिका/i.test(text))
    return [
      'Copy of the recorded status of my ration card application and any deficiency notice.',
      'Copies of orders approving or rejecting the application.',
      'Date-wise movement of the application between offices.',
    ]
  if (/provident fund|epfo|\buan\b|\bpf\b|भविष्य निधि/i.test(text))
    return [
      'Statement of contributions and credits recorded for my account during this period.',
      'Copies of recorded objections or discrepancies relating to my claim, if any.',
      'Date-wise status and disposal order for my claim.',
    ]
  if (/speed post|india post|post office|postal|डाक|टपाल/i.test(text))
    return [
      'Date-wise dispatch, transit and delivery entries for the article.',
      'Copy of the delivery acknowledgement or return record, if any.',
    ]
  if (/exam|cbse|neet|परीक्षा/i.test(text))
    return [
      'Copy of the applicable evaluation or review procedure.',
      'Copy of the recorded decision and file entries concerning my result or review request.',
    ]
  if (/pension|पेंशन|पेन्शन|निवृत्तिवेतन/i.test(text))
    return [
      'Certified copy of the order, if any, stopping or withholding payment.',
      'Certified copies of the file notings and correspondence on this matter.',
      'Names and designations of officers who handled the file, with receipt and forwarding dates.',
      ...(/representation|निवेदन/i.test(text)
        ? [
            'Date-wise action taken on my representation' +
              (text.match(/dated \d{1,2} [a-z]+ \d{4}/i)
                ? ' ' + text.match(/dated \d{1,2} [a-z]+ \d{4}/i)[0]
                : '') +
              ', as recorded in the file.',
          ]
        : []),
    ]
  if (/road|pothole|सड़क|रस्त|खड्डे/i.test(text))
    return [
      'Copy of the sanctioned estimate, work order and recorded completion date.',
      'Copies of measurement book entries and inspection reports for this work.',
      'Copies of bills and payment records for the contractor.',
    ]
  if (/scholarship|छात्रवृत्ति|शिष्यवृत्ती/i.test(text))
    return [
      'Date-wise movement and current recorded status of my application.',
      'Copies of objections, approval or rejection orders, if any.',
      'Copy of the disbursement record for my application, if available.',
    ]
  return [
    'Copies of the orders, circulars or decisions on the subject, if held.',
    'Copies of the relevant file notings and correspondence.',
    'Date-wise record of action taken on the matter.',
  ]
}
