// Run from the project root: node tests/set5.test.mjs  (needs npm install)
import fs from 'node:fs'
import { isDeepStrictEqual } from 'node:util'
import ts from 'typescript'

// Turns a project .ts file into a module that Node can import
const load = async (file, replace = {}) => {
  let js = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText
  for (const [from, to] of Object.entries(replace)) js = js.replace(`'${from}'`, `'${to}'`)
  return 'data:text/javascript;base64,' + Buffer.from(js).toString('base64')
}
const stub = (code) => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')

// Stub database: 3 successful and 1 failed pickup = 75% reliability
const db = stub(`const data = ['PICKED_UP','PICKED_UP','PICKED_UP','FAILED']
  .map((status) => ({ status: 'ACCEPTED', pickups: [{ status }] }))
export const createAdminClient = () => ({ from: () => ({ select: () => ({ eq: async () => ({ data }) }) }) })`)
const notify = stub('export const sendNotification = async () => {}')
const reliability = await load('lib/analytics/reliability.ts', { '@/lib/supabase/admin': db })

const { parsePoint, calculateHaversineDistance: distance, evaluateNgoEligibility: evaluate } = await import(
  await load('lib/matching/matching.service.ts', {
    '@/lib/supabase/admin': db,
    '@/lib/notifications/notification.service': notify,
    '@/lib/analytics/reliability': reliability,
  })
)

const mumbai = 'POINT(72.8777 19.0760)'
const pune = 'POINT(73.8567 18.5204)'
const between = (a, b) => {
  const p = parsePoint(a), q = parsePoint(b)
  return distance(p.lat, p.lng, q.lat, q.lng)
}
const donation = { pickup_location: mumbai, meals_estimate: 50, consume_before: new Date(Date.now() + 10 * 3600e3).toISOString() }
const ngo = (location) => ({ id: 'ngo-1', location, verification_status: 'VERIFIED', operating_radius_km: 30, capacity_meals: 100 })

const near = await evaluate(ngo('POINT(72.8777 19.1760)'), donation)
const far = await evaluate(ngo(pune), donation)

const cases = [
  ['TC01', 'Unit', parsePoint(mumbai), { lat: 19.076, lng: 72.8777 }],
  ['TC02', 'Unit', parsePoint(null), null],
  ['TC03', 'Unit', parsePoint('0101000020E6100000000000000000F03F0000000000000040'), { lat: 2, lng: 1 }],
  ['TC04', 'Unit', distance(19.076, 72.8777, 19.076, 72.8777), 0],
  ['TC05', 'Unit', distance(0, 0, 1, 0), 111.2],
  ['TC06', 'Integration', between(mumbai, pune), 120.2],
  ['TC07', 'Integration', { eligible: near.eligible, distanceKm: near.distanceKm, travelTimeMinutes: near.travelTimeMinutes, score: near.score },
    { eligible: true, distanceKm: 11.1, travelTimeMinutes: 57, score: 79 }],
  ['TC08', 'Integration', { eligible: far.eligible, score: far.score, reason: far.reason },
    { eligible: false, score: 0, reason: 'Outside NGO operating radius (120.2 km > 30 km)' }],
]

let passed = 0
for (const [id, type, actual, expected] of cases) {
  const ok = isDeepStrictEqual(actual, expected)
  if (ok) passed++
  console.log(id, type, ok ? 'PASS' : 'FAIL', 'actual:', JSON.stringify(actual))
}
console.log(`Total: ${cases.length} Passed: ${passed} Failed: ${cases.length - passed}`)
process.exitCode = passed === cases.length ? 0 : 1
