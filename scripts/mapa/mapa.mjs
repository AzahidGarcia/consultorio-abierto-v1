#!/usr/bin/env node
/**
 * mapa.mjs — Mapa de dependencias de las reglas de negocio ("comandos centrales").
 *
 * Responde dos preguntas antes de tocar una regla:
 *   1. ¿Quién la llama?            → docs/MAPA.md (se genera con `npm run mapa`)
 *   2. ¿Qué se ve afectado si la cambio, aunque sea de forma indirecta?
 *                                   → `npm run impacto -- <nombreDeLaFuncion>`
 *
 * Cómo funciona (sin magia):
 *   - TypeScript: usa el compilador de TypeScript (el mismo que usa el editor
 *     para "Find all references") sobre los módulos listados en config.json.
 *     Para cada función exportada busca todas sus referencias y anota en qué
 *     archivo y dentro de qué función/handler ocurren.
 *   - SQL: lee las migraciones en orden y detecta funciones (CREATE FUNCTION),
 *     triggers que las ejecutan, políticas RLS que las mencionan, otras
 *     funciones SQL que las llaman y llamadas `.rpc('nombre')` desde el código.
 *
 * Uso:
 *   node scripts/mapa/mapa.mjs              # escribe docs/MAPA.md
 *   node scripts/mapa/mapa.mjs --check      # falla (exit 1) si docs/MAPA.md está desactualizado (para CI)
 *   node scripts/mapa/mapa.mjs impacto computeShares
 *
 * La configuración vive en scripts/mapa/config.json (rutas relativas a la raíz del repo).
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const aqui = path.dirname(fileURLToPath(import.meta.url))
const raiz = path.resolve(aqui, '..', '..')
const config = JSON.parse(fs.readFileSync(path.join(aqui, 'config.json'), 'utf8'))

// TypeScript se carga desde el node_modules del proyecto (no hay que instalar nada extra).
const requireDesde = createRequire(path.join(raiz, config.typescriptDesde, 'package.json'))
const ts = requireDesde('typescript')

const rel = (f) => path.relative(raiz, f).split(path.sep).join('/')

// ─── 1. Programas de TypeScript (uno por app / tsconfig) ─────────────────────

/** Crea un LanguageService para un tsconfig. Es lo que da "buscar referencias". */
function crearServicio(tsconfigRel) {
  const tsconfigPath = path.join(raiz, tsconfigRel)
  const leido = ts.readConfigFile(tsconfigPath, ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(leido.config, ts.sys, path.dirname(tsconfigPath))
  // Ignoramos lo generado por Next y las dependencias.
  const archivos = parsed.fileNames.filter((f) => !/node_modules|[\\/]\.next[\\/]/.test(f))
  const host = {
    getScriptFileNames: () => archivos,
    getScriptVersion: () => '1',
    getScriptSnapshot: (f) => (fs.existsSync(f) ? ts.ScriptSnapshot.fromString(fs.readFileSync(f, 'utf8')) : undefined),
    getCurrentDirectory: () => path.dirname(tsconfigPath),
    getCompilationSettings: () => parsed.options,
    getDefaultLibFileName: (o) => ts.getDefaultLibFilePath(o),
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    readDirectory: ts.sys.readDirectory,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
    // Resuelve symlinks (npm workspaces): así packages/shared se ve con su ruta real.
    realpath: ts.sys.realpath,
  }
  return ts.createLanguageService(host, ts.createDocumentRegistry())
}

/** Nombre de la función/const de primer nivel que contiene una posición (el "llamador"). */
function llamadorEn(sourceFile, pos) {
  let nombre = '(nivel de módulo)'
  for (const st of sourceFile.statements) {
    if (pos < st.getStart(sourceFile) || pos > st.getEnd()) continue
    if (ts.isFunctionDeclaration(st) && st.name) nombre = st.name.text
    else if (ts.isVariableStatement(st)) nombre = st.declarationList.declarations.map((d) => d.name.getText(sourceFile)).join(',')
    else if (ts.isClassDeclaration(st) && st.name) nombre = st.name.text
    else if (ts.isExportAssignment(st)) nombre = 'default'
    break
  }
  return nombre
}

/** ¿Este archivo es una "entrada" del sistema (lo que ve un usuario o una API)? */
function tipoDeEntrada(archivo) {
  if (/\/route\.tsx?$/.test(archivo)) return 'API'
  if (/\/page\.tsx?$/.test(archivo)) return 'Página'
  if (/\/(layout|proxy|middleware)\.tsx?$/.test(archivo)) return 'Infra'
  if (/\/actions\//.test(archivo) || /actions\.ts$/.test(archivo)) return 'Acción'
  if (/\.tsx$/.test(archivo)) return 'Componente'
  return 'Módulo'
}

const servicios = config.proyectos.map((p) => ({ nombre: p, ls: crearServicio(p) }))

/** Lista las funciones exportadas de un módulo central (archivo .ts). */
function exportsDe(archivoAbs) {
  const out = []
  for (const { ls } of servicios) {
    const prog = ls.getProgram()
    const sf = prog.getSourceFile(archivoAbs)
    if (!sf) continue
    for (const st of sf.statements) {
      const exportado = st.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      if (!exportado) continue
      if (ts.isFunctionDeclaration(st) && st.name) out.push({ nombre: st.name.text, pos: st.name.getStart(sf) })
      if (ts.isVariableStatement(st))
        for (const d of st.declarationList.declarations)
          if (ts.isIdentifier(d.name)) out.push({ nombre: d.name.text, pos: d.name.getStart(sf) })
    }
    return out // basta con el primer programa que conoce el archivo
  }
  return out
}

/** Todas las referencias a un símbolo, en todos los programas, sin duplicados. */
function referencias(archivoAbs, pos) {
  const vistos = new Map()
  for (const { ls } of servicios) {
    if (!ls.getProgram().getSourceFile(archivoAbs)) continue
    const grupos = ls.findReferences(archivoAbs, pos) ?? []
    for (const g of grupos)
      for (const r of g.references) {
        if (r.isDefinition) continue
        const sf = ls.getProgram().getSourceFile(r.fileName)
        if (!sf) continue
        // Saltamos imports/re-exports: no son "uso" de la regla.
        const linea = sf.text.slice(sf.text.lastIndexOf('\n', r.textSpan.start) + 1, sf.text.indexOf('\n', r.textSpan.start))
        if (/^\s*(import|export\s*\{|export\s*\*|\}\s*from)/.test(linea) || /^\s*[\w,\s]+\}\s*from\s/.test(linea)) continue
        const archivo = rel(r.fileName)
        const llamador = llamadorEn(sf, r.textSpan.start)
        const lineaNum = sf.getLineAndCharacterOfPosition(r.textSpan.start).line + 1
        const clave = `${archivo}#${llamador}`
        if (!vistos.has(clave)) vistos.set(clave, { archivo, llamador, lineas: [] })
        vistos.get(clave).lineas.push(lineaNum)
      }
  }
  return [...vistos.values()].sort((a, b) => a.archivo.localeCompare(b.archivo))
}

/** Posición del nombre declarado en un archivo (para seguir la cadena en "impacto"). */
function posDeDeclaracion(archivoRel, nombre) {
  const abs = path.join(raiz, archivoRel)
  for (const { ls } of servicios) {
    const sf = ls.getProgram().getSourceFile(abs)
    if (!sf) continue
    for (const st of sf.statements) {
      if (ts.isFunctionDeclaration(st) && st.name?.text === nombre) return { abs, pos: st.name.getStart(sf) }
      if (ts.isVariableStatement(st))
        for (const d of st.declarationList.declarations)
          if (ts.isIdentifier(d.name) && d.name.text === nombre) return { abs, pos: d.name.getStart(sf) }
    }
  }
  return null
}

// ─── 2. SQL: funciones, triggers, políticas y llamadas .rpc() ────────────────

function analizarSql() {
  const dir = path.join(raiz, config.migraciones)
  if (!fs.existsSync(dir)) return []
  const archivos = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()
  const funciones = new Map() // nombre → {definidaEn:[], triggers:[], politicas:[], llamadaPorSql:Set, rpc:[]}
  const sinComentarios = (s) => s.replace(/--[^\n]*/g, '')
  const textos = archivos.map((f) => ({ f, sql: sinComentarios(fs.readFileSync(path.join(dir, f), 'utf8')) }))

  for (const { f, sql } of textos)
    for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?(\w+)"?\s*\(/gi)) {
      const n = m[1].toLowerCase()
      if (!funciones.has(n)) funciones.set(n, { definidaEn: [], triggers: new Set(), politicas: new Set(), llamadaPorSql: new Set(), rpc: [] })
      if (!funciones.get(n).definidaEn.includes(f)) funciones.get(n).definidaEn.push(f)
    }
  const nombres = [...funciones.keys()]

  for (const { f, sql } of textos) {
    // Triggers: CREATE TRIGGER x ... ON tabla ... EXECUTE FUNCTION fn()
    for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?trigger\s+(\w+)[\s\S]*?\bon\s+(?:public\.)?(\w+)[\s\S]*?execute\s+(?:function|procedure)\s+(?:public\.)?(\w+)/gi))
      funciones.get(m[3].toLowerCase())?.triggers.add(`${m[1]} (tabla ${m[2]}, ${f})`)
    // Políticas RLS que mencionan una función.
    for (const m of sql.matchAll(/create\s+policy\s+"?([^"\n]+?)"?\s+on\s+(?:public\.)?([\w.]+)([\s\S]*?);/gi))
      for (const n of nombres) if (new RegExp(`\\b${n}\\s*\\(`, 'i').test(m[3])) funciones.get(n).politicas.add(`${m[1]} (${m[2]})`)
    // Funciones SQL que llaman a otras funciones SQL.
    for (const m of sql.matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?"?(\w+)"?[\s\S]*?\$(\w*)\$([\s\S]*?)\$\2\$/gi)) {
      const quien = m[1].toLowerCase()
      for (const n of nombres) if (n !== quien && new RegExp(`\\b${n}\\s*\\(`, 'i').test(m[3])) funciones.get(n).llamadaPorSql.add(quien)
    }
  }

  // Llamadas desde código: .rpc('nombre'  — en TS/TSX y en Python (bot).
  const exts = ['.ts', '.tsx', '.py', '.js', '.mjs']
  const recorrer = (d) =>
    fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      if (['node_modules', '.next', '.git', 'supabase'].includes(e.name)) return []
      const p = path.join(d, e.name)
      return e.isDirectory() ? recorrer(p) : exts.includes(path.extname(e.name)) ? [p] : []
    })
  for (const archivo of recorrer(raiz)) {
    const texto = fs.readFileSync(archivo, 'utf8')
    for (const m of texto.matchAll(/\.rpc\(\s*['"](\w+)['"]/g)) {
      const linea = texto.slice(0, m.index).split('\n').length
      funciones.get(m[1].toLowerCase())?.rpc.push(`${rel(archivo)}:${linea}`)
    }
  }
  return [...funciones.entries()].sort(([a], [b]) => a.localeCompare(b))
}

// ─── 3. Generar docs/MAPA.md ─────────────────────────────────────────────────

function generarMapa() {
  const l = []
  l.push('# Mapa de reglas de negocio', '')
  l.push('> Archivo GENERADO por `npm run mapa` (scripts/mapa/mapa.mjs). No lo edites a mano.')
  l.push('> Antes de cambiar una función de esta lista, mira quién la llama aquí, o corre')
  l.push('> `npm run impacto -- <función>` para ver también a quién afecta de forma indirecta.', '')
  l.push('## Comandos centrales (TypeScript)', '')
  for (const modRel of config.modulosCentrales) {
    const abs = path.join(raiz, modRel)
    if (!fs.existsSync(abs)) continue
    l.push(`### \`${modRel}\``, '')
    const exps = exportsDe(abs)
    if (!exps.length) { l.push('_Sin funciones exportadas._', ''); continue }
    l.push('| Función | Usos | Quién la llama (archivo → función) |', '| --- | ---: | --- |')
    for (const e of exps) {
      const refs = referencias(abs, e.pos)
      const quien = refs.length
        ? refs.map((r) => `\`${r.archivo}\` → ${r.llamador} [${tipoDeEntrada(r.archivo)}]`).join('<br>')
        : '_(sin uso: candidata a borrarse)_'
      l.push(`| \`${e.nombre}\` | ${refs.reduce((s, r) => s + r.lineas.length, 0)} | ${quien} |`)
    }
    l.push('')
  }
  l.push('## Funciones SQL', '')
  l.push('Una función que aparece en varias migraciones fue redefinida: la última es la vigente.', '')
  l.push('| Función | Definida en | Triggers | Políticas RLS | La llaman otras funciones SQL | La llama el código (.rpc) |')
  l.push('| --- | --- | --- | --- | --- | --- |')
  const lista = (xs) => (xs.length ? xs.map((x) => `\`${x}\``).join('<br>') : '—')
  for (const [n, f] of analizarSql())
    l.push(`| \`${n}\` | ${lista(f.definidaEn)} | ${lista([...f.triggers])} | ${lista([...f.politicas])} | ${lista([...f.llamadaPorSql])} | ${lista(f.rpc)} |`)
  l.push('')
  return l.join('\n')
}

// ─── 4. Impacto: cadena completa de llamadores ───────────────────────────────

function impacto(nombre) {
  // Buscar dónde se declara la función entre los módulos centrales (o en cualquier archivo).
  let origen = null
  for (const modRel of config.modulosCentrales) {
    const d = posDeDeclaracion(modRel, nombre)
    if (d) { origen = { ...d, archivo: modRel }; break }
  }
  if (!origen) { console.error(`No encontré "${nombre}" en los módulos centrales de scripts/mapa/config.json.`); process.exit(2) }

  console.log(`Impacto de cambiar ${nombre} (${origen.archivo})\n`)
  const visitados = new Set()
  const entradas = new Set()
  const recorrer = (abs, pos, nivel) => {
    for (const r of referencias(abs, pos)) {
      const clave = `${r.archivo}#${r.llamador}`
      if (visitados.has(clave)) continue
      visitados.add(clave)
      const tipo = tipoDeEntrada(r.archivo)
      console.log(`${'  '.repeat(nivel)}↳ ${r.archivo} → ${r.llamador} [${tipo}] (línea ${r.lineas.join(', ')})`)
      if (['API', 'Página', 'Acción'].includes(tipo)) { entradas.add(`${tipo}: ${r.archivo}`); continue }
      // Seguir subiendo: ¿quién llama al llamador? (máximo 6 niveles)
      const sig = posDeDeclaracion(r.archivo, r.llamador.split(',')[0])
      if (sig && nivel < 6) recorrer(sig.abs, sig.pos, nivel + 1)
    }
  }
  recorrer(origen.abs, origen.pos, 0)
  console.log(`\nPuntos de entrada afectados (${entradas.size}): pantallas, APIs y acciones que debes volver a probar:`)
  for (const e of [...entradas].sort()) console.log(`  - ${e}`)
}

// ─── Main ───────────────────────────────────────────────────────────────────

const [cmd, arg] = process.argv.slice(2)
if (cmd === 'impacto') {
  if (!arg) { console.error('Uso: npm run impacto -- <nombreDeLaFuncion>'); process.exit(2) }
  impacto(arg)
} else {
  const salida = path.join(raiz, 'docs', 'MAPA.md')
  const nuevo = generarMapa()
  if (cmd === '--check') {
    const actual = fs.existsSync(salida) ? fs.readFileSync(salida, 'utf8') : ''
    if (actual !== nuevo) {
      console.error('docs/MAPA.md está desactualizado. Corre `npm run mapa` y súbelo junto con tu cambio.')
      process.exit(1)
    }
    console.log('docs/MAPA.md al día.')
  } else {
    fs.mkdirSync(path.dirname(salida), { recursive: true })
    fs.writeFileSync(salida, nuevo)
    console.log(`Escribí ${rel(salida)}`)
  }
}
