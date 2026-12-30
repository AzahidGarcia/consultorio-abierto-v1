# Decisiones por defecto

**Español** · [English](en/DECISIONES.md) · [简体中文](zh-CN/DECISIONES.md) · [日本語](ja/DECISIONES.md) · [Português](pt-BR/DECISIONES.md) · [Deutsch](de/DECISIONES.md)

Cómo viene configurado Consultorio Abierto al instalarlo y por qué. Cada decisión
se puede cambiar sin tocar código (salvo donde se dice); aquí se explica dónde.
Regla general: **el valor por defecto es el más seguro** y quien instala decide si
lo abre.

| # | Decisión | Valor por defecto | Dónde se cambia |
|---|---|---|---|
| 1 | Tipo de práctica | `generico` | `NEXT_PUBLIC_NICHO` (y `NICHO` del bot) |
| 2 | Pago en línea | Apagado | `PAGOS_EN_LINEA` y llaves del proveedor |
| 3 | Menores de 18 en el formulario público | No se aceptan en línea | `NEXT_PUBLIC_ACEPTA_MENORES=true` |
| 4 | CSV de personas atendidas | Sin motivo, notas ni contacto de emergencia | `EXPORTAR_DATOS_SENSIBLES=true` |
| 5 | Primera cuenta de coordinación | Solo con `CLAVE_INSTALACION` en `/instalar` | Variable del hosting |
| 6 | Instalación de la base | Un archivo SQL para pegar | `supabase/instalacion-completa.sql` |
| 7 | Hosting y proveedores | Los elige quien instala | README, "Dónde publicarlo" |
| 8 | Respaldos automáticos | Apagados | Secretos `RESPALDO_DB_URL` y `RESPALDO_CLAVE` en GitHub |
| 9 | Librerías del bot | Actualizadas a versiones con parches | `bot/requirements.txt` |
| 10 | Aviso de privacidad | Plantilla | Variables de datos legales y revisión de un abogado |
| 11 | Orden de las ramas | `refactor/logica-central` → `auditoria-calidad-2026-12` → `docs-manuales-cuentas` | (ya unidas en `main`) |

---

## 1. Nicho genérico por defecto

**Por qué:** el sistema nació para una organización de psicología comunitaria,
pero la mayoría de quien lo instale no lo es. Con `generico` habla de "clientes",
"profesionales", "sesiones" y "salas", que sirven para casi cualquier práctica
con citas. El lenguaje original se conserva como `psicologia-comunitaria`.

- No cambia la base de datos: las tablas siguen llamándose `patients`,
  `therapists`, etc. El nicho solo cambia lo que se lee en pantalla.
- Lo que distingue al sistema se mantiene en todos los nichos: cuota por persona
  (incluidas gratuitas) y reparto entre organización y profesional. Para una
  práctica individual basta poner el porcentaje del profesional en 100.
- Donativos solo se muestran en `psicologia-comunitaria` (o con
  `NEXT_PUBLIC_DONATIVOS_ACTIVOS=true`).

## 2. El pago en línea viene apagado

**Por qué:** cobrar en línea implica abrir cuenta con un proveedor, aceptar sus
comisiones y términos y manejar reembolsos. Esa decisión es de quien opera, no del
software. Apagado, el sistema funciona completo con efectivo y transferencia.

Cómo se diseñó para que encenderlo sea seguro:
- Si falta una llave, el sistema no se cae: queda sin pago en línea y lo anota
  en el log (solo nombres de variables).
- El pago se registra **solo** cuando el proveedor lo confirma, con firma
  verificada y el monto exacto; nunca por lo que diga el navegador.
- Se registra con la regla central de pagos (`registrarPago`), con el mismo
  reparto que una transferencia, y no se duplica si el aviso se repite.
- Las personas atendidas no necesitan cuenta: reciben una liga.
- Sin SDKs (solo `fetch` y `node:crypto`): menos dependencias que mantener.

## 3. Menores de edad: no se aceptan en línea por defecto

**Por qué:** en México, tratar datos de salud de una persona menor de edad
requiere el consentimiento de quien ejerce la patria potestad o tutela, y el
formulario público no puede comprobar la edad ni la relación. Por defecto la
opción "< 18" no aparece y el formulario pide contactar a la organización, que
puede registrar a la persona en el panel después de hablar con su tutor.

