import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rights } from '../src/atlas/rights.ts'
import { byISO } from '../src/atlas/data.ts'

test('WBL answers carry their own workbook location and basis, with no composite score', () => {
  const { questions, countries } = rights
  const keys = questions.map((q) => q.id)
  assert.equal(questions.length, 15)
  assert.equal(new Set(keys).size, keys.length)
  assert.equal(new Set(questions.map((q) => q.code)).size, keys.length)
  assert.equal(rights.asOf, '2025-10-01')
  assert.equal(rights.edition, 2026)
  assert.equal(Object.keys(countries).length, 190)
  const cells = new Set<string>()
  for (const q of questions) {
    assert.match(q.question, /\?\s*$/)
    assert.match(q.code, /_Law_/)
    for (const country of Object.values(countries)) {
      const row = country.answers[q.id]
      assert.equal(typeof row.value, 'boolean')
      assert.ok(row.basis.trim().length)
      for (const addr of [row.cell, row.basisCell]) {
        assert.match(addr, /^[A-Z]+[0-9]+$/)
        assert.ok(!cells.has(q.sheet + '!' + addr))
        cells.add(q.sheet + '!' + addr)
      }
    }
  }
  assert.equal(cells.size, 2 * 15 * 190)
})

test('crosswalk uses ISO column, with Kosovo recoded to the WDI atlas convention and gaps preserved', () => {
  const { countries } = rights
  assert.deepEqual(Object.keys(countries).filter((iso) => !byISO[iso]), ['TWN'])
  assert.equal(countries.XKX.sourceISO, 'KSV')
  assert.equal(countries.COD.name, 'Congo, Dem. Rep.')
  assert.equal(countries.PSE.sourceISO, 'PSE')
  assert.equal(countries.ROU.name, 'Romania')
  assert.equal(countries.TLS.name, 'Timor-Leste')
  assert.equal(countries.KSV, undefined)
  assert.equal(countries.WLD, undefined)
  assert.equal(countries.GIB, undefined)
})

test('WBL mobility, work and family answers remain distinct and preserve the original direction', () => {
  const { IRN, EGY, TUN, FRA } = rights.countries
  assert.deepEqual(IRN.answers.job, { value: false, cell: 'K81', basisCell: 'L81', basis: 'Civil Code, Art. 1117' })
  assert.equal(IRN.answers.bank_account.value, true)
  assert.equal(IRN.answers.obedience_free.value, false)
  assert.equal(EGY.answers.abroad.value, true)
  assert.equal(EGY.answers.domestic_travel.value, false)
  assert.equal(EGY.answers.domestic_violence.value, true)
  assert.equal(EGY.answers.marital_rape.value, false)
  assert.equal(TUN.answers.divorce.value, true)
  assert.equal(TUN.answers.inheritance.value, false)
  assert.equal(FRA.answers.divorce.basis, 'Code Civil, Art. 229')
  assert.equal(FRA.answers.divorce.value, true)
})

test('whole workbook counts match the individual source fields', () => {
  const yes = Object.fromEntries(
    rights.questions.map((q) => [q.id, Object.values(rights.countries).filter((p) => p.answers[q.id].value === true).length]),
  )
  assert.deepEqual(yes, {
    residence: 153,
    domestic_travel: 176,
    abroad: 179,
    passport: 183,
    job: 171,
    equal_pay: 101,
    divorce: 145,
    obedience_free: 171,
    inheritance: 149,
    spouse_inheritance: 147,
    domestic_violence: 166,
    marital_rape: 126,
    protection_order: 156,
    bank_account: 183,
    pregnancy: 155,
  })
})
