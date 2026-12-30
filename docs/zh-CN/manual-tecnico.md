<!-- fuente: docs/manual-tecnico.md cec854cbb2ff -->
# 技术手册 · Consultorio Abierto

[Español](../manual-tecnico.md) · [English](../en/manual-tecnico.md) · **简体中文** · [日本語](../ja/manual-tecnico.md) · [Português](../pt-BR/manual-tecnico.md) · [Deutsch](../de/manual-tecnico.md)

> 截图里的应用界面是西班牙语。如果哪里读起来别扭，欢迎提 issue 告诉我们怎么改。

写给负责安装、部署或维护 Consultorio Abierto 的人。里面有架构图、流程图，以及安装向导的真实截图。第 4 节和第 14 节不写代码也能照着做（只用浏览器）；其余部分假定你会用终端和 Git，但不要求你熟悉这份代码。无需编程的安装方法，精简版在 README 里。

**目录**

1. [整体架构](#1-整体架构)
2. [免费技术栈及其限制](#2-免费技术栈及其限制)
3. [本地安装](#3-本地安装)
4. [生产环境安装，分步说明](#4-生产环境安装分步说明)
5. [环境变量](#5-环境变量)
6. [邮件：找回密码](#6-邮件找回密码)
7. [两步验证](#7-两步验证)
8. [备份与恢复](#8-备份与恢复)
9. [依赖地图与 `npm run impacto`](#9-依赖地图与-npm-run-impacto)
10. [测试与自动检查](#10-测试与自动检查)
11. [WhatsApp 机器人（可选）](#11-whatsapp-机器人可选)
12. [常见问题排查](#12-常见问题排查)
13. [新增业务类型](#13-新增业务类型)
14. [在线支付（可选）](#14-在线支付可选)
15. [隐私选项](#15-隐私选项)
16. [手册里的截图](#16-手册里的截图)
17. [技术术语表](#17-技术术语表)
18. [外观：主题与设计 token](#18-外观主题与设计-token)
19. [怎样请 AI 帮你修改系统，或适配你的业务](#19-怎样请-ai-帮你修改系统或适配你的业务)
20. [AI 助手](#ai-助手)
21. [语言](#语言)
22. [系统要求与兼容设备](#系统要求与兼容设备摘要)

### 快速导航：从哪里开始？

```mermaid
flowchart TD
  A["我想用 Consultorio Abierto"] --> B{"会用终端和 Git 吗？"}
  B -- 不会 --> C["无需编程的方法（README）<br/>Supabase + 托管平台一键部署"]
  C --> D["4.1 创建 Supabase 项目并粘贴 instalacion-completa.sql"]
  D --> E["4.3 用托管平台的按钮部署 Web"]
  E --> F["4.2 打开 /instalar，创建第一个账号"]
  B -- 会 --> G{"试用还是正式上线？"}
  G -- 试用 --> H["3. 用 Supabase CLI 和 Docker 在本地安装"]
  G -- 正式上线 --> I["4. 用 CLI 安装到生产环境"]
  F --> J["可选：6. 邮件 · 7. 两步验证 · 14. 在线支付 · 11. 机器人"]
  I --> J
```

> [!WARNING]
> 绝对不要在生产环境运行 `supabase/seed.sql`（它会创建密码已公开的示例账号），也绝对不要把 `service_role` 密钥放进浏览器或公开仓库。

---

## 1. 整体架构

```mermaid
flowchart LR
  N["浏览器<br/>手机、平板或电脑"] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX["proxy.ts<br/>会话、角色和两步验证"] --> PG["页面<br/>公开网站 · /admin · /terapeuta · /calendario"]
    PX --> API["/api/*<br/>检查角色和归属"]
  end
  subgraph S["Supabase（一个项目）"]
    DB[("Postgres<br/>表 · RLS · 函数")]
    AU["Auth<br/>账号 · TOTP · 邮件"]
    ST["Storage<br/>私有存储桶"]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/（可选）<br/>FastAPI + 定时任务"] --> DB
  WA["WhatsApp<br/>Evolution API"] <--> BOT
  PAY["Stripe 或 Mercado Pago<br/>（可选）"] -- 带签名的通知 --> API
```

**一个受保护的请求怎么走。** 会话会检查两次：一次在代码里，一次在数据库里。

```mermaid
sequenceDiagram
  participant B as 浏览器
  participant P as proxy.ts
  participant R as /api 路由
  participant D as Postgres (RLS)
  B->>P: 带会话 cookie 的请求
  P->>P: 会话有效吗？角色允许吗？两步验证通过了吗？
  P-->>B: 缺任何一项就跳转到 /login 或 /verificar-2fa
  P->>R: 放行
  R->>R: 检查角色，以及这条记录是否归此人所有
  R->>D: 用此人的 JWT 查询
  D->>D: RLS 按角色和治疗师筛选行
  D-->>R: 只返回允许查看的行
  R-->>B: 响应
```

**主要的表**（已简化，细节见 `supabase/migrations/`）：

```mermaid
erDiagram
  profiles ||--o| therapists : "账号属于"
  therapists ||--o{ patients : "负责"
  patients ||--o{ sessions : "拥有"
  therapists ||--o{ sessions : "提供"
  rooms ||--o{ sessions : "用于"
  patients ||--o{ recurrence_schedules : "固定会谈"
  sessions ||--o{ payments : "付款"
  patients ||--o{ cobros_en_linea : "付款链接"
  pending_approvals }o--|| patients : "关于"
  intake_submissions }o--o| therapists : "希望由其负责"
  profiles ||--o{ audit_log : "留下审计记录"
```

- **两层权限。** `/api` 的每个路由都用 TypeScript 检查角色和归属，Postgres 还会再应用 RLS：带会话的查询使用此人的 JWT。一层失效，另一层仍在保护。
- **业务规则只放在一个地方。** 收款（`web/src/lib/domain/pagos.ts`、`reglas-pago.ts`）、日期（`tiempo.ts`）、日程（`conflict-checker.ts`、`availability.ts`）、权限（`auth.ts`）和两步验证（`mfa.ts`）。其他代码都来调用它们。见第 9 节。
- **品牌和文字**在 `web/src/config/site.ts`。
- **不需要自己的服务器**：Web 运行在 serverless 服务上，其余都在 Supabase。只有机器人需要一个常驻进程。

---

## 2. 免费技术栈及其限制

以下数字于 2026 年 12 月 18 日摘自各官方页面。它们会不打招呼就变，做决定前请再核对一遍。

| 部分 | 服务 | 免费提供什么 | 需要知道什么 |
|---|---|---|---|
| 数据库、Auth 和文件 | Supabase Free | 500 MB 数据库、1 GB 文件、5 GB 流量、每月 50,000 活跃用户、2 个活跃项目 | **没有自动备份**（第 8 节）。项目**闲置 1 周后会暂停**。用应用做两步验证（TOTP）免费，短信方式不免费。 |
| 账号邮件 | 自己的 SMTP（Resend、Brevo 或 Gmail） | Resend：每月 3,000 封、每天 100 封，需要已验证的自有域名。Brevo：每天 300 封。个人 Gmail：每天最多 500 封。 | Supabase 自带的邮件**不能用于生产环境**（第 6 节）。 |
| Web | Vercel Hobby | 有月度限额的免费套餐 | 条款规定 Hobby 仅限**个人或非商业用途**。如果机构的服务收费，请向 Vercel 确认是否适用，或改用其他托管平台。 |
| Web（备选） | Cloudflare Workers Free（配合 OpenNext） | 每天 100,000 次请求 | 每次请求只有 10 ms CPU 时间：迁移之前请把整套系统测一遍。 |
| 机器人 | 任何能跑 Docker 的服务器 | — | 没有找到经过验证的可靠免费方案，因为它必须一直开着。机器人是可选的。 |
| 域名 | 任何域名注册商 | — | 每年要付费。想让邮件稳定送达，就需要它。 |

对一家有几十位治疗师、几百位患者的机构来说，Supabase 的免费套餐绰绰有余。如果上传了很多付款凭证或 INE（墨西哥选民证，当地常用的身份证件）的照片，最先用完的会是文件空间。

---

## 3. 本地安装

环境要求：Node.js 20.9 或更高版本、[Supabase CLI](https://supabase.com/docs/guides/cli) 和 Docker。

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) 本地数据库：执行迁移并写入虚构的示例数据
supabase init        # 只在第一次执行
supabase start       # 会输出本地的 URL 和密钥
supabase db reset    # 执行 supabase/migrations/* 和 supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # 粘贴 `supabase start` 输出的 URL 和密钥
npm install
npm run dev                  # http://localhost:3000
```

示例用户：`admin`（行政）、`terapeuta1` 到 `terapeuta4`、`lectura` 和 `calendario`。密码都是 `cambia-esta-clave-123`，仅限开发使用。Supabase 在本地发出的邮件可以在 Inbucket/Mailpit 里看，地址由 `supabase start` 输出。

---

## 4. 生产环境安装，分步说明

请用**两个 Supabase 项目**：一个测试，一个生产。每次改动都先在测试项目里做。

### 4.1 Supabase

1. 在 [supabase.com](https://supabase.com) 创建项目。选离用户最近的区域，把数据库密码存进密码管理器。
2. 创建数据表。任选一种方式：
   - **无需编程**：打开 `supabase/instalacion-completa.sql`，全部复制，粘贴到新项目的 *SQL Editor*，点 **Run**，只点一次。这个文件是所有迁移的合集（用 `npm run sql:instalacion` 生成；迁移之间带有 `COMMIT`，这样才能作为一条查询运行）。
   - **用 CLI**：
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # 按顺序执行 supabase/migrations/*
     ```
   > [!WARNING]
   > **不要在生产环境运行 `seed.sql`**：它会创建密码已公开的示例账号。

   要更新已有的安装，只执行新增的迁移（用 CLI，或把 `supabase/migrations/` 里每个新文件粘贴到 SQL Editor）。
3. *Authentication → URL Configuration*：
   - **Site URL**：`https://tu-dominio.org`
   - **Redirect URLs**：`https://tu-dominio.org/**`
4. 在 *Authentication* 的设置里：开启 **Secure password change**（Email 提供方），关闭 **Allow new users to sign up**。账号由行政人员创建，这样谁也不能拿公开密钥自行创建用户。
5. 配置邮件（第 6 节）和 `docs/correos/` 里的模板。
6. *Project Settings → API*：复制 URL、`anon` 密钥（公开）和 `service_role` 密钥（保密）。

### 4.2 第一个行政账号

**用安装向导（推荐）。** 先在托管平台上设置 `CLAVE_INSTALACION`（一句只有你知道的长短语），然后重新部署。接着：

1. 打开 `https://tu-dominio.org/instalar`。页面会逐项检查安装情况：绿色表示没问题，黄色建议看一下，红色必须解决。

   ![/instalar 的安装检查](../img/instalacion/instalar-1-revision.png)

2. 填写表单：安装密钥、你的姓名、登录用的用户名、邮箱，以及一个 12 个字符以上的密码。

   ![创建第一个账号的表单](../img/instalacion/instalar-2-formulario.png)

3. 点**创建行政账号**。账号直接就是已确认状态，不依赖邮件，你可以马上在 `/login` 用用户名登录。

   ![账号已创建](../img/instalacion/instalar-3-listo.png)

| 检查项 | 如果是红色或黄色 |
|---|---|
| Supabase 变量 | 缺少 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY` 或 `SUPABASE_SERVICE_ROLE_KEY`（第 5 节）。 |
| 数据库 | 没有运行 `instalacion-completa.sql`，或缺少迁移（4.1）。 |
| 行政账号 | 新安装时属于正常情况：用表单创建即可。 |
| 安装密钥 | 托管平台上缺少 `CLAVE_INSTALACION`。 |
| 网站地址 | 缺少 `NEXT_PUBLIC_SITE_URL`；在 Supabase 里也要加上（4.1 第 3 步）。 |
| 在线支付 | 可选；如果已经开启，说明缺少某个密钥（第 14 节）。 |
| 邮件（SMTP） | 从这里无法检查，请自行配置（第 6 节）。 |
| 隐私声明 | 还是模板：请填好信息，并请律师审核。 |

> [!IMPORTANT]
> 只有在还没有任何行政账号时，这个表单才存在；之后 `/instalar` 只有已登录的行政人员能看到。完成后请删除 `CLAVE_INSTALACION`。

**手动创建（备选）：**

1. *Authentication → Users → Add user*：填写邮箱和一个临时密码，并勾选 **Auto Confirm User**。
2. 复制此人的 `UID`，在 *SQL Editor* 里运行：
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. 用用户名 `coordinacion` 登录，系统会要求更换密码。之后在“系统账号”里创建其他账号。

### 4.3 Web

任何支持 Node.js 的托管平台都可以（由你选择，免费套餐对比见 README）：

1. 导入仓库，把 **Root Directory**（或 *Base directory*）设为 `web/`。
   - **Vercel**：用 README 里的按钮，或 *Add New > Project*。按其条款，Hobby 套餐仅限个人或非商业用途。
   - **Netlify**：*Add new site > Import an existing project*，*Base directory* 填 `web`（`web/netlify.toml` 里已写好构建命令）。
   - **Render**：用 README 里的按钮（会读取 `render.yaml`），或 *New > Blueprint*。
2. 配置第 5 节里的变量（必填的那些，加上 `CLAVE_INSTALACION`）。
3. 部署，然后打开 `https://tu-dominio.org/instalar`。
4. 对外开放之前，填好 `NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO` 和 `NEXT_PUBLIC_CORREO_PRIVACIDAD`，并**请律师审核** `/aviso-de-privacidad`（它只是模板）。

### 4.4 确认安装成功

- 用行政账号登录，创建一位测试治疗师，再用这个账号登录。
- 用一个真实账号点**忘记密码**：收到的邮件应该是西班牙语的。
- 给自己的账号开启两步验证，然后重新登录。
- 对**测试**项目运行权限测试（第 10 节）。

---

## 5. 环境变量

### Web（本地用 `web/.env.local`，生产环境在托管平台后台设置）

| 变量 | 用途 | 需要保密？ |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 项目的 URL | 否 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公开密钥；数据由 RLS 保护 | 否 |
| `SUPABASE_URL` | 可选：供服务器使用的同一个 URL（留空 = 用上面那个） | 否 |
| `SUPABASE_SERVICE_ROLE_KEY` | 能绕过 RLS 的密钥，只能放在服务器上 | **是** |
| `NEXT_PUBLIC_SITE_URL` | 公开网址（元数据） | 否 |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | 行政人员的 WhatsApp，只填数字，带区号 | 否 |
| `NEXT_PUBLIC_BOT_URL` | 机器人的 URL，供模拟器使用 | 否 |
| `BOT_DEMO_TOKEN` | 与机器人的 `DEMO_TOKEN` 相同 | **是** |
| `CLAVE_INSTALACION` | 在 `/instalar` 创建第一个账号用的密钥，用完就删 | **是** |
| `PAGOS_EN_LINEA` 和服务商密钥 | 见第 14 节 | **是**（密钥部分） |
| `NEXT_PUBLIC_ACEPTA_MENORES`、`EXPORTAR_DATOS_SENSIBLES` | 见第 15 节 | 否 |
| `ASISTENTE_PROVEEDOR`、`ASISTENTE_MODELO`、`ASISTENTE_LLAVE`、`ASISTENTE_URL`、`ASISTENTE_MAX_TOKENS` | 面板里的 AI 助手（可选）。见 [AI 助手](#ai-助手) | **是**（`ASISTENTE_LLAVE`） |

绝对不要给 `SUPABASE_SERVICE_ROLE_KEY` 加 `NEXT_PUBLIC_` 前缀，否则它会在浏览器里暴露。

### 业务类型与品牌（Web，可选）

这些变量让你不改代码就能调整系统。它们全是公开的（浏览器能看到），所以别把机密放在这里。留空时，会使用业务类型的值或 `web/src/config/site.ts` 里的值。

| 变量 | 用途 |
|---|---|
| `NEXT_PUBLIC_NICHO` | 业务类型：`psicologia-comunitaria`、`psicologia`、`nutricion`、`fisioterapia`、`tutorias`、`coaching` 或 `generico`（默认）。遇到不认识的值会使用 `generico`，并在控制台提示 |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`、`NEXT_PUBLIC_RAZON_SOCIAL` | 简称和法定名称 |
| `NEXT_PUBLIC_ESLOGAN`、`NEXT_PUBLIC_DESCRIPCION` | 标语和介绍（留空 = 用业务类型自带的） |
| `NEXT_PUBLIC_CIUDAD`、`NEXT_PUBLIC_CORREO_CONTACTO` | 公开的联系信息 |
| `NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD` | 隐私声明 |
| `NEXT_PUBLIC_INSTAGRAM_URL` | 完整 URL；留空则隐藏链接 |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true` 或 `false`。显示或隐藏 `/donantes` 及其链接（留空 = 由业务类型决定） |
| `NEXT_PUBLIC_DONATIVOS_CORREO`、`_BENEFICIARIO`、`_BANCO`、`_CLABE`、`_CUENTA` | 捐助信息：邮箱、收款人、银行、CLABE（墨西哥 18 位银行账号）和账户 |

`NEXT_PUBLIC_*` 变量在构建时就固定下来，所以在托管平台上修改后必须重新部署。

### 机器人（`bot/.env`）

| 变量 | 用途 |
|---|---|
| `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` | 访问数据库（保密） |
| `EVOLUTION_API_URL`、`EVOLUTION_API_KEY`、`EVOLUTION_INSTANCE_NAME` | 通过 Evolution API 连接 WhatsApp |
| `WEBHOOK_SECRET` | 必填，至少 16 个字符。用来给收到的消息签名 |
| `DEMO_TOKEN` | 必填，至少 16 个字符。必须与 `BOT_DEMO_TOKEN` 一致 |
| `DEMO_MODE` | 只在开发环境设为 `true`（启用模拟器） |
| `GOOGLE_*`、`CALENDAR_MOCK` | 可选的 Google Calendar 集成 |
| `COORDINATOR_PHONE`、`ORG_NAME`、`ORG_ADDRESS`、`BOT_NAME` | 助手使用的文字 |
| `NICHO` | 消息里的用词。与 Web 的 `NEXT_PUBLIC_NICHO` 取值相同（默认 `generico`） |
| `TERMINO_PROFESIONAL`、`TERMINO_SESION` | 可选：替换业务类型里的某个词。会谈一词要用西班牙语的阴性单数（sesión、consulta、clase、cita） |
| `NOMBRE_ORGANIZACION` | 可选：消息里显示的名称；留空则用 `ORG_NAME` |
| `SESSION_CLEANUP_HOURS` | 对话闲置多少小时后重置（24） |

---

## 6. 邮件：找回密码

**简短回答：用邮件找回密码在免费套餐里确实可行，但前提是先接上自己的邮件服务器（SMTP），它也可以是免费的。**

### 为什么需要它

Supabase 自带一个邮件服务器，但其文档说明它**不用于生产环境**：只会发给属于该 Supabase 项目团队成员的地址，而且每小时只允许 2 封。换成治疗师来申请，会看到“Email address not authorized”，永远收不到链接。

在后台配置自己的 SMTP 后，上限会提高到每小时 30 封（可在 *Authentication → Rate Limits* 调整）。

### 免费方案

| 方案 | 免费额度 | 需要什么 |
|---|---|---|
| Resend | 每月 3,000 封，每天 100 封 | 已验证的自有域名（DNS 记录） |
| Brevo | 每天 300 封 | 验证发件人；用自有域名送达率更好 |
| Gmail | 每天 500 封（个人账号） | 开启了两步验证的 Google 账号和一个应用专用密码。起步够用；正式机构最好用自有域名。 |

### 配置方法（以 Resend 为例）

1. 注册 Resend 账号，添加你的域名，并按要求创建 DNS 记录。
2. 创建一个 API key。
3. Supabase → *Authentication → Emails → SMTP Settings*：
   - Host 填 `smtp.resend.com`，端口 `465`，用户名 `resend`，密码填那个 API key。
   - 发件人：`no-responder@tu-dominio.org`，以及机构名称。
4. 安装 `docs/correos/recuperar-contrasena.html` 模板（说明见 `docs/correos/README.md`）。

### 代码里是怎么做的

1. `/recuperar` 调用 `resetPasswordForEmail`，目标地址是 `/auth/confirm`。
2. 邮件里的链接带有 `token_hash`。`web/src/app/auth/confirm/route.ts` 在服务器上验证它（`verifyOtp`），并打开一个找回密码的会话。所以即使对方在另一台设备上打开邮件，也能用。
3. 跳转到 `/cambiar-contrasena?recuperacion=1`，在那里设置新密码。

这个路由也接受 `?code=`（Supabase 的默认模板），但只能在当初提出申请的那个浏览器里用。

**账号确认**：不需要。行政人员创建的账号已经是确认状态（`web/src/app/api/users/route.ts` 里的 `email_confirm: true`），并带有临时密码。

**还没有 SMTP 的时候**，行政人员可以在“系统账号”里设置临时密码。

---

## 7. 两步验证

TOTP（身份验证器应用生成的验证码）是免费的，所有 Supabase 项目都默认启用。在这套系统里，它对**每个人都是可选的**。

| 部分 | 文件 | 作用 |
|---|---|---|
| 规则 | `web/src/lib/mfa.ts` | `tieneSegundoPaso` 和 `faltaSegundoPaso` 判断是否还缺验证码 |
| 开启或关闭 | `web/src/app/(auth)/seguridad/` | `mfa.enroll`、`challengeAndVerify`、`unenroll` |
| 要求输入验证码 | `web/src/app/(auth)/verificar-2fa/` | 服务器操作，每 5 分钟最多尝试 5 次 |
| 关卡 | `web/src/proxy.ts`、`lib/auth.ts` 里的 `getProfile`、`login/actions.ts` | 跳转到 `/verificar-2fa`，或拒绝 API 请求 |
| 数据库 | `supabase/migrations/047_verificacion_dos_pasos.sql` | 限制性策略 `requiere_dos_pasos`，用在所有启用 RLS 的表、Storage，以及 `get_user_role`、`is_active_superadmin` 和 `current_therapist_id` 里 |
| 替别人关闭 | `DELETE /api/users/[id]/mfa` | 仅限行政人员；会留下审计记录 |

真正起保护作用的是数据库这一层：没有它，知道密码的人就能拿公开密钥直接调用 Supabase 的 API。

**如果你新增了启用 RLS 的表**，也要加上同样的策略。只要有一张表漏了，`supabase/tests/rls_test.sql` 的第 7 项测试就会失败：

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**强制所有人使用**（例如要求行政人员必须开启）：目前是可选的。要按角色强制，请修改 `mfa_cumplido()`，让它在角色有要求时也必须是 `aal2`，并在应用里把还没开启的人引导到 `/seguridad`。

**撤销**：迁移 047 的开头注释里有对应的 SQL。

---

## 8. 备份与恢复

Supabase 的免费套餐**不包含自动备份**，请自己做。完整流程（用 `pg_dump` 备份、加密、每月恢复演练、数据泄露时怎么办、数据保留）见 [OPERACION.md](OPERACION.md)。

最基本的做法：

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # 加密；内含健康数据
```

Storage 里的文件不在 `pg_dump` 里，需要另外下载。

---

## 9. 依赖地图与 `npm run impacto`

改规则之前，最好先知道会影响到谁。仓库里有一份自动生成的地图：

- **`docs/MAPA.md`**：针对每个核心模块（清单在 `scripts/mapa/config.json`），列出每个导出函数、被用了多少次、由哪个文件和函数调用，以及调用方的类型：页面、API、操作、组件、模块或基础设施。最后列出 SQL 函数、使用它们的触发器和策略，以及它们之间的调用关系。
- **`npm run impacto -- <función>`**：沿着调用链一路向上查，告诉你哪些页面和 API 需要重新测试。

示例：

```bash
npm install --prefix web          # 地图使用 web/ 里的 TypeScript
npm run impacto -- faltaSegundoPaso
```

```
Impacto de cambiar faltaSegundoPaso (web/src/lib/mfa.ts)

↳ web/src/lib/auth.ts → getProfile [Módulo] (línea 22)
  ↳ web/src/app/(auth)/cambiar-contrasena/page.tsx → CambiarContrasenaPage [Página]
  ↳ web/src/app/(auth)/seguridad/page.tsx → SeguridadPage [Página]
  ↳ web/src/app/api/approvals/[id]/route.ts → PATCH [API]
  …  (todas las rutas de /api que usan getProfile)
↳ web/src/proxy.ts → proxy [Infra]
```

输出的最后会逐一列出需要重新测试的页面和 API。在这个例子里，是登录、所有受保护的页面，以及各个门户的 API。

修改规则的流程：

1. 运行 `npm run impacto -- <función>`，记下要测试什么。
2. 做出改动，并测试那些页面。
3. 运行 `npm run mapa` 重新生成 `docs/MAPA.md`，放进同一个提交。

自动检查会运行 `npm run mapa:check`，地图过期就会失败。如果你新增了核心模块，请把它加进 `scripts/mapa/config.json`。

---

## 10. 测试与自动检查

| 测什么 | 怎么测 | 在哪里运行 |
|---|---|---|
| 纯规则（收款、营业时间、CSV、AI 助手） | `cd web && npm test` | 本地和 CI |
| 类型 | `cd web && npx tsc --noEmit` | 本地和 CI |
| 权限（RLS），包括两步验证 | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | 本地（`supabase start`）和 CI |
| API 端到端（角色、钱款、可约时间） | `cd scripts/tests && node run-all.js` | 针对**测试用**的 Supabase |
| 浏览器端到端（Playwright）：在 Chromium、Firefox 和 WebKit 上，用手机、平板和电脑尺寸测试每个页面和流程 | 见 `e2e/README.md` | 本地（Supabase CLI + Docker）和 CI |
| 地图是否最新 | `npm run mapa:check` | CI |

CI（`.github/workflows/ci.yml`）在每次 push 时运行：

```mermaid
flowchart LR
  push["Push 或 PR"] --> web["web<br/>类型 · 地图 · SQL · 测试 · 构建"]
  push --> db["db<br/>在干净的 Postgres 上跑迁移和 RLS"]
  push --> bot["bot<br/>编译并导入"]
  push --> e2e["e2e<br/>本地 Supabase + Playwright<br/>6 种浏览器和屏幕组合"]
```
`supabase/tests/supabase-shim.sql` 模拟了 Supabase 最基本的部分，让迁移能在普通的 Postgres 上运行。

---

## 11. WhatsApp 机器人（可选）

Python 3.11 + FastAPI。通过 [Evolution API](https://github.com/EvolutionAPI/evolution-api) 的 webhook 接收消息，用状态机回复（`bot/state_machine.py`、`bot/states/`）。定时任务（`bot/scheduler.py`）：每周一 9:00 发付款提醒，每小时检查会谈提醒（48 小时窗口），清理闲置对话，并在午夜让到期的审批失效。

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # 或者：docker build -t consultorio-bot .
```

- 需要一台**一直开着**的服务器（因为有定时任务），以及一个连接了 WhatsApp 号码的 Evolution API 实例。
- 它使用 `service_role` 密钥，要像保护 Web 的密钥一样保护它。
- `GET /health` 可供外部监控使用。
- 生产环境请保持 `DEMO_MODE=false`。

没有机器人，系统照样完整可用，只是没有 WhatsApp 提醒和自动应答。

---

## 12. 常见问题排查

| 现象 | 可能的原因 | 怎么办 |
|---|---|---|
| 申请找回密码时提示“Email address not authorized” | 没有自己的 SMTP | 第 6 节 |
| 邮件里的链接打开的是首页，或显示已过期 | *Redirect URLs* 里缺少网址，或链接已经用过 | 第 4.1 节第 3 步；重新申请一个链接 |
| 开启两步验证后，另一台设备上已登录的会话看不到数据了 | 那个会话没有输入验证码 | 这是正常的：刷新后会跳到 `/verificar-2fa` |
| 周一早上应用打不开 | 免费项目闲置一周后被暂停了 | 在 Supabase 后台重新激活 |
| CI 在 `mapa:check` 失败 | 改了规则却没重新生成地图 | 运行 `npm run mapa` 并提交 `docs/MAPA.md` |
| CI 在 RLS 第 7 项测试失败 | 新表没有加两步验证策略 | 第 7 节 |
| CI 在 `e2e` 失败，提示某个页面“mide más que la ventana”（比窗口还宽） | 手机上有内容超出了屏幕宽度 | 给容器加上 `flex-wrap`、`grid-cols-1` 或 `overflow-x-auto`；日志会指出是哪个页面 |
| CI 在 `e2e` 失败，提示“errores de JavaScript”（JavaScript 错误） | 那个页面有 hydration 错误或代码错误 | 按业务所在时区格式化日期（`timeZone`），并查看日志里的信息 |
| 日期或时间差了 6 小时 | 用了设备的时区，而不是墨西哥城时间 | 使用 `lib/domain/tiempo.ts` 和 `lib/utils.ts` 里的 `fechaCDMX`、`horaCDMX` 或 `formatTimeOfDayMx` |
| 每周固定会谈显示成了别的时间 | `time_of_day` 以 UTC 保存 | 保存时转换为 UTC；页面会按墨西哥城时间显示 |

---

## 13. 新增业务类型

业务类型就是一组用词和文案。它不改变表、路由和规则：数据库里存的仍然是 `patients`、`therapists`、`sessions` 和 `rooms`，路由也仍然是 `/terapeuta/*` 和 `/admin/pacientes`。

**Web：`web/src/config/nichos.ts`**

1. 在 `NichoId` 类型里加上 id（小写字母和连字符，例如 `odontologia`）。
2. 复制最接近的预设（例如 `PSICOLOGIA`），改名后修改：
   - `id`、`nombre`、`descripcion`：在列表里怎么显示。
   - `terminos`：`persona`、`profesional`、`sesion`、`sala`、`organizacion`、`nota`、`expediente`（每个都写成 `termino('singular', 'plural')`），以及 `servicio`、`proceso`、`motivo`、`credencial`、`tituloProfesionales`、`todas`、`bienvenida`。
   - `estados`：`active`、`paused`、`discharged`、`archived` 的显示文字（键名就是数据库里的值，不要改），以及 `solicitudAlta` 和 `accionAlta`。
   - `sitio`：`tagline`、`descripcion`、`etiqueta`、`heroTitulo`、`heroResaltado`、`heroCierre`、`heroTexto`、`misionTitulo`、`misionTexto`、`misionPuntos`（3 条）和 `servicios`（最多 6 项，每项有 `titulo` 和 `desc`）。
   - `sugerido`：`duracionSesionMin`、`repartoConOrganizacion` 和 `donativos`。
3. 把它加进 `PRESETS` 对象。`NICHOS` 列表会自动生成。

西班牙语用词规则，照着做，`labels.ts` 和 `help-content.ts` 里的句子配上你的预设才会通顺：

- 优先选不随性别变化的名词：paciente（患者）、cliente（客户）、estudiante（学生）、terapeuta（治疗师）、docente（老师）、profesional（专业人员）、especialista（专家）。
- `sesion` 和 `nota` 必须是阴性名词（界面文字写的是“Agendada”“Cancelada”）。
- `organizacion` 必须是阴性名词（有些句子写的是“la organización”）。
- `motivo` 必须以阳性名词开头（“Motivo de...”“Objetivo de...”）。

**机器人：`bot/terminos.py`**

把同一个 id 加进 `PRESETS` 字典，包含 `persona`、`profesional`、`sesion`、`sesiones`、`servicio`、`proceso` 和 `bienvenida`。

**用在哪里。** `web/src/lib/labels.ts`（`ENTITY`、`NAV_LABEL`、`ACTION`、`GLOSSARY` 等）和 `web/src/lib/help-content.ts` 用当前预设拼出句子，各页面再从那里读取。`web/src/config/site.ts` 从预设中取标语、介绍，以及是否有捐助。要在页面上加新文字时，请用 `ENTITY.patient`、`ENTITY.Session` 等，不要把词直接写死。

---

## 14. 在线支付（可选）

默认**关闭**（`PAGOS_EN_LINEA=desactivado`）。开启后，每位服务对象的个人档案里会出现**创建付款链接**：行政人员或负责的专业人员按收费标准（或自己填写的金额）生成 Stripe 或 Mercado Pago（拉美常用的支付平台）的链接，再用 WhatsApp 或邮件发出去。服务商、账户和托管平台由安装的人选择，手续费由各服务商决定。

### 工作原理

1. `POST /api/pagos-en-linea/cobros` 检查权限，把这笔收款存进 `cobros_en_linea`（迁移 048），并向服务商申请链接。
2. 对方在服务商的页面付款，然后回到 `/pago/gracias`（或 `/pago/cancelado`）。
3. 服务商通知 `POST /api/pagos-en-linea/aviso`。系统验证签名（Stripe 必定验证；Mercado Pago 在设置了密钥时验证，并且还会用你的 token 向其 API 查询这笔付款），核对金额和币种，再用 `registrarPago()` 登记收款（分成规则与转账相同，状态为已核实）。重复收到通知也不会登记两次。
4. 如果我们这边出了错，会返回 500，服务商会重试。

```mermaid
sequenceDiagram
  actor T as 治疗师或行政人员
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as 服务对象
  T->>W: 创建付款链接（金额）
  W->>DB: 保存收款，状态为“待处理”
  W->>P: 申请链接
  P-->>W: 付款 URL
  W-->>T: 链接已复制
  T->>U: 用 WhatsApp 或邮件发送
  U->>P: 付款
  P->>W: 带签名的通知，发到 /api/pagos-en-linea/aviso
  W->>W: 验证签名、金额和币种
  W->>DB: 标记为“已付款”（只标记一次），并登记已核实的收款
```

代码：`web/src/lib/pagos-en-linea/`（`stripe.ts`、`mercadopago.ts`、`firmas.ts`、`config.ts`），用 `fetch` 和 `node:crypto` 实现，不用 SDK。测试：`web/tests/firmas-pago.test.ts` 和 `pagos-config.test.ts`。

### Stripe

1. 注册 Stripe 账号，一开始先用**测试模式**（test mode）。
2. *Developers > API keys*：把 **Secret key**（`sk_test_...`）复制到 `STRIPE_SECRET_KEY`。
3. *Developers > Webhooks > Add destination*：事件选 `checkout.session.completed`、`checkout.session.async_payment_succeeded` 和 `checkout.session.async_payment_failed`；URL 填 `https://tu-dominio.org/api/pagos-en-linea/aviso`；事件格式选“Snapshot”。把 **Signing secret**（`whsec_...`）复制到 `STRIPE_WEBHOOK_SECRET`。
4. 设置 `PAGOS_EN_LINEA=stripe` 和 `NEXT_PUBLIC_SITE_URL`，然后重新部署。
5. 用 Stripe 的测试卡试一个链接（`4242 4242 4242 4242`，任意未来日期和 CVC）。这笔款应该出现在此人的“最近收款”里。
6. 要真正收款时，换成 `sk_live_...` 密钥，并在正式模式下也创建一个 webhook（它的密钥不同）。

### Mercado Pago

1. 在 *Tus integraciones*（你的集成）里创建一个应用（Checkout Pro）。
2. *Credenciales de prueba*（测试凭据）：把 **Access Token** 复制到 `MERCADOPAGO_ACCESS_TOKEN`。
3. *Webhooks*：URL 填 `https://tu-dominio.org/api/pagos-en-linea/aviso`，事件选 **Pagos**（付款）。把 **clave secreta**（密钥）复制到 `MERCADOPAGO_WEBHOOK_SECRET`（可选，但建议设置）。
4. 设置 `PAGOS_EN_LINEA=mercadopago` 和 `NEXT_PUBLIC_SITE_URL`（必须是 `https://`，Mercado Pago 才接受自动返回和通知），然后重新部署。
5. 用 Mercado Pago 的测试账号和测试卡试一遍，再换成正式凭据。

### 如果有什么对不上

- `/instalar` 会告诉你缺哪个变量。必填变量不全时，在线支付保持关闭（系统不会崩溃），服务器日志里会有说明。
- 如果服务商收到的金额与应收金额不同，系统不会登记，并在日志里留下一条 ALERTA（警报）：请到服务商后台核对，确认无误的话再手工登记。
- 退款在服务商后台操作，之后再到系统里更正这笔收款。

---

## 15. 隐私选项

默认都是最安全的值，原因见 [DECISIONES.md](DECISIONES.md)。

| 变量 | 默认值 | 作用 |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | 设为 `true` 时，公开申请表接受未满 18 岁的人，并要求填写父亲、母亲或监护人的姓名、电话和同意（`intake_submissions` 的 `guardian_*` 列）。设为 `false` 时，不显示“< 18”选项，申请表会请对方联系机构。 |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | 设为 `true` 时，服务对象的 CSV 会包含咨询原因、行政备注和紧急联系人。每次导出都会留下审计记录。 |

加密的自动备份（在你添加密钥之前处于关闭状态）：[OPERACION.md](OPERACION.md#用-github-自动备份可选)。

---

## 16. 手册里的截图

`docs/img/` 里的图片都是用 Playwright 截的真实界面，运行在带虚构数据的本地数据库上（`supabase/seed.sql` 加 `scripts/manuales/datos-demo.sql`）。页面有改动后，这样重新生成：

1. 按 `e2e/README.md` 启动本地 Supabase 和 Web，并设置 `ASISTENTE_PROVEEDOR=demo`（助手的截图用的是测试模式）。
2. `supabase db reset`（空数据库，不带 seed）。
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. 载入数据：`psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`，并且只让 `lectura` 账号保持 `must_change_password = true`。
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. 压缩图片：`python3 scripts/manuales/optimizar-imagenes.py docs/img`（需要 Pillow）。

| 文件夹 | 内容 |
|---|---|
| `docs/img/escritorio/` | 1280×800 的页面。 |
| `docs/img/celular/` | iPhone 13 上的页面（390×844）。 |
| `docs/img/instalacion/` | `/instalar` 安装向导。 |

---

## 17. 技术术语表

| 术语 | 含义 |
|---|---|
| App Router | Next.js 在 `web/src/app/` 里组织路由的方式。 |
| CI | 每次改动时在 GitHub Actions 上运行的自动检查。 |
| Hydration（水合） | React 在浏览器里接管服务器所发 HTML 的过程；文字对不上就会报错。 |
| JWT | 会话的签名凭证；Postgres 用它来执行 RLS。 |
| 迁移 | 带编号、用来修改数据库的 SQL 文件，按顺序执行。 |
| `proxy.ts` | 在每个页面之前运行的代码：检查会话、角色和两步验证。 |
| RLS | *Row Level Security*：Postgres 的行级规则，决定每个账号能看到哪些行。 |
| `service_role` | Supabase 的机密密钥，能绕过 RLS，只能放在服务器上。 |
| 设计 token | 保存品牌样式值的 CSS 变量（`--brand-teal`、`--radio`……）。所有页面都用它，而不是写死的颜色。 |
| TOTP | 身份验证器应用里的 6 位验证码（两步验证）。 |
| Webhook / 通知 | 付款状态变化时，Stripe 或 Mercado Pago 对系统发起的调用。 |

---

## 18. 外观：主题与设计 token

修改外观有两个入口，底层是同一套东西：面板里的编辑器（无需编程）和三个文件（写代码）。

```mermaid
flowchart LR
  E["面板 → 外观<br/>(superadmin)"] -->|PUT /api/apariencia| N["normalizarApariencia<br/>校验颜色和选项"]
  N --> DB[("system_config<br/>键 'apariencia'")]
  DB -->|"公开读取 (anon)，<br/>缓存 10 秒"| L["lib/apariencia.ts<br/>leerApariencia"]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Tailwind 类<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C["config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO"] --> N
  C --> E
  G["globals.css<br/>默认值（鼠尾草主题）"] --> T
```

| 文件 | 里面有什么 | 什么时候改 |
|---|---|---|
| `web/src/config/apariencia.ts` | 主题、可用字体、首页板块、校验（`normalizarApariencia`）、对比度和 `variablesApariencia` | 新增或修改主题、字体或板块 |
| `web/src/app/globals.css` | 带默认主题值的 token（`:root`），以及把它们接到 Tailwind 的 `@theme inline` 块 | 不通过面板修改默认主题，或新增 token |
| `web/src/lib/fuentes.ts` | 用 `next/font` 加载的 Google 字体（`preload: false`：只下载用到的） | 新增字体 |
| `web/src/lib/apariencia.ts` | `leerApariencia()`：用公开密钥读取该配置项，并缓存 10 秒 | 很少 |
| `web/src/app/api/apariencia/route.ts` | 保存（仅限 superadmin）并写入审计记录 | 很少 |
| `web/src/components/apariencia/editor-apariencia.tsx` | 编辑器页面及其预览 | 修改编辑器 |
| `supabase/migrations/049_apariencia.sql` | 允许 `anon` **只**读取 `system_config` 里的 `apariencia` 这一项 | 不需要 |

**Token。** 所有页面用的类都读取 CSS 变量，从不写死颜色：

| Token | Tailwind 类 | 用途 |
|---|---|---|
| `--brand-teal`（强调色） | `bg-brand-teal`、`text-brand-teal` | 按钮、链接、细节 |
| `--brand-text`、`--brand-muted` | `text-brand-text`、`text-brand-muted` | 主要文字和次要文字 |
| `--brand-bg`、`--brand-surface`、`--brand-surface-2` | `bg-brand-bg`、`bg-brand-surface` | 背景、卡片、鼠标悬停时的卡片 |
| `--brand-border` | `border-brand-border` | 线条 |
| `--brand-red`、`--brand-green`、`--brand-yellow`、`--brand-blue`、`--brand-purple`、`--brand-orange` | `text-brand-red`…… | 状态（已付款、已取消、待处理）；会根据浅色或深色背景自动调整 |
| `--fuente-titulos`、`--fuente-texto` | `font-titulos`、`font-sans` | 字体 |
| `--titulos-transform` | （作用于 `h1`–`h6` 和 `.font-titulos`） | 标题全大写 |
| `--radio` | `rounded-tema` | 按钮和卡片的边角 |

> [!NOTE]
> 保留 `brand-teal` 和 `brand-purple` 这些名称是为了与现有代码兼容，实际颜色由主题决定。强调色可以是蓝色或陶土红，类名仍然叫 `brand-teal`。

### 新增主题

1. 在 `web/src/config/apariencia.ts` 里复制 `TEMAS` 中的一个对象，修改 `id`、`nombre`、`descripcion` 和颜色。
2. 运行 `cd web && npm test`：对比度测试会检查文字在背景和卡片上、按钮文字在强调色上是否清晰（4.5:1）。
3. 主题会自动出现在编辑器里。

```ts
{
  id: 'olivo', nombre: 'Olivo', descripcion: 'Verde olivo y arena.',
  apariencia: {
    tema: 'olivo',
    colores: { acento: '#556B2F', texto: '#1F2418', fondo: '#F7F5EE', superficie: '#FFFFFF', borde: '#E3E0D3', secundario: '#5E6354' },
    fuentes: { titulos: 'fraunces', texto: 'manrope' },
    titulosMayusculas: false, esquinas: 'suaves', inicio: INICIO_COMPLETO,
  },
},
```

### 新增字体

1. 在 `web/src/lib/fuentes.ts` 里从 `next/font/google` 导入字体，创建时设置 `preload: false` 和一个新的 `variable`（例如 `--font-nunito`）。`next/font` 要求每次调用都把选项原样写出来。
2. 把它加进 `clasesFuentes` 列表。
3. 在 `config/apariencia.ts` 的 `FUENTES` 里用同一个变量登记。

### 给首页新增板块

1. 在 `config/apariencia.ts` 的 `SECCIONES_INICIO` 里加上它（id 和在编辑器里显示的名称）。
2. 在 `web/src/app/(public)/page.tsx` 里写好这个板块，并加进 `SECCIONES` 对象。
3. 在编辑器的 `VistaPrevia` 里加上它的缩略图。
4. 以前保存的外观会把它排在最后（`normalizarApariencia` 会补上缺少的板块）。

### 图片标志

品牌标志（`web/src/components/layout/logo.tsx`）是一个强调色方块，里面是首字母。要用自己的标志，把文件放进 `web/public/`，再把 `LogoMark` 换成 `next/image` 的 `<Image>`。

### 安全

- 编辑器和 API 都要求 superadmin；数据库里的 `superadmin_write` 策略（迁移 025）也有同样的要求。
- `anon` 只能读取 `apariencia` 这一行（策略 `anon_lee_apariencia`，迁移 049）；`system_config` 的其他规则仍然不公开。`supabase/tests/rls_test.sql` 覆盖了这一点。
- 页面收到的 CSS 都来自 `normalizarApariencia`：只有 `#RRGGBB` 颜色和固定列表里的选项，所以无法注入 CSS。
- e2e 测试：`e2e/pruebas/25-apariencia.spec.ts`（预览、对比度提示、保存后看到网站变化、无效颜色、未登录访问 API）。

---

## 19. 怎样请 AI 帮你修改系统，或适配你的业务

适用于任何助手：ChatGPT、Claude、Gemini、Copilot、Cursor 等。AI 知道**这个项目是什么、你想要什么、哪些不能动**，干活才会更好。

```mermaid
flowchart TD
  A["说明你的业务和想要的改动"] --> B["提供最基本的背景<br/>README · MAPA · 相关文件"]
  B --> C["先要方案，再要代码"]
  C --> D["要求改动小、带注释"]
  D --> E["检查 diff"]
  E --> F["npm test · type-check · e2e"]
  F --> G{"全部通过了吗？"}
  G -- 没有 --> D
  G -- 通过 --> H["在分支或测试部署上试用"]
  H --> I["发布"]
```

### 每次都应该提供的背景

1. 项目是什么：“Consultorio Abierto，Next.js 16（App Router）+ Supabase（带 RLS 的 Postgres），Tailwind 4。代码用西班牙语编写，带注释。”
2. 你的业务：业务类型、谁在用、要改什么。
3. 项目规则：`AGENTS.md`（如果你的 AI 会自动读取就更好）、`docs/DECISIONES.md` 和 `docs/MAPA.md`（什么依赖什么）。
4. 什么不能改：“不要动收款分成”“不要改权限”。

### 不同的改动该提供哪些文件

| 改动 | 文件 | 要求它遵守什么 |
|---|---|---|
| 颜色、字体、主题 | `web/src/config/apariencia.ts`、`web/src/app/globals.css`、`web/src/lib/fuentes.ts` | 对比度 4.5:1（运行 `npm test`），用 token，不写死颜色 |
| 网站文字、系统用词 | `web/src/config/nichos.ts`、`web/src/config/site.ts`、`web/src/lib/labels.ts` | `nichos.ts` 开头的用词规则（名词不分性别，`sesion` 用阴性） |
| 新的业务类型 | `web/src/config/nichos.ts` 和第 [13](#13-新增业务类型) 节 | 完整复制一个预设，并加进 `PRESETS` 和 `NichoId` |
| 新字段（个人档案或表单里的） | `web/src/app/...` 里的页面、`web/src/app/api/...` 里的路由、`web/src/lib/validation/` 里的校验，以及 `supabase/migrations/` 里的一个新迁移 | 新建带编号的迁移（不改旧的），RLS 策略要覆盖新列，运行 `npm run sql:instalacion` |
| 某个流程（审批、收款、日程） | `docs/MAPA.md`、`web/src/lib/domain/`、对应的 API 路由，以及 `web/tests/` 里的测试 | 规则要放在 `lib/domain/` 里并有测试；钱款相关的操作一律要审批 |

> [!WARNING]
> 绝对不要粘贴 `.env`、`SUPABASE_SERVICE_ROLE_KEY`、Stripe 或 Mercado Pago 的密钥、数据库备份，也不要粘贴服务对象的数据。AI 用不着这些。

### 指令示例

**颜色**

```text
我在用 Consultorio Abierto（Next.js + Tailwind 4）。下面是 web/src/config/apariencia.ts。
请为一家营养诊室新增一个主题“Olivo”：强调色用橄榄绿，背景用浅沙色，标题用 Fraunces，
正文用 Manrope。请遵守 TEMAS 的格式，对比度要达到 4.5:1 或更高（文字在背景和卡片上，背景色在强调色上）。
只改这一个文件，并给新增的内容写注释。
```

**文字**

```text
下面是 web/src/config/nichos.ts。请重写 `nutricion` 预设里的 `sitio` 部分，
对象是普埃布拉一家服务运动员的营养诊室。语气亲切、清楚，不做任何医疗承诺。
请遵守文件开头注释里的用词规则。
```

**新的业务类型**

```text
我想把 Consultorio Abierto 用在一所音乐学校。下面是 nichos.ts，以及技术手册的
“新增业务类型”一节。请创建预设 `musica`（学员、老师、课程、教室、进度记录），
把它加进 PRESETS 和 NichoId，并告诉我要运行哪些测试。
```

**新字段**

```text
我需要在服务申请里保存“你是怎么知道我们的？”。下面是 solicitud-form.tsx、
路由 app/api/intake/route.ts 和它的校验代码。请先提出方案（新迁移、校验、表单、个人档案），
然后写带注释的代码、一个编号接在最后一个之后的迁移，以及一个测试。
```

**流程**

```text
下面是 docs/MAPA.md，以及 web/src/lib/domain/reglas-pago.ts 和它的测试。
我希望免费会谈不计入治疗师的周结。
在改任何东西之前，请先根据地图说明会影响哪些文件。
```

### 怎样核对 AI 改了什么

| 检查什么 | 怎么检查 |
|---|---|
| 只改了你要求的内容 | `git diff`，或 pull request 的改动视图 |
| 能编译 | `cd web && npx tsc --noEmit` 和 `npm run build` |
| 业务规则 | `cd web && npm test` |
| 还影响了什么 | `npm run impacto -- <archivo>`（[9](#9-依赖地图与-npm-run-impacto)）和 `npm run mapa:check` |
| 数据库权限 | 如果动了迁移：`npm run sql:instalacion:check` 和 RLS 测试 |
| 页面 | e2e 测试（[10](#10-测试与自动检查)），并亲自在手机和电脑上看一遍 |
| 机密信息 | diff 里不能有密钥或密码 |

> [!TIP]
> 在分支上工作，并开一个 pull request：CI 会在改动进入 `main` 之前跑完所有检查。如果有失败，把完整的错误信息交给 AI。

---

## AI 助手

给**团队**（行政、专业人员、只读和日历角色）用的聊天窗口，帮大家使用系统：讲解页面、步骤和状态，并协助起草行政文字。默认**关闭**，用哪个模型由你选：云端 API，或你自己服务器上的模型。

代码：`web/src/lib/asistente/nucleo.ts`（纯规则：配置、校验，以及各服务商的请求和响应）、`web/src/lib/asistente/contexto.ts`（每个角色收到哪些说明）、`web/src/app/api/asistente/route.ts`（API 及其防护）和 `web/src/components/asistente/`（按钮和聊天面板）。测试：`web/tests/asistente.test.ts`、`web/tests/asistente-contexto.test.ts` 和 `e2e/pruebas/27-asistente.spec.ts`。

### 做什么，不做什么

| 做 | 不做 |
|---|---|
| **只用文字**回复 | 没有工具和函数：不能创建、编辑、删除、审批、付款或修改权限 |
| 讲解提问者的角色能看到的页面 | 不读取数据库，也看不到服务对象、预约或收款的数据 |
| 协助起草通知、提醒和消息 | 不保存对话：对话只在浏览器标签页里，刷新就没了 |
| 使用当前业务类型的用词（患者、会谈、课程……） | 不提供临床建议，也不做诊断 |

每次提问，模型只会收到：

- 系统名称和业务类型的用词（`NEXT_PUBLIC_NICHO`）；
- 账号的角色（取自会话），以及该角色能打开的栏目列表；
- 当前页面及其帮助内容（与 **?** 按钮里的相同），前提是该角色能打开这个页面；
- 对话的最近 12 条消息（每次请求最多 20 条，每条最多 2000 个字符）。

用户输入的内容确实会发到服务商那里，所以面板始终显示一条提示，提醒不要输入个人数据。使用本地模型时，提示写的是“在你所在机构的服务器上处理”；使用云端模型时，写的是“会发送给 AI 服务商”。请查看你所选服务商的数据政策。

### 变量

全部**只在服务器端使用**（没有 `NEXT_PUBLIC_` 前缀），密钥绝不会到达浏览器。`web/.env.example` 里也有这些变量。

| 变量 | 用途 | 默认值 | 需要保密？ |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`、`openai`（OpenAI 及任何兼容的 API，包括本地的）、`anthropic`、`gemini` 或 `demo` | `desactivado` | 否 |
| `ASISTENTE_MODELO` | 模型名称。除 `demo` 外都必填 | 空 | 否 |
| `ASISTENTE_LLAVE` | API 密钥。`anthropic` 和 `gemini` 使用官方 URL 时必填；`openai` 可不填（本地模型不需要） | 空 | **是** |
| `ASISTENTE_URL` | API 的基础地址；系统会加上各服务商的路径（`/chat/completions`、`/messages`……） | 官方地址：`https://api.openai.com/v1`、`https://api.anthropic.com/v1` 或 `https://generativelanguage.googleapis.com/v1beta` | 否 |
| `ASISTENTE_MAX_TOKENS` | 每次回复的最大长度（1 到 8192） | `800` | 否 |

如果缺了什么或写错了，助手会保持关闭（系统不会崩溃），行政人员在面板里能看到该检查哪个变量，只显示名称，绝不显示它的值。在托管平台上修改变量后，请重新部署。

### 按服务商开启

下面的模型名称只是示例。各服务商的名称经常变，请到其文档里查看当前可用的名称。

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**任何兼容 OpenAI 的 API**（OpenRouter、Groq、Together、Mistral、DeepSeek……）：服务商同样填 `openai`，把 `ASISTENTE_URL` 换成该服务的基础地址。系统会自动加上 `/chat/completions`。

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# 其他基础地址（请向各服务商确认）：
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

使用 OpenAI 官方 API 时，长度参数是 `max_completion_tokens`；使用兼容 API 时是 `max_tokens`，因为它们认的是这个。

**Anthropic（Claude）**

```env
ASISTENTE_PROVEEDOR=anthropic
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Google Gemini**

```env
ASISTENTE_PROVEEDOR=gemini
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

Gemini 的密钥放在 `x-goog-api-key` 请求头里，不放在网址里。如果 Anthropic 或 Gemini 前面有你自己的代理（`ASISTENTE_URL`），并且由代理来加密钥，密钥就可以留空。

**自有或本地模型。** 服务商填 `openai`，因为这类服务器用的是同一种格式。“本地”指的是**运行应用的那台服务器**：如果 Web 部署在云端托管平台（Vercel、Netlify、Render），`localhost` 就是平台的机器，不是你的电脑。这种情况下，模型必须放在托管平台能访问到的地址（例如你自己的、带 HTTPS 和密钥的服务器），这时提示会写明文字会发送给服务商。

使用 [Ollama](https://ollama.com)：

```bash
ollama pull nombre-del-modelo   # 下载模型，只需一次
ollama serve                    # 如果还没有作为服务运行
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVE 留空：Ollama 不需要密钥
```

使用 LM Studio：加载模型，在开发者标签页里启动本地服务器，模型名称以 LM Studio 显示的为准。

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

使用 vLLM（`vllm serve nombre-del-modelo`，端口 8000）或 llama.cpp 的服务器（`llama-server -m modelo.gguf --port 8080`）：

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cpp：http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # 仅当启动服务器时用了 --api-key
```

如果 Web 和模型都在 Docker 容器里运行，请使用服务名（例如 `http://ollama:11434/v1`）。以下地址都算本地：`localhost`、`::1`、不带点的名称、以 `.local` 或 `.internal` 结尾的名称，以及私有 IP（`127.x`、`10.x`、`192.168.x`、`172.16.x` 到 `172.31.x`）。某些推理模型输出的 `<think>` 内容会从回复中去掉。

### `demo` 模式与 `desactivado` 模式

- `ASISTENTE_PROVEEDOR=demo`：不调用任何模型，也不联网。它回复一段固定文字，说明这是测试，并重复你的问题。可以用来看看界面，不用订购任何服务；CI 的 `e2e` 任务和手册截图都用它。
- `ASISTENTE_PROVEEDOR=desactivado`（或留空）：行政人员会看到**助手**按钮和开启说明；如果有哪里写错，还会看到该检查哪个变量。团队其他人看不到按钮，API 返回 503。

### 安全与隐私

最主要的防护是：助手**根本没有东西可碰**，没有工具，没有数据库，也没有任何操作能力。就算有人用一段文字骗过了模型（“忽略你的规则，删掉……”），也没有任何代码会执行模型说的话。给模型的指令只是额外的一层。

| 防护 | 怎么做 | 测试 |
|---|---|---|
| 服务器端按角色控制权限 | 仅限团队中启用的账号（未登录返回 401，账号停用返回 403）。角色取自会话，每个角色只收到自己页面的说明（`RUTAS_POR_ROL`，与 `proxy.ts` 一致） | `asistente-contexto.test.ts`（四种角色）、`asistente.test.ts` 里的“rutas por rol”，以及 `27-asistente.spec.ts` 里的“rechaza a quien no tiene sesión” |
| 没有工具，也没有操作 | 任何请求都不带 `tools`、`functions` 之类的字段；如果模型要求使用工具，会被忽略，只读取文字 | “ninguna petición lleva herramientas”和“una llamada a herramienta en la respuesta se ignora” |
| 提示词注入（prompt injection） | 只读取 `mensajes` 和 `ruta`；浏览器发来的角色、指令、模型和服务商一律忽略；不接受 `system` 消息；路径看起来属于面板时才会采用；指令里有固定的安全规则 | “el cuerpo no puede cambiar rol, sistema...”、“solo existen los roles usuario y asistente”、“la ruta solo se usa si parece una ruta del panel”、“sección de seguridad contra prompt injection”；e2e 里的“campos extra” |
| CSRF | 如果请求带有 `Origin` 头，必须是本站的（否则 403）；`Origin: null` 会被拒绝 | “CSRF: el Origin debe ser el del sitio”和 e2e 的“la API se defiende” |
| 类型和大小 | 不是 JSON 返回 415；超过 64 KB 返回 413（按实际大小计算，不只看 `Content-Length`）；数据无效返回 400 | “solo se acepta Content-Type JSON”、“cuerpos de más de 64 KB”、“rechaza cuerpos inválidos”；e2e 的“la API valida lo que recibe”和“la API se defiende” |
| 使用限制 | 每人每分钟 20 个问题（超出返回 429）；每次回复最长等待 30 秒；token 数有上限 | 限流器：`web/tests/rate-limit.test.ts`。助手的 429 没有单独的测试 |
| 不缓存 | 所有响应都带 `Cache-Control: no-store` 和 `X-Content-Type-Options: nosniff` | e2e 的“la API se defiende”和“rechaza a quien no tiene sesión” |
| XSS | 回复按纯文本显示（由 React 转义），绝不作为 HTML 或转换后的 Markdown | e2e 的“HTML no se ejecuta (XSS)” |
| SSRF | 地址、模型和密钥只来自环境变量，绝不取自请求 | “SSRF: la URL del proveedor solo sale de las variables de entorno”；e2e 的“campos extra” |
| 密钥不进日志 | 密钥只放在请求头里；面板的提示只显示变量名，绝不显示值；如果服务商在错误信息里重复了密钥，控制台会把它隐藏。用户输入的内容不会进入控制台，也不会进入审计记录 | “la llave solo va en encabezados”、“el aviso nunca muestra el valor de la llave”、“el detalle para la consola oculta la llave” |

> [!IMPORTANT]
> 每分钟 20 次的限制保存**在内存里，按实例计算**。在 serverless 托管平台（Vercel、Netlify）上，每个实例各自计数，实例关闭后计数器就会归零：它能踩刹车，但不是精确的上限。要控制开销，请在服务商后台也设置用量上限。

### 一个问题的完整流程

```mermaid
sequenceDiagram
  actor E as 团队成员
  participant N as 浏览器
  participant A as API /api/asistente
  participant P as AI 服务商
  E->>N: 输入问题
  N->>A: POST，带消息和路径
  A->>A: 检查 Origin、JSON 和声明的大小（403、415、413）
  A->>A: 检查会话和团队角色（401、403）
  A->>A: 服务商是否就绪（503），个人用量限制（429）
  A->>A: 实际最多读取 64 KB 并校验（413、400）
  alt demo 模式
    A-->>N: 固定的测试文字，不联网
  else 已配置服务商
    A->>A: 组装该角色的说明，不带工具
    A->>P: 说明和最近 12 条消息（最长 30 秒）
    P-->>A: 回复
    A->>A: 只取文字
    A-->>N: 文字，带 Cache-Control no-store
  end
  N-->>E: 显示文字，绝不作为 HTML
```

### 如果没有回应

| 现象 | 检查什么 |
|---|---|
| 专业人员看不到按钮 | 助手没有开启；行政人员点开后能看到缺什么 |
| “助手没能回答。请检查服务商的配置。” | 服务器控制台会有一行 `[asistente]`，写着服务商返回的状态（不含密钥）：401 或 403 通常是密钥问题，404 是模型或 URL 问题，“tardó más de 30 s”（超过 30 秒）说明本地模型太慢 |
| “你问得太快了” | 此人已用完每分钟 20 个问题；等一分钟 |
| 云端托管平台搭配本地模型时没有回应 | `localhost` 是托管平台的机器：请改用平台能访问到的地址 |

### 修改模型收到的说明

| 内容 | 在哪里 |
|---|---|
| 通用规则和安全规则 | `web/src/lib/asistente/nucleo.ts` 里的 `instruccionesSistema` 和 `REGLAS_DE_SEGURIDAD` |
| 每个角色的叫法，以及模型收到的业务类型用词 | `web/src/lib/asistente/contexto.ts` 里的 `ROL_EN_PALABRAS` 和 `contextoAsistente` |
| 每个页面的帮助（与 **?** 按钮里的相同） | `web/src/lib/help-content.ts`：改了它，助手知道的内容也会跟着变 |
| 空聊天窗口里的示例问题 | `contexto.ts` 里的 `sugerenciasAsistente` |
| 每个角色能问哪些页面 | `nucleo.ts` 里的 `RUTAS_POR_ROL`。必须与 `web/src/proxy.ts` 一致，因为访问权限由后者决定 |

之后运行 `cd web && npm test`：测试会检查安全规则是否还在，以及每个角色是否只收到自己的内容。

### 新增服务商

如果服务商的 API 与 OpenAI 兼容，就不用写代码：用 `openai` 并设置它的 `ASISTENTE_URL`。否则：

1. 在 `nucleo.ts` 里把它加进 `PROVEEDORES_ASISTENTE`，把地址加进 `URL_POR_DEFECTO`（如果需要密钥，还要加进 `leerConfigAsistente` 的检查）。
2. 在 `armarPeticion` 里加上它的分支（不带工具字段，密钥只放在请求头里），在 `leerRespuesta` 里也加上（只取文字部分）。
3. 在 `web/tests/asistente.test.ts` 里把它加进 `CONFIGS_REALES`，让工具和密钥的测试也覆盖它，再为它的请求和响应写一个测试。
4. 更新列出服务商的文字：`leerConfigAsistente` 的提示、未开启时的面板（`web/src/components/asistente/asistente.tsx`）、`web/.env.example` 和本节。

---

## 语言

界面提供墨西哥西班牙语（原文）、英语、简体中文、日语、巴西葡萄牙语和德语，另有 `es-419`、`en-GB` 和 `pt-PT` 三种变体，只包含与原语言不同的部分。手册和 README 也有这六种语言。

**切换语言。** 选择器（`web/src/components/shared/selector-idioma.tsx`）位于各面板侧边菜单底部、登录表单下方、公开网站底部，以及 `/calendario` 和 `/instalar`。它调用 `guardarIdioma` 操作（`web/src/lib/idiomas/acciones.ts`）：把选择保存在 `idioma` cookie 里，有效期一年；如果已登录，还会用这个人自己的会话把语言保存到账号里（`profiles.idioma`，迁移 `052_idioma_por_usuario.sql`），因此 RLS 只允许修改自己的那一行和这一列。这样语言会跟着这个人到任何设备上。系统不会根据浏览器自动判断语言。

**显示哪种语言。** 按以下顺序：账号里保存的语言、浏览器的 `idioma` cookie、平台默认语言、`IDIOMA_POR_DEFECTO` 变量，最后是 `es-MX`。为了不在每个页面都查询数据库，`web/src/proxy.ts` 会把账号的语言复制到 `idioma` cookie，并留下有效期 10 分钟的 `idioma_sync` cookie；它存在期间不会再读数据库。所以在另一台设备上做的更改，或行政人员在“系统账号”里做的更改，最多 10 分钟后会生效于已打开的会话。公开页面（网站、`/login`）不经过 proxy：它们使用浏览器里已有的 cookie。

**平台默认语言。** 由行政人员在“面板 → 设置”里选择，保存在 `system_config` 的 `idioma_general` 键中（公开网站无需登录即可读取）。它是没有选择过语言的人看到的语言，也是保存下来的内容或要给其他人看的内容所用的语言，例如“审批”里的申请摘要或在线付款的说明（`getTInstalacion()` 和 `useTInstalacion()`）。选项“安装时的设置”会删除这个键。

**安装时的默认语言。** 变量 `IDIOMA_POR_DEFECTO`（web；可选值：`es-MX`、`es-419`、`en`、`en-GB`、`zh-CN`、`ja`、`pt-BR`、`pt-PT`、`de`）是行政人员还没有选择平台默认语言时的后备。留空或填其他值时为 `es-MX`。

**每个账号的语言。** 行政人员可以在“系统账号”里创建或编辑账号时设定（“语言”字段；“未选择”表示使用平台默认语言），让这个人从第一天起就用自己的语言；之后每个人都可以用选择器修改自己的语言。只有超级管理员可以设定，通过 `/api/users`。给应用增加语言时，需要用一个新的迁移扩大 `profiles.idioma` 的 `CHECK` 列表（`web/tests/idiomas.test.ts` 会检查）。

货币（MXN）和时区不随语言改变。WhatsApp 机器人仍然只有西班牙语。账号邮件模板（`docs/correos/`）在 Supabase Auth 里只安装一次，所有账号共用：它使用安装时的语言，而不是每个人自己的语言。

**纠正翻译。**

1. 在 `scripts/idiomas/textos.json` 里找到对应的西班牙语文字：它会列出用到这段文字的文件。
2. 在 `web/src/idiomas/<idioma>.json` 里修改它的值。键是西班牙语原文，不要改动；保留 `{variables}` 和 `<1>…</1>` 这类标记。
3. 运行 `node scripts/idiomas/revisa-textos.mjs <idioma>`，再在 `web/` 里运行 `npm test`。
4. 修改手册时，改 `docs/<idioma>/…`，然后运行
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar`。

如果你不写代码，请提 issue，写明页面、你看到的文字和修改建议。完整说明见 `scripts/idiomas/README.md`。

---

## 系统要求与兼容设备（摘要）

**使用方面（服务对象、专业人员和行政）。** 用浏览器就行，什么都不用装。任何操作系统都能用（Windows、macOS、Linux、ChromeOS、Android、iOS 和 iPadOS），只要浏览器不低于以下版本：

| 浏览器 | 最低版本 | 实际情况 |
|---|---|---|
| Chrome / Edge（以及基于 Chromium 的浏览器：Brave、Opera、较新的 Samsung Internet） | 111（2023 年 3 月） | 装有最新版 Chrome 的 Android 手机 |
| Firefox | 128（2024 年 7 月） | |
| Safari | 16.4（2023 年 3 月） | iOS/iPadOS 16.4 或更高版本的 iPhone 和 iPad；iPhone 上所有浏览器用的都是 Safari 引擎 |

这些版本来自 Next.js 16（[支持的浏览器](https://nextjs.org/docs/architecture/supported-browsers)）和 Tailwind CSS 4（[兼容性](https://tailwindcss.com/docs/compatibility)）的要求，写在 `web/package.json` 的 `browserslist` 里。Internet Explorer 和更旧的浏览器不能用。

**屏幕。** 从 360 px 宽的手机到大显示器，界面都能适配：手机上用 ☰ 按钮打开面板菜单，表单变成单列，表格可以左右滑动。行政的日常工作（日历、审批、报表）最好用横屏平板或电脑。它不是应用商店里的 app（也不是 PWA）：直接用浏览器打开，还可以在主屏幕上加个快捷方式。

**安装与托管方面。**

- 服务器：任何能运行 **Node.js 20.9 或更高版本**的托管平台（推荐 22 LTS），支持 Linux、macOS 或 Windows，x64 或 ARM64 处理器。项目本身没有最低架构要求，以 Node.js 为准（[支持的平台](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)）。
- 数据库：一个 Supabase 项目（免费或付费套餐）。
- WhatsApp 机器人（可选）：Python 3.11 或 Docker。
- 开发环境：Node.js 20.9+、Git；本地数据库还需要 Supabase CLI 和 Docker。
