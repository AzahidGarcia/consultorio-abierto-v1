# Idiomas

El español es el original. Cada traducción vive en su lugar:

| Original | Traducción |
|---|---|
| `README.md` | `README.<idioma>.md` |
| `docs/x/y.md` | `docs/<idioma>/x/y.md` |

Idiomas: `en`, `zh-CN`, `ja`, `pt-BR` y `de`. Los documentos que se traducen están en `documentos.json`.

- **Revisar:** `node scripts/idiomas/revisa-idiomas.mjs`. Compara cada traducción con el original: comandos, rutas, enlaces, tablas, diagramas y anclas deben coincidir. También avisa si el original cambió después de traducir.
- **Traducir o actualizar:** copia los enlaces tal como están en el original y corre `node scripts/idiomas/revisa-idiomas.mjs docs/ja/x.md --sellar`: pone la barra de idiomas y acomoda los enlaces.
- **Vocabulario:** `glosario/<idioma>.json`. Úsalo para que las palabras sean las mismas en todo el proyecto.

Se tradujeron con ayuda de IA y falta que las lea una persona nativa. Si algo suena raro, abre un issue con la corrección.

## Pantallas

La clave de cada texto es el propio texto en español. Los catálogos están en `web/src/idiomas/<LANG>.json` (clave → traducción, en orden alfabético); lo que falte sale en español. Las variantes `es-419`, `en-GB` y `pt-PT` solo traen lo que cambia: pt-PT → pt-BR → español.

### Traducir un idioma

Los comandos piden Node 22.18 o más nuevo y `npm install` en `web/` (usan su TypeScript).

1. `node scripts/idiomas/extrae-textos.mjs --faltan ja > /tmp/ja.json` imprime lo que falta.
2. Llena los valores y pásalos a `web/src/idiomas/ja.json`. `textos.json` dice en qué archivos sale cada texto.
3. `node scripts/idiomas/revisa-textos.mjs --ordena` y luego `node scripts/idiomas/revisa-textos.mjs ja`: cuenta lo que falta y marca lo que rompe una pantalla.

| En la clave | Qué hacer |
|---|---|
| `{n}`, `{fecha}`, `{nombre}` | Déjalas con el mismo nombre; se pueden cambiar de lugar. |
| `<1>…</1>`, `<2/>` | Negritas, enlaces o íconos: conserva las marcas alrededor de las palabras que toque. |
| `"texto\|\|contexto"` | Mismo texto con otro sentido: traduce solo la parte antes de `\|\|`. |
| `{ "one": "", "other": "" }` | Plurales: una frase por forma. Chino y japonés solo tienen `other`. |
| `"paciente\|\|nicho"` | Palabra del tipo de práctica, en minúsculas (en alemán, los sustantivos con mayúscula). |
| `"paciente\|\|género"` | Género de **tu traducción** de esa palabra: `m`, `f` o `n`. Inglés, chino y japonés no lo piden. |

**Palabras del nicho.** `{persona}`, `{profesional}`, `{sesion}`, `{sala}`, `{organizacion}`, `{nota}`, `{expediente}`, `{servicio}`, `{proceso}` y `{accionAlta}` se llenan solas con las de `web/src/config/nichos.ts`, ya traducidas. Con mayúscula inicial (`{Persona}`) la llevan, y las siete primeras tienen plural (`{personas}`). Tu frase puede usar la forma que necesite aunque el español use otra, y elegir según el género:

```json
"Sin {persona} a cargo": "{persona:m=Kein|f=Keine|n=Kein} {persona} zugewiesen"
```

### En el código

```tsx
const { t, tn, formatDate, formatMxn } = useT()          // componentes 'use client'
const { t, tn, formatDate, formatMxn } = await getT()    // páginas y rutas de API

t('Guardar cambios')
t('Agregar {persona}')                                   // palabra del nicho: no se pasa
t('Faltan {n} días', { n })                              // nunca `${}` ni pedazos sumados
t('Abierto', undefined, 'estado de la cuenta')           // mismo texto, otro sentido
tn(n, '{n} pago', '{n} pagos')
<Trans texto={t('Lee el <1>aviso</1>.')} partes={[<Link href="/aviso-de-privacidad" />]} />
```

- Listas fuera de una función: `marca('Pendiente')` y, al pintar, `t(ETIQUETA[estado])`. Si olvidas el `t()`, TypeScript avisa.
- Texto que se guarda o que va a leer otra persona: `getTInstalacion()` o `useTInstalacion()` (idioma general de la plataforma, el de Configuración o, si no hay, `IDIOMA_POR_DEFECTO`), no el de quien lo escribe. Nunca compares contra un texto traducido.
- La moneda (MXN) y la zona horaria no cambian con el idioma.
- Después de tocar textos: `node scripts/idiomas/extrae-textos.mjs`. `npm test` revisa que nada visible quede fuera (`sin-traducir.mjs`) y que los catálogos no rompan nada.
- En desarrollo, el selector trae `pseudo`: alarga los textos y les pone acentos. Lo que se vea sin corchetes no pasa por el traductor.
- Al agregar un idioma: `IDIOMAS` en `web/src/lib/idiomas/nucleo.ts`, su línea en `catalogos.ts`, su `.json` y una migración nueva que amplíe el `CHECK` de `profiles.idioma` (ver la 052; `web/tests/idiomas.test.ts` avisa si no coinciden).
