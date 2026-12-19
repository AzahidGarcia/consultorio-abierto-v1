/**
 * Corre todas las suites. Con --safe-only omite las que modifican datos.
 * Código de salida: 0 si todo pasa, 1 si alguna falla.
 */

import { execSync } from 'child_process'
import { argv } from 'process'

const safeOnly = argv.includes('--safe-only')

const suites = [
  { file: 'business-rules.js', safe: true, label: 'C.3 Reglas de negocio' },
  { file: 'availability.js', safe: true, label: 'C.4 Disponibilidad' },
  { file: 'integrity.js', safe: true, label: 'C.5 Integridad de datos' },
  { file: 'smoke-roles.js', safe: true, label: 'C.1 Humo por rol' },
  { file: 'permissions.js', safe: true, label: 'C.2 Permisos negativos' },
]

let anyFail = false
for (const suite of suites) {
  if (safeOnly && !suite.safe) {
    console.log(`\n[SKIP] ${suite.label} (requiere --no-safe-only)\n`)
    continue
  }
  console.log(`\n${'═'.repeat(50)}`)
  console.log(`Corriendo: ${suite.label}`)
  console.log('═'.repeat(50))
  try {
    execSync(`node ${suite.file}`, { stdio: 'inherit' })
  } catch {
    anyFail = true
  }
}

process.exit(anyFail ? 1 : 0)
