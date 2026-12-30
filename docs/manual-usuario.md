# Manual de usuario · Consultorio Abierto

**Español** · [English](en/manual-usuario.md) · [简体中文](zh-CN/manual-usuario.md) · [日本語](ja/manual-usuario.md) · [Português](pt-BR/manual-usuario.md) · [Deutsch](de/manual-usuario.md)

Guía para usar el sistema en el día a día, explicada para quien **no programa**.
Cada tarea viene paso a paso, con capturas reales del sistema funcionando en
computadora y en celular.

> [!NOTE]
> Las capturas usan datos de ejemplo con nombres inventados (Lucía, Mateo, Ana…)
> y el modo **psicología comunitaria**. En tu sistema pueden cambiar las palabras
> (paciente, estudiante, cliente…), los colores, las fuentes y el nombre de la
> organización (ver [Apariencia](#714-apariencia-colores-fuentes-y-secciones-de-inicio)).
> Las funciones son las mismas. Ver [Adaptar a tu práctica](#10-adaptar-a-tu-práctica-ejemplos-por-nicho).

---

## Índice

1. [Antes de empezar: cómo leer este manual](#1-antes-de-empezar-cómo-leer-este-manual)
2. [El sistema en una imagen](#2-el-sistema-en-una-imagen)
3. [Roles y permisos](#3-roles-y-permisos)
4. [Entrar, contraseña y verificación en dos pasos](#4-entrar-contraseña-y-verificación-en-dos-pasos)
5. [Sitio público: personas que buscan atención](#5-sitio-público-personas-que-buscan-atención)
6. [Portal de terapeutas](#6-portal-de-terapeutas)
7. [Panel de coordinación](#7-panel-de-coordinación) (incluye [Apariencia](#714-apariencia-colores-fuentes-y-secciones-de-inicio))
8. [Roles de lectura y de calendario](#8-roles-de-lectura-y-de-calendario)
9. [Recorridos completos (ejemplos de uso)](#9-recorridos-completos-ejemplos-de-uso)
10. [Adaptar a tu práctica: ejemplos por nicho](#10-adaptar-a-tu-práctica-ejemplos-por-nicho) (incluye [cómo pedirle ayuda a una IA](#cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio))
11. [Usarlo en el celular](#11-usarlo-en-el-celular)
12. [Asistente de IA](#12-asistente-de-ia)
13. [Solución de problemas](#13-solución-de-problemas)
14. [Preguntas frecuentes](#14-preguntas-frecuentes)
15. [Idioma: cambiarlo y corregir una traducción](#15-idioma-cambiarlo-y-corregir-una-traducción)
16. [Glosario](#16-glosario)

---

## 1. Antes de empezar: cómo leer este manual

| Si eres… | Lee primero | Después |
|---|---|---|
| Persona que busca atención | [5. Sitio público](#5-sitio-público-personas-que-buscan-atención) | [14. Preguntas frecuentes](#14-preguntas-frecuentes) |
| Terapeuta | [4. Entrar](#4-entrar-contraseña-y-verificación-en-dos-pasos) y [6. Portal de terapeutas](#6-portal-de-terapeutas) | [9. Recorridos](#9-recorridos-completos-ejemplos-de-uso) |
| Coordinación | [3. Roles](#3-roles-y-permisos) y [7. Panel de coordinación](#7-panel-de-coordinación) | Todo lo demás |
| Tesorería o consejo | [8. Rol de lectura](#8-roles-de-lectura-y-de-calendario) | [7.10 Reportes](#710-reportes-y-exportación) |

Los avisos destacados significan:

> [!TIP]
> Un atajo o una buena práctica.

> [!IMPORTANT]
> Algo que conviene no pasar por alto.

> [!WARNING]
> Algo que puede causar un problema (datos, dinero o privacidad) si se hace mal.

Dentro del sistema también hay ayuda: el botón **?** de cada pantalla explica esa
pantalla, y **Ayuda** en el menú abre un centro de ayuda con glosario.

---

## 2. El sistema en una imagen

Consultorio Abierto tiene tres partes: el **sitio público** (lo ve cualquiera),
el **portal de terapeutas** y el **panel de coordinación**. Todo lo que cambia la
agenda o el dinero lo **pide** una terapeuta y lo **aprueba** coordinación.

```mermaid
flowchart LR
  subgraph Publico["Sitio público (sin cuenta)"]
    P1[Inicio] --> P2[Cómo agendar]
    P1 --> P3[Terapeutas]
    P1 --> P4[Solicitud de atención]
    P1 --> P5[Eventos]
  end
  subgraph Terapeuta["Portal de terapeutas"]
    T1[Mi agenda] --> T2[Confirmar hoy]
    T3[Mis usuarixs] --> T4[Ficha]
    T5[Mis solicitudes]
    T6[Mis pagos]
  end
  subgraph Coordinacion["Panel de coordinación"]
    C1[Aprobaciones]
    C2[Calendario]
    C3[Usuarixs]
    C4[Pagos]
    C5[Reportes]
  end
  P4 -- "llega como ingreso" --> C1
  T5 -- "pide cambios" --> C1
  C1 -- "aprueba: crea sesiones, pagos, altas" --> C2
  C1 --> C4
```

### Mapa de pantallas

| Sitio público | Portal de terapeutas (`/terapeuta`) | Panel de coordinación (`/admin`) |
|---|---|---|
| Inicio | Dashboard | Dashboard |
| Cómo agendar | Mi agenda | Calendario |
| Terapeutas | Confirmar hoy | Usuarixs y ficha |
| Eventos | Mis usuarixs y ficha | Terapeutas |
| Solicitud de atención | Mis solicitudes | Aprobaciones |
| Contacto | Mis pagos | Pagos |
| Aviso de privacidad | Espacios y eventos | Espacios, eventos y recordatorios |
| Iniciar sesión / Recuperar | Documentos | Reportes |
| | Mi estadística | Simulador del bot |
| | Mi cuenta | Parámetros del sistema |
| | Ayuda | Cuentas del sistema · Ayuda · Apariencia |

---

## 3. Roles y permisos

Nadie se registra solo: las cuentas las crea coordinación (la primera se crea en
la instalación).

| Rol | Quién es | Entra a | Qué hace |
|---|---|---|---|
| Persona usuaria (paciente) | Quien recibe atención | Sitio público y WhatsApp | No tiene cuenta. Pide atención, paga y recibe recordatorios. |
| Terapeuta | Quien da las sesiones | `/terapeuta` | Ve **solo** a sus personas asignadas, confirma sesiones, escribe notas y **solicita** cambios. |
| Coordinación | Quien administra | `/admin` | Todo: agenda, personas, terapeutas, pagos, aprobaciones, configuración y cuentas. |
| Lectura | Tesorería, consejo, auditoría | `/admin/reportes` | Solo ve reportes. No exporta ni cambia nada. |
| Calendario | Quien organiza espacios o eventos | `/calendario` | Ve el calendario y pide eventos. |

### ¿Quién puede hacer qué?

| Acción | Terapeuta | Coordinación | Lectura | Calendario |
|---|:---:|:---:|:---:|:---:|
| Ver sus propias sesiones | ✅ | ✅ (todas) | — | ✅ (calendario) |
| Marcar asistencia y escribir nota | ✅ | ✅ | — | — |
| Crear una sesión o una serie | Solicita | ✅ | — | — |
| Registrar un pago | Solicita | ✅ | — | — |
| Crear liga de pago en línea¹ | ✅ | ✅ | — | — |
| Cambiar cuota, dar de alta, reasignar | Solicita | ✅ | — | — |
| Aprobar o rechazar solicitudes | — | ✅ | — | — |
| Ver reportes | Los suyos | ✅ | ✅ | — |
| Exportar CSV | — | ✅ | — | — |
| Crear cuentas y cambiar parámetros | — | ✅ | — | — |
| Cambiar la apariencia (colores, fuentes, inicio) | — | ✅ | — | — |
| Usar el asistente de IA² | ✅ | ✅ | ✅ | ✅ |

¹ Solo si la organización activó el pago en línea.

² Solo si la organización lo activó. Explica las pantallas de cada rol y no hace cambios ([12](#12-asistente-de-ia)).

> [!IMPORTANT]
> "Solicita" significa que la terapeuta llena el formulario y el cambio queda
> **pendiente** hasta que coordinación lo aprueba en *Aprobaciones*. Así nadie
> mueve agenda ni dinero sin una segunda revisión.

---

## 4. Entrar, contraseña y verificación en dos pasos

### 4.1 Iniciar sesión

| Computadora | Celular |
|---|---|
| ![Pantalla de inicio de sesión en computadora](img/escritorio/login.png) | <img src="img/celular/login.png" alt="Inicio de sesión en celular" width="260"> |

1. Abre la dirección del sistema y elige **Iniciar sesión**.
2. Escribe tu **nombre de usuario** (por ejemplo `ana.morales`), no tu correo.
3. Escribe tu contraseña y presiona **Iniciar sesión**.
4. **Mantener sesión iniciada**: márcalo solo en tu propio dispositivo.

> [!TIP]
> Sin "Mantener sesión iniciada", la sesión se cierra al cerrar el navegador. Por
> seguridad también se cierra si dejas de usarla un rato.

### 4.2 Primer ingreso: cambiar la contraseña temporal

![Pantalla para cambiar la contraseña temporal](img/escritorio/cambiar-contrasena.png)

La primera vez entras con la contraseña temporal que te dio coordinación. El
sistema te lleva solo a esta pantalla:

1. Escribe una contraseña nueva (mínimo 8 caracteres; mejor una frase larga).
2. Repítela y confirma. A partir de ahí entras con tu contraseña.

### 4.3 Olvidé mi contraseña

| Computadora | Celular |
|---|---|
| ![Recuperar contraseña](img/escritorio/recuperar.png) | <img src="img/celular/recuperar.png" alt="Recuperar contraseña en celular" width="260"> |

```mermaid
flowchart TD
  A[¿Olvidaste tu contraseña?] --> B{¿Tienes acceso a tu correo?}
  B -- Sí --> C[Elige 'Olvidé mi contraseña' y escribe tu correo]
  C --> D[Abre el enlace del correo y define una nueva]
  D --> E{¿Llegó el correo?}
  E -- No --> F[Revisa spam; si no llega, pide ayuda a coordinación]
  B -- No --> F
  F --> G[Coordinación te da una contraseña temporal]
  G --> H[Al entrar, el sistema te pide cambiarla]
```

> [!WARNING]
> El enlace del correo sirve **una sola vez** y vence pronto. Si expiró, pide otro.
> Si el correo nunca llega, puede ser que la organización aún no configuró su
> servidor de correo (manual técnico, sección *Correo*).

### 4.4 Verificación en dos pasos (recomendada)

Además de la contraseña, el sistema pide un código de 6 dígitos que cambia cada
30 segundos en una app de tu celular. Aunque alguien sepa tu contraseña, no puede
entrar ni ver expedientes.

| Paso 1: activar | Paso 2: escanear el código |
|---|---|
| ![Pantalla de verificación en dos pasos](img/escritorio/seguridad-1.png) | ![Código QR para la app autenticadora](img/escritorio/seguridad-2-qr.png) |

1. Instala una app autenticadora: Google Authenticator, Microsoft Authenticator, 1Password u otra.
2. En el sistema, toca el **candado** junto a tu nombre (abajo del menú) o entra a `/seguridad`.
3. Elige **Activar verificación en dos pasos**.
4. En la app, agrega una cuenta y **escanea el código QR**. Si no puedes, escribe la clave que aparece debajo.
5. Escribe el código de 6 dígitos que muestra la app y presiona **Confirmar y activar**.

Desde entonces, después de tu contraseña el sistema pide el código.

> [!IMPORTANT]
> **Si perdiste el celular**, pide a coordinación que quite la verificación de tu
> cuenta (queda en la bitácora). Entra con tu contraseña y vuelve a activarla.

> [!NOTE]
> La clave y el código de la captura son de una base de prueba que ya no existe.

---

## 5. Sitio público: personas que buscan atención

Las personas usuarias **no tienen cuenta**. Todo pasa por el sitio público y,
si la organización lo usa, por WhatsApp.

### 5.1 Inicio

| Computadora | Celular | Menú en celular |
|---|---|---|
| ![Página de inicio](img/escritorio/publico-inicio.png) | <img src="img/celular/publico-inicio.png" alt="Inicio en celular" width="230"> | <img src="img/celular/publico-menu.png" alt="Menú abierto en celular" width="230"> |

La página de inicio presenta a la organización, sus servicios y el botón para
agendar. En celular, el menú está en el ícono ☰ de arriba a la derecha.

### 5.2 Cómo agendar

![Cómo agendar](img/escritorio/publico-como-agendar.png)

Explica el proceso completo: escribes por WhatsApp, se acuerda una cuota según tu
situación, se te asigna terapeuta y empiezas.

### 5.3 Conocer al equipo

![Directorio de terapeutas](img/escritorio/publico-terapeutas.png)

El directorio muestra a las terapeutas que coordinación marcó como públicas, con
su enfoque y especialidades.

### 5.4 Pedir atención con el formulario

| Computadora | Celular |
|---|---|
| ![Formulario de solicitud de atención](img/escritorio/publico-solicitud.png) | <img src="img/celular/publico-solicitud.png" alt="Formulario en celular" width="260"> |

1. Escribe tu nombre, cómo te gusta que te llamen y tu rango de edad.
2. Deja un teléfono (de preferencia con WhatsApp) y, si quieres, un correo.
3. Cuenta brevemente el motivo de consulta.
4. Escribe un contacto de emergencia.
5. Si tienes preferencia, elige terapeuta y días.
6. Acepta el aviso de privacidad y presiona **Enviar solicitud**.

Tu solicitud llega a coordinación como **ingreso** (ver [7.5](#75-aprobaciones-y-nuevos-ingresos)) y te contactan.

> [!IMPORTANT]
> **Menores de 18 años.** Por defecto el formulario no acepta menores y pide
> escribir a la organización. Si la organización lo permite, aparece la opción
> "< 18" y se piden los datos y el consentimiento de madre, padre o tutor.

### 5.5 Eventos

![Eventos públicos](img/escritorio/publico-eventos.png)

Talleres y actividades abiertas. Coordinación decide qué eventos son públicos.

### 5.6 Pagar en línea (si la organización lo activó)

1. Recibes una **liga de pago** por WhatsApp o correo.
2. Ábrela: te lleva a la página segura de Stripe o Mercado Pago.
3. Paga con tarjeta u otro medio que ofrezca el proveedor.
4. Listo: no tienes que mandar comprobante. El pago aparece solo en el sistema.

### 5.7 WhatsApp (si la organización lo tiene activo)

Cuando coordinación te da de alta, el asistente de WhatsApp te reconoce por tu
número y te ofrece:

| Opción | Qué pasa |
|---|---|
| Enviar comprobante de pago | Mandas la foto y queda para revisión de coordinación. |
| Solicitar cambio de horario | De una vez o permanente; coordinación lo aprueba. |
| Cancelar una cita | Queda registrada la cancelación. |

También recibes recordatorios: uno unas 48 horas antes de cada sesión y, los
lunes, el aviso de pagos de la semana si tu cuota es mayor a cero.

### 5.8 Tus datos

El **aviso de privacidad** (`/aviso-de-privacidad`) explica qué datos se guardan,
para qué y cómo pedir que se corrijan o borren (derechos ARCO).

---

## 6. Portal de terapeutas

Tu portal está en `/terapeuta`. Ves **solo** a las personas que tienes asignadas.

| Computadora | Celular | Menú en celular |
|---|---|---|
| ![Dashboard de terapeuta](img/escritorio/terapeuta-dashboard.png) | <img src="img/celular/terapeuta-dashboard.png" alt="Dashboard en celular" width="230"> | <img src="img/celular/terapeuta-menu.png" alt="Menú del portal en celular" width="230"> |

### 6.1 Dashboard

Resumen de tus personas en atención, sesiones de hoy, ingreso del mes y alertas.

> [!WARNING]
> Si aparece un aviso naranja de **sesiones sin nota**, el pago de tu corte
> semanal se congela hasta que completes esas notas.

### 6.2 Mi agenda

| Computadora | Celular |
|---|---|
| ![Mi agenda semanal](img/escritorio/terapeuta-mi-agenda.png) | <img src="img/celular/terapeuta-mi-agenda.png" alt="Mi agenda en celular" width="260"> |

Tu semana de lunes a sábado, por franjas horarias, en hora de la Ciudad de
México. Usa **Anterior** y **Siguiente** para cambiar de semana. Toca una sesión
para ver detalle y espacio. En celular los días se muestran uno debajo de otro.

### 6.3 Confirmar hoy: asistencia y notas

| Computadora | Celular |
|---|---|
| ![Confirmar sesiones del día](img/escritorio/terapeuta-confirmar.png) | <img src="img/celular/terapeuta-confirmar.png" alt="Confirmar en celular" width="260"> |

1. Al terminar cada sesión, entra a **Confirmar hoy**.
2. Marca **Asistió** o **No asistió**.
3. Escribe la nota (mínimo 100 caracteres por defecto; coordinación puede cambiarlo).
4. Si cobraste en efectivo, regístralo aquí mismo.

Arriba quedan las sesiones de hoy ya registradas; abajo, las de mañana. Puedes
confirmar con hasta 24 horas de anticipación.

### 6.4 Mis usuarixs y la ficha

| Lista | Ficha |
|---|---|
| ![Lista de personas asignadas](img/escritorio/terapeuta-mis-pacientes.png) | ![Ficha de una persona](img/escritorio/terapeuta-ficha.png) |

Cada tarjeta abre la **ficha** de la persona. En la ficha:

- **Serie semanal activa** (franja verde): día y hora fijos de la persona.
- **Datos personales** → *Proponer cambio*: pides corregir un dato.
- **Proceso** → *Cuota*, *Alta*, *Reasignar*, *Editar*: cada botón crea una solicitud.
- **Documentos** → *Subir*: adjunta archivos al expediente.
- **Sesiones recientes** y **Pagos recientes**.
- **Nueva sesión** y **Nueva serie** (arriba a la derecha): piden sesiones a coordinación.

### 6.5 Crear una liga de pago en línea

![Pagos recientes con el botón Crear liga de pago](img/escritorio/terapeuta-ficha-pagos.png)

Solo aparece si la organización activó el pago en línea.

1. En la ficha, ve a **Pagos recientes**.
2. Revisa el monto (viene la cuota de la persona) y presiona **Crear liga de pago**.
3. La liga se copia sola: pégala en WhatsApp o en un correo.
4. Cuando la persona paga, el pago aparece **verificado** y con el mismo reparto que una transferencia.

| Estado de la liga | Significa |
|---|---|
| Esperando pago | La persona aún no paga. |
| Pagado | El proveedor confirmó el pago y ya está registrado. |
| No se pudo cobrar | La tarjeta fue rechazada o el cobro se canceló. |

### 6.6 Mis solicitudes

![Mis solicitudes](img/escritorio/terapeuta-mis-solicitudes.png)

Todo lo que cambia la agenda o el dinero: nueva sesión, serie semanal, cambio de
horario, alta, pago, cambio de cuota o reasignación. Aquí ves si cada solicitud
está **pendiente**, **aprobada** o **rechazada** (con el motivo).

```mermaid
stateDiagram-v2
  [*] --> Pendiente: la terapeuta la envía
  Pendiente --> Aprobada: coordinación aprueba
  Pendiente --> Rechazada: coordinación rechaza (con motivo)
  Pendiente --> Cancelada: se cancela antes de revisarla
  Pendiente --> Vencida: pasan 7 días sin respuesta
  Aprobada --> [*]: el sistema aplica el cambio
```

### 6.7 Mis pagos

![Mis pagos](img/escritorio/terapeuta-pagos.png)

Tu parte de cada pago y tus cortes semanales. La **política de saldo** define qué
pasa con el efectivo que cobraste:

| Política | Qué pasa con el efectivo |
|---|---|
| Arrastrar | Se acumula y se descuenta en el siguiente corte. |
| Liquidar | Se deposita a la organización cada semana. |

### 6.8 Espacios, eventos, documentos y estadística

| Espacios | Eventos |
|---|---|
| ![Disponibilidad de espacios](img/escritorio/terapeuta-consultorios.png) | ![Eventos del centro](img/escritorio/terapeuta-eventos.png) |

| Documentos | Mi estadística |
|---|---|
| ![Documentos compartidos](img/escritorio/terapeuta-documentos.png) | ![Estadística personal](img/escritorio/terapeuta-mi-estadistica.png) |

- **Espacios**: revisa la disponibilidad antes de pedir una sesión.
- **Eventos**: cierres, talleres y reuniones del centro.
- **Documentos**: lo que coordinación te comparte; si alguno pide firma, fírmalo en pantalla.
- **Mi estadística**: sesiones por mes, ingresos acumulados y asistencia.

### 6.9 Mi cuenta

![Mi cuenta](img/escritorio/terapeuta-cuenta.png)

Cambia tu contraseña (te pide la actual). La verificación en dos pasos se maneja
desde el **candado** del menú ([4.4](#44-verificación-en-dos-pasos-recomendada)).

---

## 7. Panel de coordinación

Tu panel está en `/admin`.

### 7.1 Dashboard

| Computadora | Celular | Menú en celular |
|---|---|---|
| ![Dashboard de coordinación](img/escritorio/admin-dashboard.png) | <img src="img/celular/admin-dashboard.png" alt="Dashboard en celular" width="230"> | <img src="img/celular/admin-menu.png" alt="Menú del panel en celular" width="230"> |

| Tarjeta | Qué cuenta |
|---|---|
| Usuarixs en atención | Personas activas hoy. |
| Nuevos este mes | Altas del mes. |
| Sesiones esta semana | Sesiones agendadas de lunes a sábado. |
| Ingreso semanal | Pagos registrados en la semana. |
| Recibos pendientes | Transferencias sin verificar. |
| Aprobaciones pendientes | Solicitudes esperando tu revisión. |

Debajo están la agenda de la semana, las aprobaciones pendientes y los
*onboardings* incompletos (personas a las que les faltan datos).

### 7.2 Calendario

| Semana | Nueva sesión |
|---|---|
| ![Calendario semanal](img/escritorio/admin-calendario.png) | ![Ventana para crear una sesión](img/escritorio/admin-calendario-nueva-sesion.png) |

Muestra la semana pasada, esta y las dos siguientes. Cada sesión lleva el color
de su terapeuta.

**Crear una sesión**

1. Presiona **Nueva sesión**.
2. Elige persona, terapeuta, fecha, duración y espacio.
3. El sistema solo te ofrece horarios en que el espacio está libre.
4. Presiona **Crear sesión**.

**Crear una serie** (por ejemplo, todos los lunes a las 10:00): presiona
**Agendar recurrente**, elige cada cuántas semanas y cuántas sesiones; antes de
crearla ves cuántas se generarán.

> [!TIP]
> Si la terapeuta ya tiene otra sesión a esa hora, el sistema lo marca con ⚠.
> Puedes agendar igual confirmándolo. Las salas virtuales **ilimitadas** no
> generan conflicto de espacio.

### 7.3 Usuarixs y ficha

| Lista | Ficha |
|---|---|
| ![Lista de usuarixs](img/escritorio/admin-pacientes.png) | ![Ficha completa en coordinación](img/escritorio/admin-ficha.png) |

Alta, edición y egreso. El **nombre preferido** es el que aparece en calendario y
WhatsApp. El estado **De alta** archiva sin borrar. La ficha de coordinación
muestra además el historial de notas, la fuente (formulario, WhatsApp) y los
documentos que faltan (por ejemplo INE o carta de acuerdo).

![Pagos de la ficha con liga de pago](img/escritorio/admin-ficha-pagos.png)

### 7.4 Terapeutas

![Equipo de terapeutas](img/escritorio/admin-terapeutas.png)

Datos, tarifa, color en el calendario, si aparece en el sitio público y su
política de saldo.

### 7.5 Aprobaciones y nuevos ingresos

| Pendientes | Ingresos del formulario |
|---|---|
| ![Solicitudes pendientes](img/escritorio/admin-aprobaciones.png) | ![Nuevos ingresos](img/escritorio/admin-aprobaciones-ingresos.png) |

Cada tarjeta muestra **Antes** y **Solicitado**, quién lo pidió y cuándo vence.

| Al aprobar… | El sistema… |
|---|---|
| Un pago | Crea el registro con el reparto organización/terapeuta correcto. |
| Una serie | Crea todas sus sesiones. |
| Una sesión | Descarta solas las reservas de espacio que chocaban. |
| Un cambio de cuota | Guarda la cuota nueva en la ficha. |
| Un alta (egreso) | Cambia a la persona al estado **De alta**; su historial se conserva. |
| Un ingreso | Crea a la persona; luego le asignas terapeuta y cuota. |

Lo rechazado queda en el **Historial** con su motivo. **Pre-autorizar** registra
de antemano el teléfono de alguien que va a escribir por WhatsApp, con su
terapeuta y su cuota, para que el asistente la reconozca y la dé de alta sola.

### 7.6 Pagos

| Computadora | Celular |
|---|---|
| ![Pagos](img/escritorio/admin-pagos.png) | <img src="img/celular/admin-pagos.png" alt="Pagos en celular" width="260"> |

Todos los pagos. Verifica transferencias (insignia naranja = sin verificar),
revisa el reparto y descarga comprobantes. El efectivo queda como adeudo de la
terapeuta hasta su corte semanal. Los pagos en línea llegan ya verificados, con la
nota "Pago en línea" y el proveedor.

```mermaid
flowchart LR
  A[Sesión atendida] --> B{¿Cómo pagó?}
  B -- Transferencia --> C[Comprobante] --> D[Coordinación verifica]
  B -- Efectivo --> E[La terapeuta lo registra] --> F[Adeudo hasta el corte]
  B -- Liga en línea --> G[El proveedor confirma] --> H[Pago verificado automático]
  D --> I[Reparto organización / terapeuta]
  F --> I
  H --> I
  I --> J[Corte semanal]
```

### 7.7 Espacios y eventos

| Espacios | Eventos |
|---|---|
| ![Espacios](img/escritorio/admin-consultorios.png) | ![Eventos](img/escritorio/admin-eventos.png) |

- **Espacios**: alta de consultorios, salas y salas virtuales. Desactiva uno para que no aparezca al agendar.
- **Eventos**: cierres, talleres y reuniones; decide si son públicos.

### 7.8 Recordatorios

![Recordatorios](img/escritorio/admin-recordatorios.png)

Lo que el asistente de WhatsApp envía solo (lunes 9:00, pagos de la semana; cada
hora, sesiones dentro de 48 horas) y tus recordatorios internos.

### 7.9 Simulador del bot

![Simulador del asistente de WhatsApp](img/escritorio/admin-simulador.png)

Prueba conversaciones con el asistente de WhatsApp sin tocar datos reales.

### 7.10 Reportes y exportación

![Reportes](img/escritorio/admin-reportes.png)

Cifras del mes en curso, del trimestre y del año: ingresos y sesiones atendidas
de cada periodo, más cuántas usuarixs están en atención y cuántas tienen cuota
gratuita. Abajo hay tres gráficas: sesiones atendidas por terapeuta en el año,
usuarixs con cuota y con tarifa libre, e ingresos de los últimos 6 meses.

Los periodos son fijos: no hay vista por semana ni filtro por fechas o por
terapeuta. El corte (parte bruta, adeudo de efectivo y neto a depositar) está en
*Pagos*, donde eliges el periodo y la terapeuta. Esta pantalla no tiene botón para exportar.

Solo coordinación puede exportar a CSV. Los botones están en cada pantalla:
**Exportar sesiones** en *Calendario*, **Exportar eventos** en *Eventos*,
**Exportar CSV** en *Terapeutas* y en *Usuarixs*, y **Exportar** en *Pagos*.

> [!WARNING]
> Los CSV contienen datos personales. Cada exportación queda en la bitácora,
> también la de *Pagos*, aunque el archivo se arme en tu navegador.
> Guárdalos cifrados y bórralos cuando ya no los necesites. Por defecto no incluyen
> motivo, notas ni contacto de emergencia.

### 7.11 Parámetros del sistema

![Parámetros del sistema](img/escritorio/admin-configuracion.png)

Cuota base, umbral de tarifa, porcentajes de reparto, mínimo de caracteres de las
notas y políticas de corte. Arriba está el **idioma general de la plataforma**: el de
quien no ha elegido uno y el de los mensajes para otras personas (sección 15).

> [!IMPORTANT]
> Los cambios aplican desde el **siguiente corte**, nunca hacia atrás.

### 7.12 Cuentas del sistema

![Cuentas del sistema](img/escritorio/admin-usuarios.png)

1. **Crear cuenta**: nombre, usuario, correo, teléfono, rol, idioma (opcional) y una contraseña temporal. Una terapeuta debe quedar ligada a su registro de terapeuta.
2. La persona entra y el sistema le pide cambiar la contraseña ([4.2](#42-primer-ingreso-cambiar-la-contraseña-temporal)).
3. **Desactivar** en vez de borrar: conserva el historial y corta el acceso de inmediato.
4. **Cambiar contraseña**: asigna una temporal a quien no recibe el correo.
5. **Quitar verificación en dos pasos**: para quien perdió su celular. Queda en la bitácora.

### 7.13 Ayuda

![Centro de ayuda](img/escritorio/admin-ayuda.png)

Glosario y explicación de cada pantalla, con las palabras de tu nicho.

### 7.14 Apariencia: colores, fuentes y secciones de inicio

Aquí decides cómo se ve el sistema, sin programar: el sitio público, el portal de
terapeutas y el panel cambian juntos. Solo coordinación (superadmin) entra.

![Editor de apariencia con un tema elegido y su vista previa](img/escritorio/apariencia-1-tema.png)

La pantalla tiene dos partes: a la izquierda eliges, a la derecha ves una
**vista previa** del sitio con tus cambios. Nada cambia para el público hasta que
guardas.

```mermaid
flowchart LR
  A[Elige un tema] --> B[Ajusta colores y fuentes]
  B --> C[Ordena las secciones de inicio]
  C --> D{¿Te gusta la vista previa?}
  D -- No --> E[Deshacer cambios]
  E --> A
  D -- Sí --> F[Guardar cambios]
  F --> G[El sitio se actualiza en unos segundos]
```

**Paso a paso**

1. Entra a **Apariencia** (menú, sección *Configuración*).
2. **Tema**: toca uno para usarlo como punto de partida. Cada tema trae colores,
   fuentes y forma de las esquinas.
3. **Colores**: toca el cuadro de color para elegir, o escribe el código (por
   ejemplo `#3F6B57`). Son seis: acento (botones y enlaces), texto, fondo,
   tarjetas, bordes y texto secundario.
4. **Tipografía**: elige la fuente de los títulos y la del texto. Debajo de cada
   lista ves una muestra. Puedes poner los títulos en mayúsculas.
5. **Forma**: esquinas rectas, suaves o redondas en botones y tarjetas.
6. **Secciones de inicio**: sube o baja cada sección con las flechas y quita la
   palomita a las que no quieras mostrar.
7. Revisa la vista previa y toca **Guardar cambios**. Abre **Ver sitio** para
   comprobarlo.

![Secciones de inicio: Servicios subió y Misión y cuotas quedó oculta](img/escritorio/apariencia-2-inicio.png)

**Los temas incluidos**

| Tema | Cómo se ve | Para quién |
|---|---|---|
| **Salvia** (por defecto) | Verde salvia, blanco hueso y títulos con serif | Consultorios y organizaciones que buscan calma |
| **Bruma** | Azul y gris, letra moderna | Clínicas con imagen sobria y profesional |
| **Arcilla** | Terracota y crema, esquinas redondas | Prácticas cercanas y cálidas |
| **Lavanda** | Lila profundo sobre blanco | Espacios de bienestar |
| **Noche** | Fondo azul noche con acento dorado | Quien prefiere pantallas oscuras |

| Bruma | Arcilla | Lavanda | Noche |
|---|---|---|---|
| ![Inicio con el tema Bruma](img/escritorio/tema-bruma.png) | ![Inicio con el tema Arcilla](img/escritorio/tema-arcilla.png) | ![Inicio con el tema Lavanda](img/escritorio/tema-lavanda.png) | ![Inicio con el tema Noche](img/escritorio/tema-noche.png) |

**Ejemplos de uso**

- *Usar los colores de tu logotipo*: elige el tema más parecido y cambia solo el
  **acento** por el color principal de tu logotipo.
- *Una página de inicio más corta*: oculta *Misión y cuotas* y sube *Servicios*.
- *Sin donativos*: la sección *Donativos* solo aparece si están encendidos; aquí
  además puedes ocultarla.

> [!TIP]
> Si aparece un aviso amarillo ("se lee poco"), ese color tiene poco contraste y a
> algunas personas les costará leer. Ajústalo antes de guardar.

> [!NOTE]
> **Deshacer cambios** regresa a lo último que guardaste. **Volver al tema
> original** pone el tema Salvia (todavía puedes no guardar). Un color mal escrito
> no se guarda: el sistema te avisa.

---

## 8. Roles de lectura y de calendario

| Rol | Entra a | Puede | No puede |
|---|---|---|---|
| Lectura | Reportes | Ver las cifras del mes, el trimestre y el año | Exportar o cambiar cualquier dato |
| Calendario | `/calendario` | Ver el calendario y pedir eventos | Ver expedientes o pagos |

Los dos pueden activar la verificación en dos pasos en `/seguridad`.

---

## 9. Recorridos completos (ejemplos de uso)

### 9.1 De la solicitud a la primera sesión

```mermaid
sequenceDiagram
  actor Paula as Paula (busca atención)
  participant Sitio as Sitio público
  actor Coord as Coordinación
  actor Ana as Ana (terapeuta)
  Paula->>Sitio: Llena la solicitud de atención
  Sitio->>Coord: Llega a Aprobaciones › Ingresos
  Coord->>Coord: Aprueba y asigna a Ana con cuota de $200
  Coord->>Coord: Agenda una serie: lunes 10:00
  Ana->>Ana: Ve a Paula en Mis usuarixs y en Mi agenda
  Note over Paula,Ana: Lunes: primera sesión
  Ana->>Ana: Confirmar hoy › Asistió + nota
```

1. **Paula** llena el formulario ([5.4](#54-pedir-atención-con-el-formulario)).
2. **Coordinación** la ve en *Aprobaciones › Ingresos*, la aprueba y le asigna a Ana con cuota de $200 ([7.5](#75-aprobaciones-y-nuevos-ingresos)).
3. **Coordinación** agenda una serie semanal los lunes a las 10:00 ([7.2](#72-calendario)).
4. **Ana** ve a Paula en *Mis usuarixs* y la sesión en *Mi agenda*.
5. El lunes, Ana marca **Asistió** y escribe la nota ([6.3](#63-confirmar-hoy-asistencia-y-notas)).

### 9.2 Cobrar una sesión con liga de pago

1. Ana abre la ficha de Lucía › *Pagos recientes* › **Crear liga de pago** ($200).
2. Pega la liga en WhatsApp.
3. Lucía paga desde su celular.
4. El pago aparece **verificado** en la ficha y en *Pagos* de coordinación.

### 9.3 Cambiar la cuota de una persona

1. Ana abre la ficha de Sofía › *Proceso* › **Cuota** y propone $200 con un motivo.
2. Coordinación ve en *Aprobaciones* "Antes: $150 · Solicitado: $200" y aprueba.
3. La ficha de Sofía queda con la cuota nueva.

### 9.4 Cierre de semana (corte)

1. Coordinación revisa en *Pagos* que no queden transferencias sin verificar.
2. Ana revisa en *Dashboard* que no tenga sesiones **sin nota**.
3. Coordinación abre *Pagos*, elige la semana y presiona **Exportar**: el CSV trae la parte de cada terapeuta en cada pago.
4. Cada terapeuta ve su neto en *Mis pagos*.

---

## 10. Adaptar a tu práctica: ejemplos por nicho

El sistema sirve a cualquier práctica con citas y cuotas por persona. Quien lo
instala elige el nicho con una sola opción (`NEXT_PUBLIC_NICHO`, ver el manual
técnico). Cambian las palabras, los estados, la ayuda y la página de inicio; las
funciones son las mismas.

| Nicho | Persona atendida | Profesional | Cita | Lugar | Nota |
|---|---|---|---|---|---|
| `psicologia-comunitaria` | usuarix | terapeutx | sesión | espacio | nota clínica |
| `psicologia` | paciente | terapeuta | sesión | consultorio | nota clínica |
| `nutricion` | paciente | especialista | consulta | consultorio | nota de seguimiento |
| `fisioterapia` | paciente | fisioterapeuta | sesión | sala | nota de evolución |
| `tutorias` | estudiante | docente | clase | aula | nota de avance |
| `coaching` | cliente | coach | sesión | sala | nota de seguimiento |
| `generico` (por defecto) | cliente | profesional | sesión | sala | nota de seguimiento |

### Ejemplos de uso

| Práctica | Cómo lo usa |
|---|---|
| **Centro comunitario de psicología** | Cuotas distintas por persona según su situación, reparto 80/20 con la asociación, donativos activos y bot de WhatsApp para comprobantes. |
| **Consultorio de nutrición** | Una especialista agenda consultas quincenales con una serie cada 2 semanas; la nota de seguimiento guarda peso y metas; cobra con liga de pago antes de cada consulta. |
| **Clínica de fisioterapia** | Tres salas y cinco fisioterapeutas; el calendario evita encimar salas; cada sesión lleva nota de evolución; coordinación ve asistencia por fisioterapeuta en Reportes. |
| **Centro de tutorías** | Estudiantes con clases semanales en aulas o en sala virtual ilimitada; las docentes confirman asistencia y escriben nota de avance para las familias. |
| **Coaching profesional** | Clientes con sesiones semanales; cada coach crea su liga de pago; sin donativos. |

> [!TIP]
> En este manual verás las palabras de psicología comunitaria. En tu sistema
> aparecerán las de tu nicho, también en el bot de WhatsApp.

### Cómo pedirle a una IA que te ayude a editarlo o adaptarlo a tu negocio

Un asistente de IA (ChatGPT, Claude, Gemini, Copilot o el que uses) puede ayudarte a
decidir colores, redactar los textos del sitio o preparar los cambios para quien
programa. No necesitas saber programar: necesitas darle **buen contexto**.

```mermaid
flowchart LR
  A[1. Explica tu negocio] --> B[2. Di qué quieres cambiar]
  B --> C[3. Comparte capturas o archivos]
  C --> D[4. Pide el resultado en un formato claro]
  D --> E[5. Revisa y prueba antes de publicar]
```

**1. Qué contarle**

- Qué es tu práctica, a quién atiendes y en qué ciudad.
- Que usas **Consultorio Abierto**, un sistema de código abierto para citas.
- Qué quieres lograr ("que se vea más cálido", "que diga *paciente* y no *usuarix*").
- Qué no debe cambiar (por ejemplo, el reparto de pagos).

**2. Qué compartirle**

| Para… | Comparte |
|---|---|
| Colores y fuentes | Una captura de tu sitio y de tu logotipo |
| Textos del sitio | La captura del inicio y los textos actuales |
| Ajustes que hará quien programa | Los archivos que indica el [manual técnico](manual-tecnico.md#19-cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio) |

> [!WARNING]
> Nunca compartas contraseñas, llaves (`SUPABASE_SERVICE_ROLE_KEY`, llaves de
> Stripe o Mercado Pago), el archivo `.env` ni datos de personas atendidas.

**3. Instrucciones de ejemplo para copiar**

- *Colores*: "Tengo un consultorio de nutrición en Puebla. Mi logotipo es verde
  oliva (#6B7A2E). Uso Consultorio Abierto, que tiene un editor con 6 colores:
  acento, texto, fondo, tarjetas, bordes y texto secundario. Propón los 6 códigos
  #RRGGBB para que el texto se lea bien (contraste de 4.5 a 1 o más) y explica cada uno."
- *Textos*: "Redacta el título, el texto principal, la misión y seis servicios para
  la página de inicio de un centro de tutorías para secundaria. Tono cercano, sin
  exagerar. Cada servicio con título corto y una frase."
- *Tipo de práctica*: "Quiero usar Consultorio Abierto para una escuela de música.
  ¿Qué palabras usarías para persona atendida, profesional, cita, lugar y nota?"

**4. Antes de publicar**

1. Pega los colores en **Apariencia** y revisa la vista previa: si sale un aviso de
   contraste, pide a la IA otra opción.
2. Lee los textos en voz alta: que digan lo que de verdad ofreces.
3. Los cambios de código pásalos a quien programa con la lista de revisión del
   manual técnico: no se publican sin probarlos.

---

## 11. Usarlo en el celular

Todo el sistema funciona en celular, tableta y computadora, en cualquier sistema
operativo, con un navegador actualizado (Chrome, Edge, Firefox o Safari de 2023
en adelante).

| Portal de terapeutas | Panel de coordinación | Calendario |
|---|---|---|
| <img src="img/celular/terapeuta-mis-pacientes.png" alt="Mis usuarixs en celular" width="230"> | <img src="img/celular/admin-aprobaciones.png" alt="Aprobaciones en celular" width="230"> | <img src="img/celular/admin-calendario.png" alt="Calendario en celular" width="230"> |

- **Terapeutas**: abajo hay una barra con Agenda, Usuarixs, Confirmar y Solicitudes; el resto está en ☰.
- **Coordinación**: el menú completo está en ☰.
- Las tablas anchas se deslizan de lado con el dedo.

> [!TIP]
> En el celular puedes agregar el sistema a tu pantalla de inicio desde el menú
> del navegador ("Agregar a pantalla de inicio") para abrirlo con un toque.

---

## 12. Asistente de IA

Si tu organización lo activó, en el panel aparece el botón **Asistente** abajo a la
derecha. Es un chat que te explica cómo usar el sistema y te ayuda a redactar
textos (avisos, recordatorios, mensajes). No ve los datos del sistema ni hace
cambios por ti: te dice los pasos para que tú los hagas.

| Coordinación en computadora | Coordinación en celular |
|---|---|
| ![Asistente abierto en el panel de coordinación](img/escritorio/asistente.png) | <img src="img/celular/asistente.png" alt="Asistente en celular" width="260"> |

| Terapeuta en computadora | Terapeuta en celular |
|---|---|
| ![Asistente abierto en el portal de terapeutas](img/escritorio/asistente-profesional.png) | <img src="img/celular/asistente-profesional.png" alt="Asistente del portal en celular" width="260"> |

*Las capturas muestran el modo de prueba: la respuesta es un texto fijo, no la de un
modelo de IA. Con el asistente activado de verdad, la respuesta explica los pasos.*

### 12.1 Cómo usarlo

1. Entra a tu panel y toca **Asistente** (en celular está arriba de la barra inferior).
2. Escribe tu pregunta y toca **Enviar** (o la tecla Enter; Shift + Enter hace un
   salto de línea). Con el chat vacío también puedes tocar una de las preguntas de
   ejemplo.
3. Lee la respuesta y sigue los pasos en tu pantalla.
4. Para empezar de cero toca **Nueva conversación** (la flecha circular, arriba; aparece cuando ya hay mensajes). Para
   cerrarlo toca **X** o la tecla Esc.

La conversación no se guarda: se borra al recargar la página o cerrar la pestaña.

### 12.2 Qué preguntarle

| Si eres… | Ejemplos |
|---|---|
| Coordinación | "¿Cómo registro un pago?", "¿Qué significa En pausa?", "¿Cómo agendo una serie semanal de sesiones?", "Redacta un aviso de cierre por vacaciones del 24 al 26 de diciembre." |
| Terapeuta | "¿Cómo confirmo una cita?", "¿Qué pasa si no escribo la nota clínica?", "Ayúdame a redactar un recordatorio de sesión para mañana a las 5 pm." |
| Lectura | "¿Qué son las cuotas gratuitas del reporte?", "¿Qué muestra el corte semanal?" |
| Calendario | "¿Cómo solicito un evento?", "¿Quién aprueba mis solicitudes de evento?" |

En otros tipos de práctica el asistente usa sus palabras: en nutrición, "¿Cómo
cambio la cuota de un paciente?"; en tutorías, "Redacta un aviso para estudiantes
sobre el cambio de salón del jueves".

### 12.3 Qué no hace

- **No ve tus datos.** No sabe qué citas, pagos o personas hay. Si preguntas por algo
  concreto ("¿cuándo es la próxima sesión de Ana?"), te dice en qué pantalla verlo.
- **No hace cambios.** No agenda, no registra pagos, no aprueba ni borra nada.
- **No da orientación clínica** ni diagnósticos: solo ayuda con el uso del sistema y
  la parte administrativa.
- **Puede equivocarse.** Si algo no cuadra con lo que ves, revisa el botón **?** de la
  pantalla o pregunta a coordinación.

> [!WARNING]
> **No escribas datos personales** de las personas usuarias (nombres, teléfonos,
> motivos de consulta, notas). Según cómo lo configuró tu organización, lo que
> escribes se envía a un proveedor de IA o se procesa en el servidor de la
> organización; el aviso de arriba del chat te dice cuál. Para pedir un texto usa
> espacios en blanco: "Redacta un recordatorio para [nombre] el [día]".

### 12.4 Qué ve cada rol

El asistente solo explica las pantallas que tu cuenta puede abrir, y sabe en qué
pantalla estás.

| Rol | Le explica | Si preguntas por otra cosa |
|---|---|---|
| Coordinación | Todo el panel de coordinación | Puede preguntar por cualquier pantalla del panel |
| Terapeuta | Solo su portal (agenda, confirmar, usuarixs, solicitudes, pagos…) | Responde que no está disponible para tu cuenta y que lo pidas a coordinación |
| Lectura | Solo reportes | Igual |
| Calendario | Solo el calendario y las solicitudes de evento | Igual |

### 12.5 Si no está activado o no responde

- **No está activado:** solo coordinación ve el botón; al abrirlo, explica que falta
  activarlo y qué revisar. Lo activa quien instaló el sistema (manual técnico,
  *Asistente de IA*). El resto del equipo no ve el botón.
- **"Vas muy rápido":** cada persona puede hacer 20 preguntas por minuto. Espera un
  minuto.
- **"El asistente no pudo responder":** avisa a quien administra el sistema; la causa
  está en la configuración del proveedor.

---

## 13. Solución de problemas

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| "Usuario o contraseña incorrectos" | Escribiste el correo en vez del usuario, o hay un error de mayúsculas | Usa tu **nombre de usuario**; si no lo recuerdas, pregúntale a coordinación. |
| "Demasiados intentos" | Muchos intentos fallidos seguidos | Espera 15 minutos o pide una contraseña temporal. |
| No llega el correo de recuperación | Spam o correo sin configurar | Revisa spam; si no llega, pide una contraseña temporal a coordinación. |
| "El código no es correcto" (dos pasos) | El código ya cambió o la hora del celular está mal | Usa el código del momento y pon la hora del celular en automático. Tras 5 intentos espera 5 minutos. |
| "Tu cuenta está inactiva" | Coordinación desactivó la cuenta | Pide que la reactive. |
| No aparece el horario que quería | El espacio ya está ocupado | Elige otro espacio o la sala virtual. |
| Registré un pago y no aparece | Espera aprobación | Revisa *Mis solicitudes*. |
| Mi corte está congelado | Hay sesiones sin nota | Completa las notas en *Confirmar hoy*. |
| No veo el botón "Crear liga de pago" | El pago en línea no está activo | Quien instaló el sistema lo activa (manual técnico, *Pago en línea*). |
| La liga dice "No se pudo cobrar" | Tarjeta rechazada o pago cancelado | Crea una liga nueva o usa otro medio. |
| No veo el botón "Asistente" | El asistente de IA no está activado | Pídelo a coordinación; lo activa quien instaló el sistema (manual técnico, *Asistente de IA*). |

---

## 14. Preguntas frecuentes

**¿Puedo usarlo en el celular?** Sí, ver [11](#11-usarlo-en-el-celular).

**¿Las personas usuarias necesitan cuenta?** No. Usan el sitio público y WhatsApp.

**¿Una terapeuta puede ver a personas de otras terapeutas?** No. Solo ve a las suyas.

**¿Qué pasa si me equivoco al confirmar una sesión?** Pide a coordinación que la corrija; el cambio queda en la bitácora.

**¿Se borran los datos al dar de alta a una persona?** No. Queda archivada (estado **De alta**) con su historial.

**¿Por qué una terapeuta no puede agendar directo?** Para que agenda y dinero pasen por una segunda revisión de coordinación.

**¿Es obligatorio el pago en línea?** No. Es opcional y lo decide la organización.

**¿Dónde veo cuánto me toca de cada pago?** En *Mis pagos*.

**¿Cómo cambio las palabras (paciente, sesión…)?** Eligiendo el nicho en la instalación ([10](#10-adaptar-a-tu-práctica-ejemplos-por-nicho)).

**¿Puedo cambiar los colores y las fuentes sin programar?** Sí, en *Apariencia* ([7.14](#714-apariencia-colores-fuentes-y-secciones-de-inicio)).

**¿Puedo poner mi logotipo?** El sistema muestra la inicial del nombre en el color de acento. Para un logotipo en imagen, quien programa cambia un archivo (manual técnico, *Apariencia*).

**¿El asistente de IA ve los expedientes o puede hacer cambios?** No. Solo explica cómo usar el sistema y ayuda a redactar textos ([12](#12-asistente-de-ia)).

**¿Una IA puede ayudarme a adaptarlo?** Sí, con buen contexto y revisando antes de publicar ([guía](#cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)).

---

## 15. Idioma: cambiarlo y corregir una traducción

La app está en español, inglés, chino simplificado, japonés, portugués y alemán, con
variantes para Latinoamérica, Reino Unido y Portugal.

**Cambiar de idioma.** Usa el selector de idioma (ícono de traducción). En el panel
está al pie del menú lateral, arriba de tu nombre; también aparece debajo del
formulario para entrar y al pie del sitio público. Con tu sesión iniciada, la elección
se guarda en tu cuenta y te sigue en cualquier equipo o navegador. Sin sesión, se
guarda solo en ese navegador.

- Quien no ha elegido ve el idioma general de la plataforma, que elige coordinación en
  *Configuración*. Si coordinación no eligió uno, se usa el de la instalación
  ([manual técnico, *Idiomas*](manual-tecnico.md#idiomas)); si tampoco se fijó, es español de México.
- Coordinación puede fijar el idioma de una cuenta al crearla o editarla en *Usuarios*
  (campo *Idioma*), para que la persona entre desde el primer día en su idioma. Después
  cada quien cambia el suyo con el selector. Si la persona tiene una sesión abierta, el
  cambio le llega en máximo 10 minutos.
- Fechas y números siguen el idioma elegido; la moneda (MXN) y la zona horaria no cambian.
- Lo que el sistema guarda o prepara para otra persona (por ejemplo, el resumen de
  una solicitud en *Aprobaciones*) sale en el idioma general de la plataforma, no en el tuyo.
- El bot de WhatsApp sigue en español. El correo para recuperar la contraseña es el
  mismo para toda la instalación: sale en el idioma en que se instaló su plantilla.

**Corregir una traducción.** Las traducciones se hicieron con ayuda de IA y falta que
las lea una persona nativa. Si un texto suena raro o está mal, abre un issue en GitHub
con la pantalla, el texto que ves y cómo debería decir. Quien programa lo corrige en
el catálogo de ese idioma, `web/src/idiomas/<idioma>.json` ([manual técnico, *Idiomas*](manual-tecnico.md#idiomas)).

---

## 16. Glosario

| Término | Significado |
|---|---|
| Acento | Color principal de botones, enlaces y detalles. Se cambia en *Apariencia*. |
| Alta / egreso | Cierre formal del proceso de una persona. Su historial se conserva. |
| Aprobación | Revisión de coordinación a una solicitud de terapeuta. |
| Asistente de IA | Chat del panel que explica cómo usar el sistema y ayuda a redactar textos. No ve datos ni hace cambios. |
| Bitácora | Registro de quién hizo qué y cuándo (cambios, exportaciones, accesos). |
| Corte semanal | Cálculo de lo que corresponde a cada terapeuta en la semana. |
| Contraste | Qué tanto se distingue un color de otro. Con poco contraste el texto se lee mal. |
| Cuota | Lo que paga una persona por sesión. Puede ser $0 (lugar sin costo). |
| Ficha | Expediente de una persona: datos, proceso, notas, sesiones, pagos y documentos. |
| Ingreso | Solicitud de atención que llega del formulario público. |
| Liga de pago | Enlace para pagar en línea con Stripe o Mercado Pago. |
| Nicho | Tipo de práctica (psicología, nutrición, tutorías…). Cambia las palabras del sistema. |
| Nota | Registro escrito después de cada sesión (clínica, de seguimiento, de avance…). |
| Onboarding | Datos iniciales que faltan de una persona recién dada de alta. |
| Política de saldo | Qué pasa con el efectivo que cobra una terapeuta (arrastrar o liquidar). |
| Pre-autorizar | Registrar de antemano a alguien que escribirá por WhatsApp para que el asistente la dé de alta. |
| Reparto | División de cada pago entre la organización y la terapeuta. |
| Serie | Sesiones que se repiten cada cierto número de semanas, mismo día y hora. |
| Tema | Conjunto de colores, fuentes y esquinas que se elige en *Apariencia*. |
| Verificación en dos pasos | Código del celular que se pide además de la contraseña. |