Con `NEXT_PUBLIC_ACEPTA_MENORES=true` el formulario acepta menores y **exige**
nombre y teléfono de madre, padre o tutor y su casilla de consentimiento; el
servidor lo valida aunque alguien salte el formulario, y se guarda la fecha del
consentimiento (`guardian_consent_at`). Consulta a un abogado antes de activarlo.

## 4. CSV sin datos sensibles por defecto

**Por qué:** un archivo descargado sale de los permisos y de la bitácora del
sistema: se puede reenviar, quedar en una laptop o en una carpeta compartida.
El CSV de personas atendidas trae lo necesario para operar (nombre, contacto,
estado, cuota, profesional) y deja fuera motivo de consulta, notas de
coordinación y contacto de emergencia. Con `EXPORTAR_DATOS_SENSIBLES=true` se
incluyen. Solo coordinación puede exportar y cada exportación queda registrada.

## 5. Primera cuenta con clave de instalación

**Por qué:** un sistema recién desplegado no tiene cuentas. Si `/instalar`
dejara crear la primera sin más, cualquiera que encontrara la URL antes que tú
se quedaría con el control. Por eso pide `CLAVE_INSTALACION` (que solo conoce
quien configuró el hosting), limita los intentos y desaparece en cuanto existe
una cuenta de coordinación.

## 6. Instalación de la base en un solo archivo

**Por qué:** la CLI de Supabase requiere terminal y Docker. Pegar un archivo en
el SQL Editor no. El archivo se genera de `supabase/migrations/` y CI revisa que
esté al día. Lleva un `COMMIT` entre migraciones porque el SQL Editor manda todo
como una sola consulta y algunos valores nuevos de enums deben confirmarse antes
de usarse. Se probó en Postgres 16 de las dos formas (de corrido y por sentencias).

## 7. Hosting y proveedores los elige quien instala

El proyecto funciona en cualquier hosting de Node.js. El README resume lo que
dicen hoy los planes gratuitos, con su fuente. Ojo: el plan gratuito de Vercel es
solo para uso personal o no comercial según sus términos.

## 8. Respaldos automáticos apagados

**Por qué:** guardan datos de salud. El flujo `respaldo.yml` no hace nada hasta
que se agregan sus secretos; cuando se activa, cifra cada respaldo con una
contraseña que solo tú conoces y lo conserva 7 días. Úsalo solo en un repositorio
privado. Supabase Free no hace respaldos: ver `docs/OPERACION.md`.

## 9. Librerías del bot

Se quitaron `Pillow` y `python-multipart` (el bot no las usa: menos superficie de
ataque) y se actualizaron `fastapi` a 0.125, `starlette` a 0.50 y
`python-dotenv` a 1.2.4 para tener los parches de seguridad. CI instala las
dependencias e importa el bot para comprobar que arranca. Antes de ponerlo en
producción, prueba un flujo real con WhatsApp en tu entorno de pruebas: el bot
no tiene pruebas de flujo todavía.

## 10. Aviso de privacidad: plantilla

`/aviso-de-privacidad` es una plantilla para la Ley Federal de Protección de
Datos Personales en Posesión de los Particulares. Se llena con variables
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
y **debe revisarlo un abogado** antes de abrir al público. `/instalar` avisa
mientras siga con los valores de ejemplo.

## 11. Orden de las ramas

Las tres ramas de trabajo previo eran lineales (cada una salía de la anterior),
así que se unieron en ese orden sin conflictos: lógica central, auditoría de
calidad y manuales con cuentas. El trabajo de nichos, pago en línea e instalación
se hizo encima y entró a `main` con CI en verde.

## 12. Identidad visual propia y editor de apariencia

El proyecto nació de un sistema real con marca propia. Para que la versión
abierta no copie esa identidad, se cambió por una neutra: tema claro "Salvia",
fuentes libres de Google, marca con la inicial del nombre y textos de ejemplo
nuevos. Además, cada instalación puede cambiar su apariencia sin programar en
**Panel → Apariencia** (5 temas, 6 colores, 2 fuentes, esquinas y orden de las
secciones de inicio).

- Se guarda en `system_config` (llave `apariencia`) para no crear otra tabla; la
  migración 049 deja leer al público solo esa llave.
- Los valores pasan siempre por `normalizarApariencia`: solo colores `#RRGGBB` y
  opciones fijas llegan al CSS.
- Los nombres de clases `brand-teal`, `brand-purple`… se conservaron para no
  tocar cientos de archivos; su color lo decide el tema.
- El sitio lee la apariencia con una copia de 10 segundos para no consultar la
  base en cada visita.
