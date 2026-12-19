// Pruebas de la exportación CSV (lib/csv.ts), incluida la protección
// contra "inyección de fórmulas" al abrir el archivo en Excel o Sheets.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toCsv } from '../src/lib/csv.ts'

const cols = [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]

test('agrega BOM y escapa comas y comillas', () => {
  const csv = toCsv([{ a: 'hola, mundo', b: 'dijo "sí"' }], cols)
  assert.equal(csv, '\uFEFFA,B\n"hola, mundo","dijo ""sí"""')
})

test('neutraliza textos que Excel ejecutaría como fórmula', () => {
  const csv = toCsv([{ a: '=HYPERLINK("http://x")', b: '@SUM(1)' }], cols)
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x"")"`))
  assert.ok(csv.includes("'@SUM(1)"))
})

test('números negativos no se alteran; vacíos quedan vacíos', () => {
  assert.equal(toCsv([{ a: -50, b: null }], cols), '\uFEFFA,B\n-50,')
})
