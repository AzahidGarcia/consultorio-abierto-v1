<!-- fuente: README.md b0caa26e731f -->
# Consultorio Abierto

[Español](README.md) · [English](README.en.md) · **简体中文** · [日本語](README.ja.md) · [Português](README.pt-BR.md) · [Deutsch](README.de.md)

> Consultorio Abierto 是西班牙语，意思是“开放诊室”。应用界面，以及文中链接的手册和截图目前仍是西班牙语，正在翻译中。如果哪里读起来别扭，欢迎提 issue 告诉我们怎么改。

![有两把扶手椅的咨询室，旁边是行政端的周历，显示的是示例数据](./docs/img/portada.png)

**给预约制机构用的一整套系统。** 包括可在线提交服务申请的公开网站、共享日程、档案、在机构和每位专业人员之间分成的收款、审批、文档，以及可选的 WhatsApp 机器人。安装不用写代码，能适配你的业务类型，在线支付可开可不开。

> **30 秒了解。** 这是什么：给预约制机构用的日程、档案、收款和审批系统，可选配内部 AI 助手。给谁用：机构和独立执业的专业人员（心理、营养、课外辅导、教练……）。怎么装：在 Supabase 免费建一个项目，粘贴一个 SQL 文件，再把 `web/` 发布到你的托管平台（[安装](#安装)）。你是开发者或 AI 代理？从 [AGENTS.md](./AGENTS.md) 开始（或者看 [llms.txt](./llms.txt)）。

| 行政：一周日历 | 专业人员：服务对象的个人档案 |
|---|---|
| ![行政端日历](./docs/img/escritorio/admin-calendario.png) | ![个人档案](./docs/img/escritorio/terapeuta-ficha.png) |

> [Strivark](https://strivark.com) 的开源项目，作者 [Azahid García](https://github.com/AzahidGarcia)（MIT 许可证）。截图都是真实界面，使用示例数据和虚构姓名，处于社区心理服务模式。

**目录**：[适合谁用](#适合谁用) · [包含哪些功能](#包含哪些功能) · [界面截图](#界面截图) · [外观](#打造你自己的外观) · [AI 助手](#ai-助手可选) · [借助 AI](#借助-ai-进行定制) · [工作原理](#一分钟看懂工作原理) · [业务类型](#业务类型) · [无需编程的安装方法](#无需编程个人或机构) · [开发者指南](#开发者指南) · [系统要求](#系统要求与兼容设备) · [手册](#手册) · [许可证](#许可证)

---

## 适合谁用

| 如果你是…… | 可以用它来…… |
|---|---|
| 有多位治疗师的机构或协会 | 共用一份日程，为每个人单独定收费标准（包括优惠价或免费），并给每笔收款分成。 |
| 心理、营养或理疗私人诊室 | 把档案、预约、收款和提醒放在一处管理。 |
| 课外辅导或教练机构 | 安排老师、教室和课程，并按学员收费。 |
| 开发者或外包公司 | 从一个经过测试、按角色划分权限的底子出发，缺什么再加什么。 |

**它的不同之处**：收费标准因人而定，每笔收款自动在机构和提供服务的人之间分成；凡是会改动日程或钱款的操作，都由专业人员**提出申请**，再由行政人员**审批**。

---

## 包含哪些功能

| 面向公众 | 面向专业人员 | 面向行政 |
|---|---|---|
| 介绍团队、活动和预约方式的网站 | 显示当天待办的首页 | 显示本周情况的首页 |
| 服务申请表 | 我的日程与到场确认 | 能提示房间和人员冲突的日历 |
| 在线付款链接（可选） | 带临床记录的个人档案 | 服务对象、专业人员和场地 |
| WhatsApp 机器人（可选） | 向行政提交变更申请 | 审批与新人登记 |
| 填入你自己信息的隐私声明 | 我的收款和统计 | 收款、周结和可导出的报表 |
| | 文档与 PDF 签名 | 提醒、参数和系统账号 |
| | | 外观编辑器：颜色、字体和首页板块 |
| | 面板里的 AI 助手（可选） | 面板里的 AI 助手（可选） |

另外还有：两步验证、四种权限不同的账号、在 `/instalar` 里的安装向导，以及在 Chromium、Firefox 和 Safari 上覆盖手机、平板和电脑的端到端测试（[测试](./e2e/README.md)）。只要有较新的浏览器，任何操作系统都能用（[系统要求](#系统要求与兼容设备)）。

---

## 界面截图

**行政**

| 首页（Dashboard） | 审批（Aprobaciones） | 收款（Pagos） |
|---|---|---|
| ![行政端首页](./docs/img/escritorio/admin-dashboard.png) | ![审批](./docs/img/escritorio/admin-aprobaciones.png) | ![收款](./docs/img/escritorio/admin-pagos.png) |

**专业人员**

| 首页 | 今日确认（Confirmar hoy） | 我的申请（Mis solicitudes） |
|---|---|---|
| ![治疗师首页](./docs/img/escritorio/terapeuta-dashboard.png) | ![确认到场](./docs/img/escritorio/terapeuta-confirmar.png) | ![我的申请](./docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**公开网站与手机端**

| 首页（Inicio） | 服务申请（Solicitud de atención） | 手机端日程（Agenda） | 手机端档案（Ficha） |
|---|---|---|---|
| <img src="./docs/img/celular/publico-inicio.png" width="180" alt="手机端公开网站"> | <img src="./docs/img/celular/publico-solicitud.png" width="180" alt="手机端服务申请"> | <img src="./docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="手机端日程"> | <img src="./docs/img/celular/terapeuta-ficha.png" width="180" alt="手机端档案"> |

所有页面的分步说明都在[用户手册](./docs/manual-usuario.md)里。

---

## 打造你自己的外观

系统不带任何人的品牌：在**面板 → 外观**（Panel → Apariencia）里选一个主题，再调成你自己的风格，不用写代码。保存前就能看到效果，保存后网站几秒内更新。

| 鼠尾草 Salvia（默认） | 薄雾 Bruma | 陶土 Arcilla | 夜间 Noche |
|---|---|---|---|
| ![Salvia 主题](./docs/img/escritorio/publico-inicio.png) | ![Bruma 主题](./docs/img/escritorio/tema-bruma.png) | ![Arcilla 主题](./docs/img/escritorio/tema-arcilla.png) | ![Noche 主题](./docs/img/escritorio/tema-noche.png) |

![带预览的外观编辑器](./docs/img/escritorio/apariencia-1-tema.png)

| 谁来改 | 能改什么 | 在哪里改 |
|---|---|---|
| 不写代码 | 主题、6 种颜色、标题和正文字体、字母大写、圆角、首页板块的顺序和显示 | 面板 → 外观（[手册](./docs/manual-usuario.md#714-apariencia-colores-fuentes-y-secciones-de-inicio)） |
| 写代码 | 新主题、新字体、新的首页板块、设计 token | `web/src/config/apariencia.ts`、`web/src/app/globals.css`、`web/src/lib/fuentes.ts`（[技术手册](./docs/manual-tecnico.md#18-apariencia-temas-y-tokens-de-diseño)） |

颜色看不清时（对比度低于 4.5:1），编辑器会提醒；颜色值写错了，它会拒绝。只有行政（superadmin）能保存修改。

---

## AI 助手（可选）

面板里的聊天窗口，会讲解系统怎么用，也能帮忙起草通知和提醒。它只回复文字：不读取数据库，不做任何改动，每个角色也只能得到自己那些页面的使用说明。支持 OpenAI 及兼容 API、Anthropic、Gemini，或者你自己服务器上的模型（Ollama、LM Studio、vLLM）。默认关闭，用 `ASISTENTE_*` 变量开启；步骤和防护措施见[技术手册](./docs/manual-tecnico.md#asistente-de-ia)。

![行政端面板里打开的助手，处于测试模式](./docs/img/escritorio/asistente.png)

---

## 借助 AI 进行定制

任何 AI 助手（ChatGPT、Claude、Gemini、Copilot 等）都能帮你改文字、颜色、业务类型、字段或流程。把背景讲清楚，效果会更好：你是做什么的、想改什么，再附上相关文件。

| 我想改…… | 要发给 AI 的文件 |
|---|---|
| 颜色和字体 | `web/src/config/apariencia.ts`、`web/src/app/globals.css` |
| 网站文字或业务类型 | `web/src/config/nichos.ts`、`web/src/config/site.ts` |
| 表单或档案里的某个字段 | 对应页面（`web/src/app/...`）、它的 API 路由，以及该表的迁移文件 |
| 某个流程（审批、收款） | `docs/MAPA.md`、`web/src/lib/domain/`，以及那部分的测试 |

发布 AI 的改动之前：检查 diff，运行 `npm test` 和 e2e 测试，再开一个分支试一遍。完整指南附有可以直接复制的指令示例：不写代码的看[用户手册](./docs/manual-usuario.md#cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)，写代码的看[技术手册](./docs/manual-tecnico.md#19-cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)。

---

## 一分钟看懂工作原理

```mermaid
flowchart LR
  A["对方填写申请"] --> B["行政人员审核并安排专业人员"]
  B --> C["在日历中生成会谈"]
  C --> D["专业人员确认到场并写记录"]
  D --> E{"怎么付款？"}
  E -- "现金或转账" --> F["登记收款及分成"]
  E -- "在线付款链接" --> G["Stripe 或 Mercado Pago 发来通知，自动登记"]
  G --> F
  F --> H["周结与报表"]
```

---

## 手册

| 手册 | 写给谁 | 内容 |
|---|---|---|
| [用户手册](./docs/manual-usuario.md) | 公众、专业人员和行政 | 每个页面的截图、流程图、角色与权限、完整操作流程、各业务类型的示例、故障排查、常见问题和术语表。 |
| [技术手册](./docs/manual-tecnico.md) | 负责安装或维护的人 | 架构图、带截图的安装步骤、变量、邮件、两步验证、备份、在线支付、机器人、AI 助手和技术术语表。 |
| [运维](./docs/OPERACION.md) | 负责维护的人 | 备份、监控和恢复。 |
| [默认设置的理由](./docs/DECISIONES.md) | 负责定制的人 | 为什么默认这样配置。 |

---

## 安装

| 方式 | 适合谁 | 需要什么 |
|---|---|---|
| [无需编程](#无需编程个人或机构) | 机构和专业人员：全程在浏览器里点按钮 | GitHub、Supabase 和一家托管平台的账号 |
| [开发者指南](#开发者指南) | 会用终端和 Git 的人 | Node.js 20.9+、Supabase CLI 和 Docker |

## 业务类型

| `NEXT_PUBLIC_NICHO` | 服务对象 / 专业人员 / 预约 / 地点（括号内为界面上的西语用词） |
|---|---|
| `generico`（默认） | 客户 / 专业人员 / 会谈 / 房间（cliente / profesional / sesión / sala） |
| `psicologia` | 患者 / 治疗师 / 会谈 / 诊室（paciente / terapeuta / sesión / consultorio） |
| `psicologia-comunitaria` | 来访者 / 治疗师 / 会谈 / 空间（usuarix / terapeutx / sesión / espacio；使用性别包容用语，费用以捐助形式支付） |
| `nutricion` | 患者 / 营养专家 / 问诊 / 诊室（paciente / especialista / consulta / consultorio） |
| `fisioterapia` | 患者 / 理疗师 / 治疗 / 治疗室（paciente / fisioterapeuta / sesión / sala） |
| `tutorias` | 学生 / 老师 / 课程 / 教室（estudiante / docente / clase / aula） |
| `coaching` | 客户 / 教练 / 会谈 / 房间（cliente / coach / sesión / sala） |

业务类型会改变整个系统的用词（菜单、表单、帮助、公开网站和机器人消息），并给出一些建议值，比如每次预约的时长。怎样新增一种：[技术手册](./docs/manual-tecnico.md#13-agregar-un-nicho-tipo-de-práctica)。

---

## 无需编程（个人或机构）

你需要 GitHub、Supabase 和一家托管平台（Vercel、Netlify 或 Render）的账号。它们都有免费套餐可以起步；开始收费之前，请先看[托管平台](#发布到哪里托管平台)的说明。

1. **复制一份项目。** 在 GitHub 上点 **Fork** 按钮。下面的部署按钮在本仓库公开时才能用；如果你想从自己的副本部署，把按钮地址里的 `AzahidGarcia` 换成你的用户名。
2. **在 Supabase 创建项目**（免费）：打开 [supabase.com](https://supabase.com)。把数据库密码保存在安全的地方。
3. **创建数据库。** 打开 [`supabase/instalacion-completa.sql`](./supabase/instalacion-completa.sql)，全部复制，粘贴到 Supabase > **SQL Editor**，点一次 **Run**，只点一次。运行结束时不应该有报错。
4. **调整 Supabase 设置**（两分钟）：在 *Authentication > Sign In / Providers* 里关闭 **Allow new users to sign up**（账号由行政创建），在 *URL Configuration* 里填上你网站的地址。细节见[技术手册 4.1](./docs/manual-tecnico.md#41-supabase)。
5. **复制 Supabase 密钥**，位置在 *Project Settings > API*：项目 URL、`anon` 密钥和 `service_role` 密钥（这个要保密）。
6. **发布网站**：点按钮，然后填写它要求的变量（各变量的含义见[变量](./docs/manual-tecnico.md#5-variables-de-entorno)）：

   [![部署到 Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![部署到 Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   用 Netlify 的话：点 *Add new site > Import an existing project*，选择你的副本，在 *Base directory* 里填 `web`。自己编一个**安装密钥**（`CLAVE_INSTALACION`），比如四个随机的词。
7. **打开 `/instalar`**，就在你的网站上（例如 `https://tu-sitio.vercel.app/instalar`）。你会看到一份带 ✓、✗ 和提醒的清单：变量、数据库、行政账号、业务类型、在线支付、邮件、未成年人和隐私声明。把标 ✗ 的都改好。
8. **创建行政账号**，在同一个页面填写：安装密钥、你的姓名、用户名、邮箱，以及一个 12 个字符以上的密码。然后从托管平台删除 `CLAVE_INSTALACION`。

   | 7. `/instalar` 检查页 | 8. 第一个账号 |
   |---|---|
   | ![安装检查](./docs/img/instalacion/instalar-1-revision.png) | ![创建行政账号](./docs/img/instalacion/instalar-2-formulario.png) |
9. **在面板里配置你的机构**：*设置 > 参数*（Configuración > Parámetros，包括时长、分成比例、营业时间），以及房间、专业人员和团队账号。
10. **配置邮件**，让“忘记密码”（Olvidé mi contraseña）功能可用（[技术手册第 6 节](./docs/manual-tecnico.md#6-correo-recuperar-contraseña)）。
11. **（可选）开启在线支付**：见[在线支付](#在线支付可选)。

对外开放之前，请填好隐私声明的信息（`NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD`），并**请律师审核**：`/aviso-de-privacidad` 只是模板，而系统保存的是敏感数据（健康信息）。

### 发布到哪里（托管平台）

发布到哪里由你决定；任何支持 Node.js 的托管平台都能用。下面是各免费套餐目前的说法（查阅日期：2026 年 12 月 18 日）：

| 托管平台 | 官网的说法 | 来源 |
|---|---|---|
| Vercel Hobby（免费） | 条款写明 Hobby 套餐仅限个人或非商业用途。如果你的机构收费，请用 Vercel Pro 或其他平台。 | [Vercel 条款，第 4 节](https://vercel.com/terms) |
| Render Free | 15 分钟没人访问就会休眠，唤醒大约要一分钟；每月免费 750 小时。Render 的原话是：“Do not use them for production applications”。 | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 每月 300 点额度，上限固定，不会自动充值；官方说它适合小型实验。价格页没有提到商业用途。 | [价格](https://netlify.com/pricing)和[额度制套餐](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

Supabase Free 也有限制（例如，项目闲置一周后会暂停，而且不做备份）：见[技术手册第 2 节](./docs/manual-tecnico.md#2-stack-gratuito-y-sus-límites)。

### 在线支付（可选）

默认**关闭**：收款照常手工登记（现金或转账）。要开启的话：

1. 在你选的服务商那里开户（Stripe 或 Mercado Pago，后者是拉美常用的支付平台）。手续费和条件由各服务商决定。
2. 在托管平台上设置 `PAGOS_EN_LINEA=stripe`（或 `mercadopago`）、对应的密钥和 `NEXT_PUBLIC_SITE_URL`，然后重新部署。
3. 在服务商后台登记通知地址（webhook）：`https://tu-sitio/api/pagos-en-linea/aviso`。
4. 查看 `/instalar`：“在线支付”（Pago en línea）一项应该是 ✓。

从这时起，每位服务对象的档案里都会出现**创建付款链接**（Crear liga de pago）。你把链接用 WhatsApp 或邮件发出去，服务商确认付款后，系统就会登记这笔款，分成方式和转账一样。分步说明和测试模式：[技术手册，在线支付](./docs/manual-tecnico.md#14-pago-en-línea-opcional)。

---

## 系统要求与兼容设备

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

---

## 开发者指南

### 项目结构

| 文件夹 | 是什么 |
|---|---|
| `web/` | Next.js 16（App Router）：公开网站、管理面板（`/admin/*`）、治疗师门户（`/terapeuta/*`）、日历角色（`/calendario`）和 API（`/api/*`）。 |
| `bot/` | Python 3.11 + FastAPI 写的 WhatsApp 机器人（通过 Evolution API）：确认，以及提前 48/24 小时的提醒。可选。 |
| `supabase/migrations/` | Postgres 表结构、RLS、函数和 Storage 存储桶（001 → 051）。 |
| `supabase/seed.sql` | 本地开发用的虚构示例数据。 |
| `supabase/instalacion-completa.sql` | 合并成一个文件的全部迁移（由 `npm run sql:instalacion` 生成），不用 CLI 也能安装。 |
| `render.yaml`、`web/netlify.toml` | 部署到 Render 或 Netlify。 |
| `scripts/tests/` | 冒烟测试，以及角色权限、钱款规则、可约时间和数据完整性测试（在测试环境里运行）。 |

### 主要功能

- **角色**：superadmin（行政）、admin（权限更大的治疗师，操作要经过审批）、lectura（只看报表）和 calendario（只管活动）。
- **日程**：单次会谈和每周固定会谈，房间和治疗师冲突检测，容量不限的虚拟房间，可配置的营业时间。
- **收款**：机构与治疗师的分成可按会谈金额和付款方式（转账/现金）配置，周结，现金余额可以结转或结清。
- **审批**：治疗师提出的申请（新会谈、固定会谈、收款、新增服务对象、调整收费、转给他人）都由行政人员批准。
- **文档**：上传到私有存储桶，用短时有效的签名 URL 访问，并可在浏览器里签署 PDF。
- **两步验证**：可选，用身份验证器应用（TOTP，在 Supabase 上免费），数据库层也会强制校验。
- **不改代码就能换业务类型和品牌**：`NEXT_PUBLIC_NICHO` 改变整个系统的用词，`NEXT_PUBLIC_*` 变量改变品牌（`web/src/config/nichos.ts` 和 `site.ts`）。
- **可选的在线支付**：Stripe 或 Mercado Pago 付款链接（`web/src/lib/pagos-en-linea/`），按统一的收款规则登记。
- **安装向导**：`/instalar` 检查配置，并创建第一个行政账号。
- **可选的 AI 助手**：面板里的聊天窗口，只回复文字，只有各角色页面的使用说明，没有工具，也不能访问数据库（`web/src/lib/asistente/`）。服务商由 `ASISTENTE_*` 变量指定。

### 本地启动

环境要求：Node.js ≥ 20.9、[Supabase CLI](https://supabase.com/docs/guides/cli) 和 Docker。

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) 本地数据库：执行迁移并写入示例数据
supabase init        # 只在第一次、且还没有 supabase/config.toml 时执行
supabase start
supabase db reset    # 先执行 supabase/migrations/*，再执行 supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # 粘贴 `supabase start` 输出的 URL 和密钥
npm install
npm run dev                  # http://localhost:3000
```

示例数据来自一家社区心理服务机构：本地请在 `web/.env.local` 里设置 `NEXT_PUBLIC_NICHO=psicologia-comunitaria`，这样文字才对得上。

示例用户（用**用户名**登录；密码都是 `cambia-esta-clave-123`，**仅限本地开发**，登录后系统会要求修改）：`admin`（superadmin）、`terapeuta1` …… `terapeuta4`、`lectura` 和 `calendario`（见 `supabase/seed.sql`）。

在 Supabase Auth 里，把 `http://localhost:3000/**` 加进 *Redirect URLs*（用于找回密码），并开启 *Secure password change*。在生产环境里，找回密码的邮件需要你自己的 SMTP：见[技术手册](./docs/manual-tecnico.md#6-correo-recuperar-contraseña)。

### WhatsApp 机器人（可选）

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRET 和 DEMO_TOKEN 必填（≥ 16 个字符）
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true` 会启用 `POST /demo/simulate`，供面板里的模拟器使用。生产环境请保持 `false`。

### 测试

```bash
cd web && npm test                                  # 纯规则：收款、营业时间、CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # 在本地数据库上测试权限（RLS）
```

端到端测试（需要跑起来的应用和一个测试用的 Supabase）：

```bash
cd scripts/tests
cp .env.example .env      # 指向测试环境，千万不要指向生产环境
npm install && node run-all.js
```

### 部署

- **Web**：任何支持 Node.js 的托管平台，根目录设为 `web/`（Vercel、Netlify、Render、VPS）。按 `web/.env.example` 配置变量。`SUPABASE_SERVICE_ROLE_KEY` 只能放在服务器上。
- **数据库**：测试和生产各用一个**独立**的 Supabase 项目。用 `supabase db push` 执行迁移（或者在新项目里粘贴 `supabase/instalacion-completa.sql`）。不要在生产环境运行 `seed.sql`。如果新增了迁移，运行 `npm run sql:instalacion` 并提交生成的文件（CI 会检查）。
- **机器人**：任何能跑容器的主机（有 `bot/Dockerfile`）。

### 业务规则与可追溯性

每条业务规则只存在于**一个地方**，其他代码都来调用它（就像 WMS 里的中心命令）：
- `web/src/lib/domain/pagos.ts`：登记收款（分成、所属结算周）。
- `web/src/lib/domain/reglas-pago.ts`：机构与治疗师的分成公式（页面也用它）。
- `web/src/lib/domain/tiempo.ts`：按业务所在时区计算日期和周。
- `web/src/lib/conflict-checker.ts`、`web/src/lib/availability.ts`、`web/src/lib/auth.ts`：日程冲突、可约时间和权限。
- `supabase/migrations/` 里的 SQL 函数（以最后一次定义为准）。

修改这些函数之前：

```bash
npm run impacto -- <nombreDeLaFuncion>   # 完整调用链：谁在调用，哪些页面/API 要重新测试
npm run mapa                              # 重新生成 docs/MAPA.md（也列出 SQL 函数、触发器、策略和 .rpc()）
```

[docs/MAPA.md](./docs/MAPA.md) 自动生成，过期了 CI 就会失败，所以每次改规则，影响到谁都会在同一个提交里留下记录。

### 运维

备份、监控、恢复和数据保留：[docs/OPERACION.md](./docs/OPERACION.md)。另有一个用 GitHub Actions 做的每日加密备份，默认关闭（`.github/workflows/respaldo.yml`）。系统对外开放之前，请填好隐私声明的信息（`NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD`），并**请律师审核**：`/aviso-de-privacidad` 页面只是模板。

### 安全

授权分两层：`/api` 的每个路由都检查角色和归属，Postgres 里还有 RLS 策略（带会话的查询使用用户的 JWT）。迁移 `045_oss_security_hardening.sql` 记录了已做的加固。报告漏洞请看 [SECURITY.md](./SECURITY.md)。

### 许可证

[MIT](./LICENSE)

### 支持这个项目

如果它对你有帮助，可以点本仓库的 **Sponsor** 按钮支持一下（[GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)）。需要定制实施或技术支持，请访问 [strivark.com](https://strivark.com)。
