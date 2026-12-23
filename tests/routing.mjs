import { route } from '../src/directory.js'
const cases = [
  ['My Central Railway pension has stopped', 'Central Railway'],
  ['My UAN has two employers', 'Employees Provident Fund Organisation'],
  ['My speed post delivery report is missing', 'Department of Posts'],
  ['NEET answer key corrections', 'National Testing Agency'],
  ['CBSE marks verification', 'Central Board of Secondary Education'],
  ['My NPS transactions', 'National Pension System Trust'],
  ['AICTE approval letter', 'All India Council for Technical Education (AICTE)'],
  ['Payment at a national highway toll plaza', 'National Highways Authority of India (NHAI)'],
  ['My ESIC hospital file', 'Employees State Insurance Corporation'],
  ['Details of my CPAO payment', 'Central Pension Accounting Office'],
  ['Potholes near Vashi', 'Navi Mumbai Municipal Corporation'],
  ['Ration card rejection Maharashtra', 'Food, Civil Supplies and Consumer Protection Department'],
  ['Pune municipal water bill', 'Pune Municipal Corporation'],
  ['Sanitation work in Panvel', 'Panvel Municipal Corporation'],
  ['Thane city streetlight funds', 'Thane Municipal Corporation'],
  ['Nagpur city tax records', 'Nagpur Municipal Corporation'],
  ['My Maharashtra tribal scholarship', 'Tribal Development Department'],
  ['State highway tender', 'Public Works Department'],
  ['Housing scheme selection list', 'Housing Department'],
  ['Maharashtra school admission register', 'School Education Department'],
  ['My laptop stopped', null],
  ['My private restaurant bill', null],
  ['My Western Railway pension and EPFO dues', 'Western Railway'],
  ['Theatre seat refund', null],
  ['Who took this decision?', null],
  ['वाशी मधील रस्त्याची दुरुस्ती', 'Navi Mumbai Municipal Corporation'],
  ['मेरे राशन कार्ड का विवरण', 'Food, Civil Supplies and Consumer Protection Department'],
  ['मध्य रेल की पेंशन', 'Central Railway'],
  ['माझी शिष्यवृत्ती महाराष्ट्र समाज कल्याण', 'Social Justice and Special Assistance Department'],
  ['डाक वितरण का रिकॉर्ड', 'Department of Posts'],
]
let one = 0,
  three = 0,
  unknown = 0
for (const [text, expected] of cases) {
  const ranked = route(text).map((o) => o.name)
  if (expected === null) {
    unknown += !ranked.length
    continue
  }
  one += ranked[0] === expected
  three += ranked.includes(expected)
  if (ranked[0] !== expected) console.log(text, expected, ranked)
}
console.log({ one, three, known: 26, unknown, outOf: 4 })
