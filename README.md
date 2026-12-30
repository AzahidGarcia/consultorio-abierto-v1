# Consultorio Abierto

**Español** · [English](README.en.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Português](README.pt-BR.md) · [Deutsch](README.de.md)

> La app y los manuales también están en inglés, chino, japonés, portugués y alemán; las
> capturas son en español. El idioma se elige en el selector al pie del menú lateral o de la página.
> Con sesión iniciada se guarda en tu cuenta; coordinación elige el idioma general en
> Configuración y puede fijar el de cada cuenta en Usuarios.

![Un consultorio con dos sillones, junto al calendario semanal de coordinación con datos de ejemplo](./docs/img/portada.png)

**El sistema completo para prácticas que trabajan con citas.** Sitio público con
solicitud de atención, agenda compartida, expedientes, pagos con reparto entre la
organización y cada profesional, aprobaciones, documentos y un bot de WhatsApp
opcional. Se instala sin programar, se adapta a tu tipo de práctica y el pago en
línea es opcional.

> **En 30 segundos.** Qué es: agenda, expedientes, pagos y aprobaciones para prácticas con
> citas, con asistente de IA interno opcional. Para quién: organizaciones y profesionales
> independientes (psicología, nutrición, tutorías, coaching...). Cómo se instala: creas un
> proyecto gratis en Supabase, pegas un archivo SQL y publicas `web/` en tu hosting
> ([Instalar](#instalar)). ¿Eres programador o un agente de IA? Empieza por [AGENTS.md](./AGENTS.md)
> (o [llms.txt](./llms.txt)).

| Coordinación: calendario de la semana | Profesional: ficha de una persona atendida |
|---|---|
| ![Calendario de coordinación](./docs/img/escritorio/admin-calendario.png) | ![Ficha de una persona](./docs/img/escritorio/terapeuta-ficha.png) |

> Un proyecto de código abierto de [Strivark](https://strivark.com), hecho por
> [Azahid García](https://github.com/AzahidGarcia) (licencia MIT). Las capturas son reales y usan datos
> de ejemplo con nombres inventados, en el modo psicología comunitaria.

**Índice:** [Para quién es](#para-quién-es) · [Qué incluye](#qué-incluye) ·
[Galería](#galería) · [Apariencia](#tu-propia-apariencia) · [Asistente de IA](#asistente-de-ia-opcional) ·
[Con ayuda de una IA](#adaptarlo-con-ayuda-de-una-ia) ·
[Cómo funciona](#cómo-funciona-en-un-minuto) ·
[Tipos de práctica](#tipos-de-práctica-nichos) · [Instalar sin programar](#sin-programar-emprendedor-u-organización) ·
[Para programadores](#para-programadores) · [Requisitos](#requisitos-y-dispositivos-compatibles) ·
[Manuales](#manuales) · [Licencia](#licencia)

---

## Para quién es

| Si eres… | Te sirve para… |
|---|---|
| Organización o asociación con varias terapeutas | Una agenda común, cuotas por persona (incluidas solidarias o gratuitas) y el reparto de cada pago. |
| Consultorio privado de psicología, nutrición o fisioterapia | Expedientes, citas, pagos y recordatorios en un solo lugar. |
| Escuela de tutorías o coaching | Clases o sesiones con docentes, aulas y cobros por alumno. |
| Programador o agencia | Partir de una base probada con permisos por rol y agregar lo que falte. |

**Lo que lo distingue:** cuotas por persona y reparto automático de cada pago
entre la organización y quien atiende; todo lo que cambia la agenda o el dinero lo
**pide** una profesional y lo **aprueba** coordinación.

---

## Qué incluye

| Para el público | Para profesionales | Para coordinación |
|---|---|---|
| Sitio con equipo, eventos y cómo agendar | Dashboard con pendientes del día | Dashboard de la semana |
| Formulario de solicitud de atención | Mi agenda y confirmar asistencia | Calendario con conflictos de sala y de profesional |
| Liga de pago en línea (opcional) | Fichas con notas clínicas | Personas atendidas, profesionales y espacios |
| Bot de WhatsApp (opcional) | Solicitudes de cambios a coordinación | Aprobaciones y nuevos ingresos |
| Aviso de privacidad con tus datos | Mis pagos y estadística | Pagos, corte semanal, reportes y exportación a CSV |
| | Documentos y firma de PDFs | Recordatorios, parámetros y cuentas del sistema |
| | | Editor de apariencia: colores, fuentes y secciones de inicio |
| | Asistente de IA del panel (opcional) | Asistente de IA del panel (opcional) |

Además: verificación en dos pasos, cuatro tipos de cuenta con permisos distintos, instalación
guiada en `/instalar`, y pruebas de punta a punta en Chromium, Firefox y Safari,
en celular, tableta y escritorio ([pruebas](./e2e/README.md)). Funciona en
cualquier sistema operativo con un navegador actual ([requisitos](#requisitos-y-dispositivos-compatibles)).

---

## Galería

**Coordinación**

| Dashboard | Aprobaciones | Pagos |
|---|---|---|
| ![Dashboard de coordinación](./docs/img/escritorio/admin-dashboard.png) | ![Aprobaciones](./docs/img/escritorio/admin-aprobaciones.png) | ![Pagos](./docs/img/escritorio/admin-pagos.png) |

**Profesionales**

| Dashboard | Confirmar hoy | Mis solicitudes |
|---|---|---|
| ![Dashboard de terapeuta](./docs/img/escritorio/terapeuta-dashboard.png) | ![Confirmar asistencia](./docs/img/escritorio/terapeuta-confirmar.png) | ![Mis solicitudes](./docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**Sitio público y celular**

| Inicio | Solicitud de atención | Agenda en celular | Ficha en celular |
|---|---|---|---|
| <img src="./docs/img/celular/publico-inicio.png" width="180" alt="Sitio público en celular"> | <img src="./docs/img/celular/publico-solicitud.png" width="180" alt="Solicitud de atención en celular"> | <img src="./docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="Agenda en celular"> | <img src="./docs/img/celular/terapeuta-ficha.png" width="180" alt="Ficha en celular"> |

Todas las pantallas, explicadas paso a paso, están en el [manual de usuario](./docs/manual-usuario.md).

---

## Tu propia apariencia

El sistema no trae la marca de nadie: elige un tema y ajústalo a la tuya desde
**Panel → Apariencia**, sin programar. Ves el resultado antes de guardar y el sitio
se actualiza en unos segundos.

| Salvia (por defecto) | Bruma | Arcilla | Noche |
|---|---|---|---|
| ![Tema Salvia](./docs/img/escritorio/publico-inicio.png) | ![Tema Bruma](./docs/img/escritorio/tema-bruma.png) | ![Tema Arcilla](./docs/img/escritorio/tema-arcilla.png) | ![Tema Noche](./docs/img/escritorio/tema-noche.png) |

![Editor de apariencia con vista previa](./docs/img/escritorio/apariencia-1-tema.png)

| Quién | Qué puede cambiar | Dónde |
|---|---|---|
| Sin programar | Tema, 6 colores, fuente de títulos y de texto, mayúsculas, esquinas, orden y visibilidad de las secciones de inicio | Panel → Apariencia ([manual](./docs/manual-usuario.md#714-apariencia-colores-fuentes-y-secciones-de-inicio)) |
| Programando | Temas nuevos, fuentes nuevas, secciones nuevas de inicio, tokens de diseño | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` ([manual técnico](./docs/manual-tecnico.md#18-apariencia-temas-y-tokens-de-diseño)) |

El editor avisa cuando un color se lee mal (contraste menor a 4.5:1) y rechaza
colores mal escritos. Solo la coordinación (superadmin) puede guardar cambios.

---

## Asistente de IA (opcional)

Un chat en el panel que explica cómo usar el sistema y ayuda a redactar avisos y
recordatorios. Solo responde texto: no lee la base de datos, no hace cambios y cada
rol recibe solo la guía de sus pantallas. Funciona con OpenAI y APIs compatibles,
Anthropic, Gemini o un modelo propio en tu servidor (Ollama, LM Studio, vLLM). Viene
apagado y se activa con las variables `ASISTENTE_*`: pasos y defensas en el
[manual técnico](./docs/manual-tecnico.md#asistente-de-ia).

![Asistente abierto en el panel de coordinación, en modo de prueba](./docs/img/escritorio/asistente.png)

---

## Adaptarlo con ayuda de una IA

Cualquier asistente de IA (ChatGPT, Claude, Gemini, Copilot u otro) puede ayudarte
a cambiar textos, colores, el tipo de práctica, campos o flujos. Funciona mejor si
le das contexto: qué es tu negocio, qué quieres cambiar y los archivos indicados.

| Quiero cambiar… | Archivos para compartir con la IA |
|---|---|
| Colores y fuentes | `web/src/config/apariencia.ts`, `web/src/app/globals.css` |
| Textos del sitio o el tipo de práctica | `web/src/config/nichos.ts`, `web/src/config/site.ts` |
| Un campo del formulario o de la ficha | La pantalla (`web/src/app/...`), su ruta de API y la migración de la tabla |
| Un flujo (aprobaciones, pagos) | `docs/MAPA.md`, `web/src/lib/domain/` y las pruebas de esa parte |

Antes de publicar lo que la IA cambió: revisa el diff, corre `npm test` y las
pruebas e2e, y pruébalo en una rama. La guía completa, con ejemplos de
instrucciones para copiar, está en el
[manual de usuario](./docs/manual-usuario.md#cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)
(sin programar) y en el [manual técnico](./docs/manual-tecnico.md#19-cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio) (programando).

---

## Cómo funciona en un minuto

```mermaid
flowchart LR
  A[Persona llena la solicitud] --> B[Coordinación la aprueba y asigna profesional]
  B --> C[Se crean las sesiones en el calendario]
  C --> D[Profesional confirma asistencia y escribe notas]
  D --> E{"¿Cómo paga?"}
  E -- "Efectivo o transferencia" --> F[Pago registrado con su reparto]
  E -- "Liga de pago en línea" --> G[Stripe o Mercado Pago avisa y se registra solo]
  G --> F
  F --> H[Corte semanal y reportes]
```

---

## Manuales

| Manual | Para quién | Qué trae |
|---|---|---|
| [Manual de usuario](./docs/manual-usuario.md) | Público, profesionales y coordinación | Cada pantalla con capturas, diagramas de flujo, roles y permisos, recorridos completos, ejemplos por tipo de práctica, solución de problemas, preguntas frecuentes y glosario. |
| [Manual técnico](./docs/manual-tecnico.md) | Quien instala o mantiene | Arquitectura en diagramas, instalación con capturas, variables, correo, dos pasos, respaldos, pago en línea, bot, asistente de IA y glosario técnico. |
| [Operación](./docs/OPERACION.md) | Quien lo mantiene | Respaldos, monitoreo y recuperación. |
| [Decisiones por defecto](./docs/DECISIONES.md) | Quien lo adapta | Por qué viene configurado así. |

---

## Instalar

| Camino | Para quién | Qué necesitas |
|---|---|---|
| [Sin programar](#sin-programar-emprendedor-u-organización) | Organizaciones y profesionales: todo desde el navegador, con botones | Cuentas de GitHub, Supabase y un hosting |
| [Para programadores](#para-programadores) | Quien usa terminal y Git | Node.js 20.9+, Supabase CLI y Docker |

## Tipos de práctica (nichos)

| `NEXT_PUBLIC_NICHO` | Persona atendida / profesional / cita / lugar |
|---|---|
| `generico` (por defecto) | cliente / profesional / sesión / sala |
| `psicologia` | paciente / terapeuta / sesión / consultorio |
| `psicologia-comunitaria` | usuarix / terapeutx / sesión / espacio (lenguaje inclusivo, donativos) |
| `nutricion` | paciente / especialista / consulta / consultorio |
| `fisioterapia` | paciente / fisioterapeuta / sesión / sala |
| `tutorias` | estudiante / docente / clase / aula |
| `coaching` | cliente / coach / sesión / sala |

El nicho cambia las palabras de todo el sistema (menús, formularios, ayuda, sitio
público y mensajes del bot) y sugiere valores como la duración de las citas. Cómo
agregar uno nuevo: [manual técnico](./docs/manual-tecnico.md#13-agregar-un-nicho-tipo-de-práctica).

---

## Sin programar (emprendedor u organización)

Necesitas una cuenta de GitHub, una de Supabase y una del hosting (Vercel, Netlify
o Render). Todas tienen plan gratuito para empezar; lee la nota de
[hosting](#dónde-publicarlo-hosting) antes de cobrar.

1. **Haz tu copia del proyecto.** En GitHub, botón **Fork**. Los botones de despliegue
   de abajo funcionan cuando este repositorio es público; si prefieres desplegar
   desde tu copia, cambia `AzahidGarcia` en la dirección de los botones por tu usuario.
2. **Crea un proyecto en Supabase** (gratis) en [supabase.com](https://supabase.com).
   Guarda la contraseña de la base en un lugar seguro.
3. **Crea la base de datos.** Abre [`supabase/instalacion-completa.sql`](./supabase/instalacion-completa.sql),
   copia todo, pégalo en Supabase > **SQL Editor** y presiona **Run**, una sola vez.
   Debe terminar sin errores.
4. **Ajusta Supabase** (dos minutos): en *Authentication > Sign In / Providers*
   desactiva **Allow new users to sign up** (las cuentas las crea coordinación) y
   en *URL Configuration* escribe la dirección de tu sitio. Detalle en el
   [manual técnico, 4.1](./docs/manual-tecnico.md#41-supabase).
5. **Copia tus llaves de Supabase** de *Project Settings > API*: la URL del proyecto,
   la llave `anon` y la llave `service_role` (esta es secreta).
6. **Publica el sitio** con un botón y llena las variables que te pide
   (qué es cada una: [variables](./docs/manual-tecnico.md#5-variables-de-entorno)):

   [![Desplegar en Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   En Netlify: *Add new site > Import an existing project*, elige tu copia y
   escribe `web` en *Base directory*. Inventa una **clave de instalación**
   (`CLAVE_INSTALACION`), por ejemplo cuatro palabras al azar.
7. **Abre `/instalar`** en tu sitio (por ejemplo `https://tu-sitio.vercel.app/instalar`).
   Verás una lista con ✓, ✗ y avisos: variables, base de datos, cuenta de
   coordinación, tipo de práctica, pago en línea, correo, menores de edad y aviso
   de privacidad. Corrige lo que tenga ✗.
8. **Crea la cuenta de coordinación** en la misma página: la clave de instalación,
   tu nombre, un usuario, tu correo y una contraseña de 12 caracteres o más. Luego
   borra `CLAVE_INSTALACION` de tu hosting.

   | 7. Revisión de `/instalar` | 8. Primera cuenta |
   |---|---|
   | ![Revisión de la instalación](./docs/img/instalacion/instalar-1-revision.png) | ![Crear la cuenta de coordinación](./docs/img/instalacion/instalar-2-formulario.png) |
9. **Configura tu práctica** desde el panel: *Configuración > Parámetros* (duración,
   porcentaje de reparto, horario), salas, profesionales y cuentas del equipo.
10. **Configura el correo** para que funcione "Olvidé mi contraseña"
    ([manual técnico, sección 6](./docs/manual-tecnico.md#6-correo-recuperar-contraseña)).
11. **(Opcional) Activa el pago en línea**: [Pago en línea](#pago-en-línea-opcional).

Antes de abrir al público, llena los datos del aviso de privacidad
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
y **pide a un abogado que lo revise**: `/aviso-de-privacidad` es una plantilla y el
sistema guarda datos sensibles (de salud).

### Dónde publicarlo (hosting)

Tú decides dónde se publica; el proyecto funciona en cualquier hosting de Node.js.
Lo que dicen hoy los planes gratuitos (consultado el 18 de diciembre de 2026):

| Hosting | Lo que dice su página | Fuente |
|---|---|---|
| Vercel Hobby (gratis) | Sus términos dicen que el plan Hobby es solo para uso personal o no comercial. Si tu práctica cobra, usa Vercel Pro u otro hosting. | [Términos de Vercel, sección 4](https://vercel.com/terms) |
| Render Free | Se duerme tras 15 minutos sin visitas y tarda cerca de un minuto en despertar; 750 horas gratis al mes. Render dice: "Do not use them for production applications". | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 300 créditos al mes con límite fijo, sin recarga automática; lo describe como ideal para experimentos pequeños. Su página de precios no menciona uso comercial. | [Precios](https://netlify.com/pricing) y [planes por créditos](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

Supabase Free también tiene límites (por ejemplo, pausa el proyecto tras una semana
sin actividad y no hace respaldos): ver el [manual técnico, sección 2](./docs/manual-tecnico.md#2-stack-gratuito-y-sus-límites).

### Pago en línea (opcional)

Viene **apagado**: los pagos se registran a mano (efectivo o transferencia) como
siempre. Para encenderlo:

1. Abre una cuenta con el proveedor que prefieras (Stripe o Mercado Pago). Las
   comisiones y condiciones las pone cada proveedor.
2. En tu hosting define `PAGOS_EN_LINEA=stripe` (o `mercadopago`), sus llaves y
   `NEXT_PUBLIC_SITE_URL`, y vuelve a desplegar.
3. En el panel del proveedor registra la URL de avisos (webhook):
   `https://tu-sitio/api/pagos-en-linea/aviso`.
4. Revisa `/instalar`: el punto "Pago en línea" debe quedar en ✓.

Desde ese momento, en la ficha de cada persona atendida aparece **Crear liga de pago**.
Mandas la liga por WhatsApp o correo y, cuando el proveedor confirma el pago, se
registra con el mismo reparto que una transferencia. Paso a paso, con modo de
prueba: [manual técnico, Pago en línea](./docs/manual-tecnico.md#14-pago-en-línea-opcional).

---

## Requisitos y dispositivos compatibles

**Para usarlo (personas atendidas, profesionales y coordinación).** Funciona en el
navegador; no hay que instalar nada. Sirve en cualquier sistema operativo
(Windows, macOS, Linux, ChromeOS, Android, iOS y iPadOS) siempre que el navegador
sea de estas versiones o más nuevo:

| Navegador | Versión mínima | En la práctica |
|---|---|---|
| Chrome / Edge (y los basados en Chromium: Brave, Opera, Samsung Internet reciente) | 111 (marzo 2023) | Celulares Android con Chrome al día |
| Firefox | 128 (julio 2024) | |
| Safari | 16.4 (marzo 2023) | iPhone y iPad con iOS/iPadOS 16.4 o más nuevo; en iPhone todos los navegadores usan el motor de Safari |

Las versiones salen de lo que exigen Next.js 16 ([navegadores soportados](https://nextjs.org/docs/architecture/supported-browsers))
y Tailwind CSS 4 ([compatibilidad](https://tailwindcss.com/docs/compatibility)); están
fijadas en `browserslist` de `web/package.json`. Internet Explorer y navegadores más
viejos no funcionan.

**Pantallas.** El diseño se adapta desde celulares de 360 px de ancho hasta
monitores grandes: en celular el menú del panel se abre con el botón ☰, los
formularios pasan a una columna y las tablas se deslizan de lado. Para el trabajo
diario de coordinación (calendario, aprobaciones, reportes) conviene una tableta
horizontal o una computadora. No es una app de tienda (no es PWA): se usa desde el
navegador y se puede agregar un acceso directo a la pantalla de inicio.

**Para instalarlo y hospedarlo.**

- Servidor: cualquier hosting que corra **Node.js 20.9 o más nuevo** (recomendado 22 LTS),
  en Linux, macOS o Windows y en procesadores x64 o ARM64. No hay una arquitectura
  mínima propia: la pone Node.js ([plataformas soportadas](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Base de datos: un proyecto de Supabase (plan gratuito o de pago).
- Bot de WhatsApp (opcional): Python 3.11 o Docker.
- Para desarrollar: Node.js 20.9+, Git, y para la base local la CLI de Supabase con Docker.

---

## Para programadores

### Qué incluye

| Carpeta | Qué es |
|---|---|
| `web/` | Next.js 16 (App Router): sitio público, panel de administración (`/admin/*`), portal de terapeutas (`/terapeuta/*`), rol de calendario (`/calendario`) y la API (`/api/*`). |
| `bot/` | Bot de WhatsApp en Python 3.11 + FastAPI (vía Evolution API): confirmaciones, recordatorio de cada sesión unas 48 h antes y aviso de pagos los lunes. Opcional. |
| `supabase/migrations/` | Esquema de Postgres, RLS, funciones y buckets de Storage (001 → 051). |
| `supabase/seed.sql` | Datos de ejemplo ficticios para desarrollo local. |
| `supabase/instalacion-completa.sql` | Todas las migraciones en un archivo (generado con `npm run sql:instalacion`) para instalar sin CLI. |
| `render.yaml`, `web/netlify.toml` | Despliegue en Render o Netlify. |
| `scripts/tests/` | Pruebas de humo, permisos por rol, reglas de dinero, disponibilidad e integridad (corren contra un entorno de prueba). |

### Funciones principales

- **Roles:** superadmin (coordinación), admin (terapeuta con permisos ampliados que pasan por Aprobaciones), lectura (solo reportes) y calendario (solo eventos).
- **Agenda:** sesiones sueltas y series semanales, detector de conflictos de sala y de terapeuta, salas virtuales con capacidad ilimitada, horario configurable.
- **Pagos:** reparto organización/terapeuta configurable por monto de la sesión y método (transferencia/efectivo), corte semanal, saldo de efectivo arrastrable o liquidable.
- **Aprobaciones:** lo que pide un terapeuta (nueva sesión, serie, pago, alta, cambio de cuota, reasignación) lo autoriza la coordinación.
- **Documentos:** subida a buckets privados con URLs firmadas de corta duración y firma de PDFs en el navegador.
- **Verificación en dos pasos** opcional con app autenticadora (TOTP, gratis en Supabase), exigida también por la base de datos.
- **Nicho y marca sin código:** `NEXT_PUBLIC_NICHO` cambia las palabras de todo el sistema y las variables `NEXT_PUBLIC_*` la marca (`web/src/config/nichos.ts` y `site.ts`).
- **Pago en línea opcional:** ligas de pago de Stripe o Mercado Pago (`web/src/lib/pagos-en-linea/`), registradas con la regla central de pagos.
- **Instalación guiada:** `/instalar` revisa la configuración y crea la primera cuenta de coordinación.
- **Asistente de IA opcional:** chat del panel que solo responde texto, con la guía de las pantallas de cada rol, sin herramientas ni acceso a la base (`web/src/lib/asistente/`). Proveedor por variables `ASISTENTE_*`.

### Puesta en marcha (local)

Requisitos: Node.js ≥ 20.9, [Supabase CLI](https://supabase.com/docs/guides/cli) y Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Base de datos local: aplica las migraciones y el seed de ejemplo
supabase init        # solo la primera vez, si no existe supabase/config.toml
supabase start
supabase db reset    # corre supabase/migrations/* y luego supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # pega la URL y las llaves que imprime `supabase start`
npm install
npm run dev                  # http://localhost:3000
```

Los datos de ejemplo son de una organización de psicología comunitaria: en local pon
`NEXT_PUBLIC_NICHO=psicologia-comunitaria` en `web/.env.local` para que los textos coincidan.

Usuarios de ejemplo (se entra con **nombre de usuario**; todos usan la contraseña
`cambia-esta-clave-123`, **solo para desarrollo local**, y el sistema pide cambiarla al entrar):
`admin` (superadmin), `terapeuta1` … `terapeuta4`, `lectura` y `calendario` (ver `supabase/seed.sql`).

En Supabase Auth agrega `http://localhost:3000/**` a las *Redirect URLs*
(para recuperar contraseña) y activa *Secure password change*. En producción,
el correo de recuperación necesita un SMTP propio: ver el
[manual técnico](./docs/manual-tecnico.md#6-correo-recuperar-contraseña).

### Bot de WhatsApp (opcional)

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRET y DEMO_TOKEN son obligatorios (≥ 16 caracteres)
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true` habilita `POST /demo/simulate`, que usa el simulador del panel. Déjalo en `false` en producción.

### Pruebas

```bash
cd web && npm test                                  # reglas puras: pagos, horario, CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # permisos (RLS) sobre la base local
```

Pruebas de punta a punta (necesitan la app y un Supabase de prueba):

```bash
cd scripts/tests
cp .env.example .env      # apunta a un entorno de PRUEBA, nunca a producción
npm install && node run-all.js
```

### Despliegue

- **Web:** cualquier hosting de Node.js con directorio raíz `web/` (Vercel, Netlify, Render, un VPS).
  Configura las variables de `web/.env.example`. `SUPABASE_SERVICE_ROLE_KEY` solo vive en el servidor.
- **Base de datos:** un proyecto de Supabase **separado** para pruebas y otro para producción.
  Aplica las migraciones con `supabase db push` (o pega `supabase/instalacion-completa.sql` en un
  proyecto nuevo). No corras `seed.sql` en producción. Si agregas una migración, corre
  `npm run sql:instalacion` y sube el archivo generado (CI lo revisa).
- **Bot:** cualquier host de contenedores (hay `bot/Dockerfile`).

### Reglas de negocio y trazabilidad

Cada regla de negocio vive en **un solo lugar** y todo lo demás la llama (como los comandos centrales de un WMS):
- `web/src/lib/domain/pagos.ts`: registrar un pago (reparto, semana del corte).
- `web/src/lib/domain/reglas-pago.ts`: fórmula de reparto organización/terapeuta (también la usa la pantalla).
- `web/src/lib/domain/tiempo.ts`: días y semanas en la zona horaria del negocio.
- `web/src/lib/conflict-checker.ts`, `web/src/lib/availability.ts`, `web/src/lib/auth.ts`: conflictos de agenda, disponibilidad y permisos.
- Funciones SQL en `supabase/migrations/` (la última definición es la vigente).

Antes de cambiar una de esas funciones:

```bash
npm run impacto -- <nombreDeLaFuncion>   # cadena completa de quién la llama y qué pantallas/APIs volver a probar
npm run mapa                              # regenera docs/MAPA.md (también lista funciones SQL, triggers, políticas y .rpc())
```

[docs/MAPA.md](./docs/MAPA.md) se genera solo y CI falla si quedó desactualizado, así que cada cambio a una regla deja rastro de a quién afecta en el mismo commit.

### Operación

Respaldos, monitoreo, recuperación y retención de datos: [docs/OPERACION.md](./docs/OPERACION.md).
Hay un respaldo diario cifrado con GitHub Actions que viene apagado (`.github/workflows/respaldo.yml`).
Antes de abrir el sistema al público, llena los datos del aviso de privacidad (`NEXT_PUBLIC_RAZON_SOCIAL`,
`NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`) y **pide a un abogado que lo revise**:
la página `/aviso-de-privacidad` es una plantilla.

### Seguridad

La autorización vive en dos capas: comprobaciones de rol y pertenencia en cada ruta de `/api`
y políticas RLS en Postgres (las consultas con sesión van con el JWT del usuario).
La migración `045_oss_security_hardening.sql` documenta los endurecimientos aplicados.
Para reportar vulnerabilidades, ver [SECURITY.md](./SECURITY.md).

### Licencia

[MIT](./LICENSE)

### Apoyar el proyecto

Si te sirve, puedes apoyarlo con el botón **Sponsor** de este repositorio
([GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)). Para
implementaciones a la medida o soporte, visita [strivark.com](https://strivark.com).
