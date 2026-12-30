<!-- fuente: docs/manual-usuario.md f97786f2b13a -->
# User manual · Consultorio Abierto

[Español](../manual-usuario.md) · **English** · [简体中文](../zh-CN/manual-usuario.md) · [日本語](../ja/manual-usuario.md) · [Português](../pt-BR/manual-usuario.md) · [Deutsch](../de/manual-usuario.md)

> The screenshots show the app in Spanish. If something reads oddly, open an issue with your correction.

A guide to using the system day to day, written for people who **don't code**.
Every task is explained step by step, with real screenshots of the system running on
a computer and on a phone.

> [!NOTE]
> The screenshots use sample data with made-up names (Lucía, Mateo, Ana…)
> and **community psychology** mode. In your system, the wording
> (patient, student, client…), the colors, the fonts and the name of the
> organization may be different (see [Appearance](#714-appearance-colors-fonts-and-home-page-sections)).
> The features are the same. See [Adapt it to your practice](#10-adapt-it-to-your-practice-examples-by-practice-type).

---

## Contents

1. [Before you start: how to read this manual](#1-before-you-start-how-to-read-this-manual)
2. [The system at a glance](#2-the-system-at-a-glance)
3. [Roles and permissions](#3-roles-and-permissions)
4. [Signing in, passwords and two-step verification](#4-signing-in-passwords-and-two-step-verification)
5. [Public website: people looking for care](#5-public-website-people-looking-for-care)
6. [Therapist portal](#6-therapist-portal)
7. [Coordination panel](#7-coordination-panel) (includes [Appearance](#714-appearance-colors-fonts-and-home-page-sections))
8. [Read-only and calendar roles](#8-read-only-and-calendar-roles)
9. [Complete walkthroughs (usage examples)](#9-complete-walkthroughs-usage-examples)
10. [Adapt it to your practice: examples by practice type](#10-adapt-it-to-your-practice-examples-by-practice-type) (includes [how to ask an AI for help](#how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business))
11. [Using it on your phone](#11-using-it-on-your-phone)
12. [AI assistant](#12-ai-assistant)
13. [Troubleshooting](#13-troubleshooting)
14. [Frequently asked questions](#14-frequently-asked-questions)
15. [Language: changing it and fixing a translation](#15-language-changing-it-and-fixing-a-translation)
16. [Glossary](#16-glossary)

---

## 1. Before you start: how to read this manual

| If you are… | Read this first | Then |
|---|---|---|
| Someone looking for care | [5. Public website](#5-public-website-people-looking-for-care) | [14. Frequently asked questions](#14-frequently-asked-questions) |
| A therapist | [4. Signing in](#4-signing-in-passwords-and-two-step-verification) and [6. Therapist portal](#6-therapist-portal) | [9. Walkthroughs](#9-complete-walkthroughs-usage-examples) |
| On the coordination team | [3. Roles](#3-roles-and-permissions) and [7. Coordination panel](#7-coordination-panel) | Everything else |
| A treasurer or board member | [8. Read-only role](#8-read-only-and-calendar-roles) | [7.10 Reports](#710-reports-and-export) |

Here is what the highlighted notes mean:

> [!TIP]
> A shortcut or a good practice.

> [!IMPORTANT]
> Something you shouldn't overlook.

> [!WARNING]
> Something that can cause a problem (with data, money or privacy) if it's done wrong.

There is also help inside the system: the **?** button on each screen explains that
screen, and **Help** in the menu opens a help center with a glossary.

---

## 2. The system at a glance

Consultorio Abierto has three parts: the **public website** (anyone can see it),
the **therapist portal** and the **coordination panel**. Anything that changes the
schedule or the money is **requested** by a therapist and **approved** by the coordination team.

```mermaid
flowchart LR
  subgraph Publico["Public website (no account)"]
    P1[Home] --> P2[How to book]
    P1 --> P3[Therapists]
    P1 --> P4[Appointment request]
    P1 --> P5[Events]
  end
  subgraph Terapeuta["Therapist portal"]
    T1[My schedule] --> T2[Confirm today]
    T3[My service users] --> T4[Profile]
    T5[My requests]
    T6[My payments]
  end
  subgraph Coordinacion["Coordination panel"]
    C1[Approvals]
    C2[Calendar]
    C3[Service users]
    C4[Payments]
    C5[Reports]
  end
  P4 -- "arrives as an intake" --> C1
  T5 -- "asks for changes" --> C1
  C1 -- "approves: creates sessions, payments, discharges" --> C2
  C1 --> C4
```

### Screen map

| Public website | Therapist portal (`/terapeuta`) | Coordination panel (`/admin`) |
|---|---|---|
| Home | Dashboard | Dashboard |
| How to book | My schedule | Calendar |
| Therapists | Confirm today | Service users and profile |
| Events | My service users and profile | Therapists |
| Appointment request | My requests | Approvals |
| Contact | My payments | Payments |
| Privacy notice | Spaces and events | Spaces, events and reminders |
| Sign in / Reset password | Documents | Reports |
| | My statistics | Bot simulator |
| | My account | System parameters |
| | Help | System accounts · Help · Appearance |

---

## 3. Roles and permissions

Nobody signs up on their own: the coordination team creates the accounts (the first one is
created during installation).

| Role | Who it is | Signs in to | What they do |
|---|---|---|---|
| Service user (patient) | The person who receives care | Public website and WhatsApp | Has no account. Requests an appointment, pays and gets reminders. |
| Therapist | The person who gives the sessions | `/terapeuta` | Sees **only** the people assigned to them, confirms sessions, writes notes and **requests** changes. |
| Coordination team | The people who run things | `/admin` | Everything: schedule, people, therapists, payments, approvals, settings and accounts. |
| Read-only | Treasurer, board, auditors | `/admin/reportes` | Can only see reports. Can't export or change anything. |
| Calendar | The person who organizes spaces or events | `/calendario` | Sees the calendar and requests events. |

### Who can do what?

| Action | Therapist | Coordination team | Read-only | Calendar |
|---|:---:|:---:|:---:|:---:|
| See their own sessions | ✅ | ✅ (all of them) | — | ✅ (calendar) |
| Record attendance and write a note | ✅ | ✅ | — | — |
| Create a session or a series | Requests | ✅ | — | — |
| Record a payment | Requests | ✅ | — | — |
| Create an online payment link¹ | ✅ | ✅ | — | — |
| Change a fee, discharge, reassign | Requests | ✅ | — | — |
| Approve or reject requests | — | ✅ | — | — |
| See reports | Their own | ✅ | ✅ | — |
| Export CSV | — | ✅ | — | — |
| Create accounts and change parameters | — | ✅ | — | — |
| Change the appearance (colors, fonts, home page) | — | ✅ | — | — |
| Use the AI assistant² | ✅ | ✅ | ✅ | ✅ |

¹ Only if the organization turned on online payment.

² Only if the organization turned it on. It explains each role's screens and doesn't make changes ([12](#12-ai-assistant)).

> [!IMPORTANT]
> "Requests" means that the therapist fills in the form and the change stays
> **pending** until the coordination team approves it in *Approvals*. That way, nobody
> changes the schedule or moves money without a second review.

---

## 4. Signing in, passwords and two-step verification

### 4.1 Sign in

| Computer | Phone |
|---|---|
| ![Sign-in screen on a computer](../img/escritorio/login.png) | <img src="../img/celular/login.png" alt="Signing in on a phone" width="260"> |

1. Open the system's address and choose **Sign in**.
2. Type your **username** (for example `ana.morales`), not your email.
3. Type your password and press **Sign in**.
4. **Keep me signed in**: check this only on your own device.

> [!TIP]
> If you don't check "Keep me signed in", your session ends when you close the browser. For
> security, it also ends if you stop using the system for a while.

### 4.2 First sign-in: change the temporary password

![Screen for changing the temporary password](../img/escritorio/cambiar-contrasena.png)

The first time, you sign in with the temporary password the coordination team gave you. The
system takes you straight to this screen:

1. Type a new password (at least 8 characters; a long phrase is better).
2. Type it again and confirm. From then on, you sign in with your own password.

### 4.3 I forgot my password

| Computer | Phone |
|---|---|
| ![Resetting a password](../img/escritorio/recuperar.png) | <img src="../img/celular/recuperar.png" alt="Resetting a password on a phone" width="260"> |

```mermaid
flowchart TD
  A[Forgot your password?] --> B{Can you open your email?}
  B -- Yes --> C[Choose 'I forgot my password' and type your email]
  C --> D[Open the link in the email and set a new one]
  D --> E{Did the email arrive?}
  E -- No --> F[Check spam; if it isn't there, ask the coordination team for help]
  B -- No --> F
  F --> G[The coordination team gives you a temporary password]
  G --> H[When you sign in, the system asks you to change it]
```

> [!WARNING]
> The link in the email works **only once** and expires soon. If it has expired, ask for another one.
> If the email never arrives, the organization may not have set up its
> email server yet (technical manual, *Email* section).

### 4.4 Two-step verification (recommended)

Besides your password, the system asks for a 6-digit code that changes every
30 seconds in an app on your phone. Even if someone knows your password, they can't
sign in or see any records.

| Step 1: turn it on | Step 2: scan the code |
|---|---|
| ![Two-step verification screen](../img/escritorio/seguridad-1.png) | ![QR code for the authenticator app](../img/escritorio/seguridad-2-qr.png) |

1. Install an authenticator app: Google Authenticator, Microsoft Authenticator, 1Password or another one.
2. In the system, tap the **padlock** next to your name (at the bottom of the menu) or go to `/seguridad`.
3. Choose **Turn on two-step verification**.
4. In the app, add an account and **scan the QR code**. If you can't, type in the key shown below it.
5. Type the 6-digit code shown in the app and press **Confirm and turn on**.

From then on, the system asks for the code after your password.

> [!IMPORTANT]
> **If you lost your phone**, ask the coordination team to remove verification from your
> account (this is recorded in the audit log). Sign in with your password and turn it on again.

> [!NOTE]
> The key and the code in the screenshot come from a test database that no longer exists.

---

## 5. Public website: people looking for care

Service users **don't have an account**. Everything happens on the public website and,
if the organization uses it, on WhatsApp.

### 5.1 Home

| Computer | Phone | Menu on a phone |
|---|---|---|
| ![Home page](../img/escritorio/publico-inicio.png) | <img src="../img/celular/publico-inicio.png" alt="Home page on a phone" width="230"> | <img src="../img/celular/publico-menu.png" alt="Open menu on a phone" width="230"> |

The home page introduces the organization and its services, and has the button for
booking. On a phone, the menu is under the ☰ icon at the top right.

### 5.2 How to book

![How to book](../img/escritorio/publico-como-agendar.png)

This page explains the whole process: you write on WhatsApp, a fee is agreed based on your
situation, you are assigned a therapist and you get started.

### 5.3 Meet the team

![Therapist directory](../img/escritorio/publico-terapeutas.png)

The directory shows the therapists the coordination team has marked as public, with
their approach and specialties.

### 5.4 Request an appointment with the form

| Computer | Phone |
|---|---|
| ![Appointment request form](../img/escritorio/publico-solicitud.png) | <img src="../img/celular/publico-solicitud.png" alt="Form on a phone" width="260"> |

1. Enter your name, what you like to be called and your age range.
2. Leave a phone number (preferably one with WhatsApp) and, if you want, an email.
3. Briefly describe why you're looking for care.
4. Enter an emergency contact.
5. If you have a preference, choose a therapist and days.
6. Accept the privacy notice and press **Submit request**.

Your request reaches the coordination team as an **intake** (see [7.5](#75-approvals-and-new-intakes)) and they get in touch with you.

> [!IMPORTANT]
> **People under 18.** By default, the form doesn't accept minors and asks them
> to write to the organization. If the organization allows it, the
> "< 18" option appears, and the form asks for a parent's or guardian's details and consent.

### 5.5 Events

![Public events](../img/escritorio/publico-eventos.png)

Workshops and open activities. The coordination team decides which events are public.

### 5.6 Pay online (if the organization turned it on)

1. You receive a **payment link** by WhatsApp or email.
2. Open it: it takes you to a secure Stripe or Mercado Pago page.
3. Pay by card or with any other method the provider offers.
4. That's it: you don't have to send a receipt. The payment shows up in the system by itself.

### 5.7 WhatsApp (if the organization has it turned on)

Once the coordination team adds you to the system, the WhatsApp assistant recognizes you by your
number and offers you these options:

| Option | What happens |
|---|---|
| Send a payment receipt | You send the photo and the coordination team reviews it. |
| Request a schedule change | One time or permanent; the coordination team approves it. |
| Cancel an appointment | The cancellation is recorded. |

You also get reminders: one about 48 hours before each session and, on
Mondays, a notice about the week's payments if your fee is more than zero.

### 5.8 Your data

The **privacy notice** (`/aviso-de-privacidad`) explains what data is stored,
what it's for and how to ask for it to be corrected or deleted (known in Mexico as ARCO rights).

---

## 6. Therapist portal

Your portal is at `/terapeuta`. You see **only** the people assigned to you.

| Computer | Phone | Menu on a phone |
|---|---|---|
| ![Therapist dashboard](../img/escritorio/terapeuta-dashboard.png) | <img src="../img/celular/terapeuta-dashboard.png" alt="Dashboard on a phone" width="230"> | <img src="../img/celular/terapeuta-menu.png" alt="Portal menu on a phone" width="230"> |

### 6.1 Dashboard

A summary of the people you're seeing, today's sessions, your income for the month and alerts.

> [!WARNING]
> If you see an orange notice about **sessions without a note**, the payout for your weekly
> settlement is frozen until you complete those notes.

### 6.2 My schedule

| Computer | Phone |
|---|---|
| ![My weekly schedule](../img/escritorio/terapeuta-mi-agenda.png) | <img src="../img/celular/terapeuta-mi-agenda.png" alt="My schedule on a phone" width="260"> |

Your week from Monday to Saturday, by time slot, in Mexico City
time. Use **Previous** and **Next** to change weeks. Tap a session
to see its details and space. On a phone, the days appear one below the other.

### 6.3 Confirm today: attendance and notes

| Computer | Phone |
|---|---|
| ![Confirming the day's sessions](../img/escritorio/terapeuta-confirmar.png) | <img src="../img/celular/terapeuta-confirmar.png" alt="Confirming on a phone" width="260"> |

1. When each session ends, go to **Confirm today**.
2. Mark **Attended** or **No-show**.
3. Write the note (at least 100 characters by default; the coordination team can change this).
4. If you were paid in cash, record it right here.

Today's sessions that you've already recorded are at the top; tomorrow's are at the bottom. You can
confirm up to 24 hours in advance.

### 6.4 My service users and the profile

| List | Profile |
|---|---|
| ![List of assigned people](../img/escritorio/terapeuta-mis-pacientes.png) | ![A person's profile](../img/escritorio/terapeuta-ficha.png) |

Each card opens that person's **profile**. In the profile you'll find:

- **Active weekly series** (green strip): the person's regular day and time.
- **Personal details** → *Suggest a change*: you ask for a detail to be corrected.
- **Process** → *Fee*, *Discharge*, *Reassign*, *Edit*: each button creates a request.
- **Documents** → *Upload*: attach files to the record.
- **Recent sessions** and **Recent payments**.
- **New session** and **New series** (top right): these ask the coordination team for sessions.

### 6.5 Create an online payment link

![Recent payments with the Create payment link button](../img/escritorio/terapeuta-ficha-pagos.png)

This only appears if the organization turned on online payment.

1. In the profile, go to **Recent payments**.
2. Check the amount (it comes filled in with the person's fee) and press **Create payment link**.
3. The link is copied automatically: paste it into WhatsApp or an email.
4. When the person pays, the payment shows up as **verified**, with the same split as a bank transfer.

| Link status | What it means |
|---|---|
| Awaiting payment | The person hasn't paid yet. |
| Paid | The provider confirmed the payment and it's already recorded. |
| Payment failed | The card was declined or the charge was canceled. |

### 6.6 My requests

![My requests](../img/escritorio/terapeuta-mis-solicitudes.png)

Everything that changes the schedule or the money: a new session, a weekly series, a schedule
change, a discharge, a payment, a fee change or a reassignment. Here you can see whether each request
is **pending**, **approved** or **rejected** (with the reason).

```mermaid
stateDiagram-v2
  [*] --> Pending: the therapist sends it
  Pending --> Approved: the coordination team approves
  Pending --> Rejected: the coordination team rejects (with a reason)
  Pending --> Canceled: it is canceled before it's reviewed
  Pending --> Expired: 7 days go by with no answer
  Approved --> [*]: the system applies the change
```

### 6.7 My payments

![My payments](../img/escritorio/terapeuta-pagos.png)

Your share of each payment and your weekly settlements. The **balance policy** determines what
happens to the cash you collected:

| Policy | What happens to the cash |
|---|---|
| Carry over | It adds up and is deducted from the next settlement. |
| Settle | It is deposited to the organization every week. |

### 6.8 Spaces, events, documents and statistics

| Spaces | Events |
|---|---|
| ![Space availability](../img/escritorio/terapeuta-consultorios.png) | ![Events at the center](../img/escritorio/terapeuta-eventos.png) |

| Documents | My statistics |
|---|---|
| ![Shared documents](../img/escritorio/terapeuta-documentos.png) | ![Personal statistics](../img/escritorio/terapeuta-mi-estadistica.png) |

- **Spaces**: check availability before you request a session.
- **Events**: closures, workshops and meetings at the center.
- **Documents**: what the coordination team shares with you; if a document needs a signature, sign it on screen.
- **My statistics**: sessions per month, total income and attendance.

### 6.9 My account

![My account](../img/escritorio/terapeuta-cuenta.png)

Change your password (you'll be asked for the current one). You manage two-step verification
from the **padlock** in the menu ([4.4](#44-two-step-verification-recommended)).

---

## 7. Coordination panel

Your panel is at `/admin`.

### 7.1 Dashboard

| Computer | Phone | Menu on a phone |
|---|---|---|
| ![Coordination dashboard](../img/escritorio/admin-dashboard.png) | <img src="../img/celular/admin-dashboard.png" alt="Dashboard on a phone" width="230"> | <img src="../img/celular/admin-menu.png" alt="Panel menu on a phone" width="230"> |

| Card | What it counts |
|---|---|
| Service users in care | People who are active today. |
| New this month | People added this month. |
| Sessions this week | Sessions scheduled from Monday to Saturday. |
| Weekly income | Payments recorded during the week. |
| Pending receipts | Bank transfers that haven't been verified. |
| Pending approvals | Requests waiting for your review. |

Below them are the week's schedule, the pending approvals and the incomplete
*onboardings* (people who are missing some details).

### 7.2 Calendar

| Week | New session |
|---|---|
| ![Weekly calendar](../img/escritorio/admin-calendario.png) | ![Window for creating a session](../img/escritorio/admin-calendario-nueva-sesion.png) |

It shows last week, this week and the next two. Each session has its
therapist's color.

**Create a session**

1. Press **New session**.
2. Choose the person, therapist, date, length and space.
3. The system only offers you times when the space is free.
4. Press **Create session**.

**Create a series** (for example, every Monday at 10:00): press
**Schedule recurring**, then choose how many weeks apart and how many sessions. Before you
create it, you'll see how many sessions will be generated.

> [!TIP]
> If the therapist already has another session at that time, the system marks it with ⚠.
> You can still schedule it if you confirm. **Unlimited** virtual rooms never
> cause a space conflict.

### 7.3 Service users and profile

| List | Profile |
|---|---|
| ![List of service users](../img/escritorio/admin-pacientes.png) | ![Full profile in the coordination panel](../img/escritorio/admin-ficha.png) |

This is where you add, edit and discharge people. The **preferred name** is the one shown in the calendar and
on WhatsApp. The **Discharged** status archives without deleting. The coordination team's profile view
also shows the note history, the source (form, WhatsApp) and any
missing documents (for example, an INE, Mexico's voter ID card, or an agreement letter).

![Payments in the profile with a payment link](../img/escritorio/admin-ficha-pagos.png)

### 7.4 Therapists

![Therapist team](../img/escritorio/admin-terapeutas.png)

Their details, rate, calendar color, whether they appear on the public website and their
balance policy.

### 7.5 Approvals and new intakes

| Pending | Intakes from the form |
|---|---|
| ![Pending requests](../img/escritorio/admin-aprobaciones.png) | ![New intakes](../img/escritorio/admin-aprobaciones-ingresos.png) |

Each card shows **Before** and **Requested**, who asked for it and when it expires.

| When you approve… | The system… |
|---|---|
| A payment | Creates the record with the correct organization/therapist split. |
| A series | Creates all of its sessions. |
| A session | Automatically discards the space reservations that conflicted with it. |
| A fee change | Saves the new fee in the profile. |
| A discharge | Changes the person's status to **Discharged**; their history is kept. |
| An intake | Adds the person; you then assign them a therapist and a fee. |

Anything rejected stays in the **History** with its reason. **Pre-authorize** records
in advance the phone number of someone who is going to write on WhatsApp, with their
therapist and fee, so the assistant recognizes them and adds them automatically.

### 7.6 Payments

| Computer | Phone |
|---|---|
| ![Payments](../img/escritorio/admin-pagos.png) | <img src="../img/celular/admin-pagos.png" alt="Payments on a phone" width="260"> |

All the payments. Verify bank transfers (an orange badge means unverified),
check the split and download receipts. Cash is recorded as an amount the
therapist owes until their weekly settlement. Online payments arrive already verified, with the
note "Online payment" and the provider.

```mermaid
flowchart LR
  A[Session held] --> B{How did they pay?}
  B -- Bank transfer --> C[Receipt] --> D[Coordination team verifies]
  B -- Cash --> E[The therapist records it] --> F[Owed until the settlement]
  B -- Online link --> G[The provider confirms] --> H[Payment verified automatically]
  D --> I[Organization / therapist split]
  F --> I
  H --> I
  I --> J[Weekly settlement]
```

### 7.7 Spaces and events

| Spaces | Events |
|---|---|
| ![Spaces](../img/escritorio/admin-consultorios.png) | ![Events](../img/escritorio/admin-eventos.png) |

- **Spaces**: add offices, rooms and virtual rooms. Deactivate one so it doesn't show up when scheduling.
- **Events**: closures, workshops and meetings; decide whether they're public.

### 7.8 Reminders

![Reminders](../img/escritorio/admin-recordatorios.png)

What the WhatsApp assistant sends on its own (Mondays at 9:00, the week's payments; every
hour, sessions within the next 48 hours) and your internal reminders.

### 7.9 Bot simulator

![WhatsApp assistant simulator](../img/escritorio/admin-simulador.png)

Try out conversations with the WhatsApp assistant without touching real data.

### 7.10 Reports and export

![Reports](../img/escritorio/admin-reportes.png)

Figures for the current month, the quarter and the year: income and attended sessions
for each period, plus how many service users are in care and how many have a free spot.
Below are three charts: sessions attended per therapist this year, paying service users
and those with a free spot, and income over the last 6 months.

The periods are fixed: there is no weekly view and no filter by date or by therapist.
The settlement (gross share, cash owed and net amount to deposit) is in *Payments*,
where you choose the period and the therapist. This screen has no export button.

Only the coordination team can export to CSV. Each screen has its own button:
**Export sessions** in *Calendar*, **Export events** in *Events*,
**Export CSV** in *Therapists* and *Service users*, and **Export** in *Payments*.

> [!WARNING]
> The CSV files contain personal data. Every export is recorded in the audit log,
> including the one in *Payments*, even though that file is put together in your browser.
> Store them encrypted and delete them when you no longer need them. By default, they don't include
> the reason for the visit, notes or emergency contact.

### 7.11 System parameters

![System parameters](../img/escritorio/admin-configuracion.png)

Base fee, rate threshold, split percentages, minimum number of characters for
notes and settlement policies. At the top is the **platform default language**: the
language for anyone who hasn't chosen one and for messages prepared for other people (section 15).

> [!IMPORTANT]
> Changes apply from the **next settlement** on, never retroactively.

### 7.12 System accounts

![System accounts](../img/escritorio/admin-usuarios.png)

1. **Create account**: name, username, email, phone, role, language (optional) and a temporary password. A therapist's account must be linked to their therapist record.
2. The person signs in and the system asks them to change the password ([4.2](#42-first-sign-in-change-the-temporary-password)).
3. **Deactivate** instead of deleting: this keeps the history and cuts off access immediately.
4. **Change password**: assigns a temporary one to someone who isn't getting the email.
5. **Remove two-step verification**: for someone who lost their phone. It is recorded in the audit log.

### 7.13 Help

![Help center](../img/escritorio/admin-ayuda.png)

A glossary and an explanation of every screen, using the wording of your practice type.

### 7.14 Appearance: colors, fonts and home page sections

Here you decide how the system looks, without coding: the public website, the therapist
portal and the panel all change together. Only the coordination team (superadmin) has access.

![Appearance editor with a theme selected and its preview](../img/escritorio/apariencia-1-tema.png)

The screen has two parts: you choose on the left, and on the right you see a
**preview** of the site with your changes. Nothing changes for the public until you
save.

```mermaid
flowchart LR
  A[Choose a theme] --> B[Adjust colors and fonts]
  B --> C[Arrange the home page sections]
  C --> D{Do you like the preview?}
  D -- No --> E[Undo changes]
  E --> A
  D -- Yes --> F[Save changes]
  F --> G[The site updates in a few seconds]
```

**Step by step**

1. Go to **Appearance** (menu, *Settings* section).
2. **Theme**: tap one to use it as a starting point. Each theme comes with its own colors,
   fonts and corner style.
3. **Colors**: tap the color box to pick one, or type the code (for
   example `#3F6B57`). There are six: accent (buttons and links), text, background,
   cards, borders and secondary text.
4. **Typography**: choose the font for headings and the one for text. Below each
   list you'll see a sample. You can set headings in uppercase.
5. **Shape**: square, soft or round corners on buttons and cards.
6. **Home page sections**: move each section up or down with the arrows, and uncheck
   the ones you don't want to show.
7. Check the preview and tap **Save changes**. Open **View site** to
   make sure it looks right.

![Home page sections: Services moved up and Mission and fees is hidden](../img/escritorio/apariencia-2-inicio.png)

**The included themes**

| Theme | What it looks like | Who it's for |
|---|---|---|
| **Sage** (default) | Sage green, off-white and serif headings | Practices and organizations that want a calm feel |
| **Mist** | Blue and gray, modern lettering | Clinics with a sober, professional image |
| **Clay** | Terracotta and cream, round corners | Warm, friendly practices |
| **Lavender** | Deep lilac on white | Wellness spaces |
| **Night** | Midnight blue background with a gold accent | People who prefer dark screens |

| Mist | Clay | Lavender | Night |
|---|---|---|---|
| ![Home page with the Mist theme](../img/escritorio/tema-bruma.png) | ![Home page with the Clay theme](../img/escritorio/tema-arcilla.png) | ![Home page with the Lavender theme](../img/escritorio/tema-lavanda.png) | ![Home page with the Night theme](../img/escritorio/tema-noche.png) |

**Usage examples**

- *Use your logo's colors*: choose the closest theme and change only the
  **accent** to your logo's main color.
- *A shorter home page*: hide *Mission and fees* and move *Services* up.
- *No donations*: the *Donations* section only appears if donations are turned on; here
  you can also hide it.

> [!TIP]
> If you see a yellow notice ("hard to read"), that color has low contrast and
> some people will have trouble reading it. Adjust it before you save.

> [!NOTE]
> **Undo changes** goes back to the last version you saved. **Back to the original
> theme** applies the Sage theme (you can still decide not to save). A color that isn't written correctly
> won't be saved: the system lets you know.

---

## 8. Read-only and calendar roles

| Role | Signs in to | Can | Can't |
|---|---|---|---|
| Read-only | Reports | See the figures for the month, quarter and year | Export or change any data |
| Calendar | `/calendario` | See the calendar and request events | See records or payments |

Both can turn on two-step verification at `/seguridad`.

---

## 9. Complete walkthroughs (usage examples)

### 9.1 From the request to the first session

```mermaid
sequenceDiagram
  actor Paula as Paula (looking for care)
  participant Sitio as Public website
  actor Coord as Coordination team
  actor Ana as Ana (therapist)
  Paula->>Sitio: Fills in the appointment request
  Sitio->>Coord: Arrives in Approvals › Intakes
  Coord->>Coord: Approves it and assigns Ana, with a $200 fee
  Coord->>Coord: Schedules a series: Mondays at 10:00
  Ana->>Ana: Sees Paula in My service users and in My schedule
  Note over Paula,Ana: Monday: first session
  Ana->>Ana: Confirm today › Attended + note
```

1. **Paula** fills in the form ([5.4](#54-request-an-appointment-with-the-form)).
2. **The coordination team** sees her in *Approvals › Intakes*, approves her and assigns her to Ana with a $200 fee, in Mexican pesos ([7.5](#75-approvals-and-new-intakes)).
3. **The coordination team** schedules a weekly series on Mondays at 10:00 ([7.2](#72-calendar)).
4. **Ana** sees Paula in *My service users* and the session in *My schedule*.
5. On Monday, Ana marks **Attended** and writes the note ([6.3](#63-confirm-today-attendance-and-notes)).

### 9.2 Charge for a session with a payment link

1. Ana opens Lucía's profile › *Recent payments* › **Create payment link** ($200).
2. She pastes the link into WhatsApp.
3. Lucía pays from her phone.
4. The payment shows up as **verified** in the profile and in the coordination team's *Payments*.

### 9.3 Change a person's fee

1. Ana opens Sofía's profile › *Process* › **Fee** and proposes $200, with a reason.
2. In *Approvals*, the coordination team sees "Before: $150 · Requested: $200" and approves it.
3. Sofía's profile now has the new fee.

### 9.4 Closing the week (settlement)

1. In *Payments*, the coordination team checks that no bank transfers are left unverified.
2. In *Dashboard*, Ana checks that she has no sessions **without a note**.
3. The coordination team opens *Payments*, picks the week and presses **Export**: the CSV shows the therapist's share of each payment.
4. Each therapist sees their net amount in *My payments*.

---

## 10. Adapt it to your practice: examples by practice type

The system works for any practice with appointments and per-person fees. Whoever
installs it chooses the practice type with a single option (`NEXT_PUBLIC_NICHO`, see the technical
manual). The wording, the statuses, the help and the home page change; the
features are the same.

| Practice type | Person served | Professional | Appointment | Place | Note |
|---|---|---|---|---|---|
| `psicologia-comunitaria` | service user | therapist | session | space | clinical note |
| `psicologia` | patient | therapist | session | office | clinical note |
| `nutricion` | patient | specialist | consultation | office | follow-up note |
| `fisioterapia` | patient | physical therapist | session | room | progress note |
| `tutorias` | student | teacher | class | classroom | progress note |
| `coaching` | client | coach | session | room | follow-up note |
| `generico` (default) | client | professional | session | room | follow-up note |

### Usage examples

| Practice | How they use it |
|---|---|
| **Community psychology center** | Different fees per person depending on their situation, an 80/20 split with the nonprofit, donations turned on and the WhatsApp bot for receipts. |
| **Nutrition practice** | A specialist schedules biweekly consultations with a series every 2 weeks; the follow-up note keeps track of weight and goals; she charges with a payment link before each consultation. |
| **Physical therapy clinic** | Three rooms and five physical therapists; the calendar prevents double-booked rooms; every session has a progress note; the coordination team sees attendance per physical therapist in Reports. |
| **Tutoring center** | Students with weekly classes in classrooms or in an unlimited virtual room; the teachers confirm attendance and write a progress note for the families. |
| **Professional coaching** | Clients with weekly sessions; each coach creates their own payment link; no donations. |

> [!TIP]
> This manual uses the wording for community psychology. Your system
> will show the wording for your practice type, in the WhatsApp bot too.

### How to ask an AI to help you edit it or adapt it to your business

An AI assistant (ChatGPT, Claude, Gemini, Copilot or whichever you use) can help you
choose colors, write the text for your website or prepare the changes for your
developer. You don't need to know how to code: you need to give it **good context**.

```mermaid
flowchart LR
  A[1. Explain your business] --> B[2. Say what you want to change]
  B --> C[3. Share screenshots or files]
  C --> D[4. Ask for the result in a clear format]
  D --> E[5. Review and test before publishing]
```

**1. What to tell it**

- What your practice is, who you serve and in which city.
- That you use **Consultorio Abierto**, an open source system for appointments.
- What you want to achieve ("make it look warmer", "make it say *patient* instead of *service user*").
- What must not change (for example, the payment split).

**2. What to share with it**

| For… | Share |
|---|---|
| Colors and fonts | A screenshot of your site and your logo |
| Website text | A screenshot of the home page and the current text |
| Changes your developer will make | The files listed in the [technical manual](manual-tecnico.md#19-how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business) |

> [!WARNING]
> Never share passwords, keys (`SUPABASE_SERVICE_ROLE_KEY`, Stripe or
> Mercado Pago keys), the `.env` file or any data about the people you serve.

**3. Sample prompts to copy**

- *Colors*: "I have a nutrition practice in Puebla. My logo is olive
  green (#6B7A2E). I use Consultorio Abierto, which has an editor with 6 colors:
  accent, text, background, cards, borders and secondary text. Suggest the 6 #RRGGBB
  codes so the text is easy to read (contrast of 4.5 to 1 or higher) and explain each one."
- *Text*: "Write the title, the main text, the mission and six services for
  the home page of a tutoring center for middle school students. Use a friendly tone, without
  exaggerating. Each service should have a short title and one sentence."
- *Practice type*: "I want to use Consultorio Abierto for a music school.
  What words would you use for person served, professional, appointment, place and note?"

**4. Before you publish**

1. Enter the colors in **Appearance** and check the preview: if you get a contrast
   notice, ask the AI for another option.
2. Read the text out loud: make sure it says what you really offer.
3. Hand any code changes to your developer along with the review checklist in the
   technical manual: they don't get published without testing.

---

## 11. Using it on your phone

The whole system works on phones, tablets and computers, on any operating
system, with an up-to-date browser (Chrome, Edge, Firefox or Safari from 2023
or later).

| Therapist portal | Coordination panel | Calendar |
|---|---|---|
| <img src="../img/celular/terapeuta-mis-pacientes.png" alt="My service users on a phone" width="230"> | <img src="../img/celular/admin-aprobaciones.png" alt="Approvals on a phone" width="230"> | <img src="../img/celular/admin-calendario.png" alt="Calendar on a phone" width="230"> |

- **Therapists**: there's a bar at the bottom with Schedule, Service users, Confirm and Requests; everything else is under ☰.
- **Coordination team**: the full menu is under ☰.
- Swipe sideways to see the rest of a wide table.

> [!TIP]
> On your phone, you can add the system to your home screen from the browser's
> menu ("Add to Home Screen") so you can open it with one tap.

---

## 12. AI assistant

If your organization turned it on, the **Assistant** button appears at the bottom
right of the panel. It's a chat that explains how to use the system and helps you write
text (notices, reminders, messages). It can't see the system's data and it doesn't make
changes for you: it tells you the steps so you can do them yourself.

| Coordination team on a computer | Coordination team on a phone |
|---|---|
| ![Assistant open in the coordination panel](../img/escritorio/asistente.png) | <img src="../img/celular/asistente.png" alt="Assistant on a phone" width="260"> |

| Therapist on a computer | Therapist on a phone |
|---|---|
| ![Assistant open in the therapist portal](../img/escritorio/asistente-profesional.png) | <img src="../img/celular/asistente-profesional.png" alt="Portal assistant on a phone" width="260"> |

*The screenshots show test mode: the answer is a fixed text, not one from an
AI model. When the assistant is really turned on, the answer explains the steps.*

### 12.1 How to use it

1. Go to your panel and tap **Assistant** (on a phone, it's above the bottom bar).
2. Type your question and tap **Send** (or press Enter; Shift + Enter adds a
   line break). When the chat is empty, you can also tap one of the sample
   questions.
3. Read the answer and follow the steps on your screen.
4. To start over, tap **New conversation** (the circular arrow at the top; it appears once there are messages). To
   close the chat, tap **X** or press Esc.

The conversation isn't saved: it's erased when you reload the page or close the tab.

### 12.2 What to ask it

| If you are… | Examples |
|---|---|
| On the coordination team | "How do I record a payment?", "What does Paused mean?", "How do I schedule a weekly series of sessions?", "Write a notice that we'll be closed for the holidays from December 24 to 26." |
| A therapist | "How do I confirm an appointment?", "What happens if I don't write the clinical note?", "Help me write a session reminder for tomorrow at 5 pm." |
| Read-only | "What do the free spots in the report mean?", "What does the weekly settlement show?" |
| Calendar | "How do I request an event?", "Who approves my event requests?" |

For other practice types, the assistant uses their wording: in nutrition, "How do I
change a patient's fee?"; in tutoring, "Write a notice for students
about Thursday's classroom change".

### 12.3 What it doesn't do

- **It can't see your data.** It doesn't know which appointments, payments or people there are. If you ask about something
  specific ("when is Ana's next session?"), it tells you which screen to check.
- **It doesn't make changes.** It doesn't schedule, record payments, approve or delete anything.
- **It doesn't give clinical guidance** or diagnoses: it only helps with using the system and
  with administrative work.
- **It can make mistakes.** If something doesn't match what you see, check the **?** button on the
  screen or ask the coordination team.

> [!WARNING]
> **Don't type personal data** about service users (names, phone numbers,
> reasons for the visit, notes). Depending on how your organization set it up, what you
> type is sent to an AI provider or processed on the organization's own
> server; the notice at the top of the chat tells you which. When you ask for a text, use
> blanks: "Write a reminder for [name] on [day]".

### 12.4 What each role sees

The assistant only explains the screens your account can open, and it knows which
screen you're on.

| Role | What it explains | If you ask about something else |
|---|---|---|
| Coordination team | The whole coordination panel | You can ask about any screen in the panel |
| Therapist | Only their portal (schedule, confirm, service users, requests, payments…) | It answers that this isn't available for your account and that you should ask the coordination team |
| Read-only | Only reports | Same |
| Calendar | Only the calendar and event requests | Same |

### 12.5 If it's turned off or doesn't respond

- **It's turned off:** only the coordination team sees the button; when they open it, it explains that it still
  needs to be turned on and what to check. Whoever installed the system turns it on (technical manual,
  *AI assistant*). The rest of the team doesn't see the button.
- **"You're going too fast":** each person can ask 20 questions per minute. Wait a
  minute.
- **"The assistant couldn't respond":** let whoever manages the system know; the cause
  is in the provider's settings.

---

## 13. Troubleshooting

| What you see | Likely cause | What to do |
|---|---|---|
| "Incorrect username or password" | You typed your email instead of your username, or there's a mistake with uppercase letters | Use your **username**; if you don't remember it, ask the coordination team. |
| "Too many attempts" | Several failed attempts in a row | Wait 15 minutes or ask for a temporary password. |
| The password reset email doesn't arrive | It went to spam, or email isn't set up | Check spam; if it isn't there, ask the coordination team for a temporary password. |
| "The code isn't correct" (two-step verification) | The code has already changed or your phone's clock is wrong | Use the current code and set your phone's clock to automatic. After 5 attempts, wait 5 minutes. |
| "Your account is inactive" | The coordination team deactivated the account | Ask them to reactivate it. |
| The time I wanted doesn't appear | The space is already taken | Choose another space or the virtual room. |
| I recorded a payment and it doesn't show up | It's waiting for approval | Check *My requests*. |
| My settlement is frozen | There are sessions without a note | Complete the notes in *Confirm today*. |
| I don't see the "Create payment link" button | Online payment isn't turned on | Whoever installed the system turns it on (technical manual, *Online payment*). |
| The link says "Payment failed" | The card was declined or the payment was canceled | Create a new link or use another payment method. |
| I don't see the "Assistant" button | The AI assistant isn't turned on | Ask the coordination team; whoever installed the system turns it on (technical manual, *AI assistant*). |

---

## 14. Frequently asked questions

**Can I use it on my phone?** Yes, see [11](#11-using-it-on-your-phone).

**Do service users need an account?** No. They use the public website and WhatsApp.

**Can a therapist see other therapists' service users?** No. They only see their own.

**What if I make a mistake when confirming a session?** Ask the coordination team to correct it; the change is recorded in the audit log.

**Is a person's data deleted when they are discharged?** No. They are archived (**Discharged** status) with their history.

**Why can't a therapist schedule directly?** So that the schedule and the money get a second review from the coordination team.

**Is online payment required?** No. It's optional, and the organization decides.

**Where can I see my share of each payment?** In *My payments*.

**How do I change the wording (patient, session…)?** By choosing the practice type during installation ([10](#10-adapt-it-to-your-practice-examples-by-practice-type)).

**Can I change the colors and fonts without coding?** Yes, in *Appearance* ([7.14](#714-appearance-colors-fonts-and-home-page-sections)).

**Can I add my logo?** The system shows the first letter of the name in the accent color. To use an image as your logo, a developer has to change one file (technical manual, *Appearance*).

**Can the AI assistant see records or make changes?** No. It only explains how to use the system and helps you write text ([12](#12-ai-assistant)).

**Can an AI help me adapt it?** Yes, with good context and as long as you review the result before publishing ([guide](#how-to-ask-an-ai-to-help-you-edit-it-or-adapt-it-to-your-business)).

---

## 15. Language: changing it and fixing a translation

The app is available in Spanish, English, Simplified Chinese, Japanese, Portuguese and
German, with variants for Latin America, the UK and Portugal.

**Changing the language.** Use the language selector (translate icon). In the system
it sits at the bottom of the menu, above your name; it also appears below the sign-in
form and at the bottom of the public website. When you're signed in, your choice is
saved in your account and follows you to any device or browser. Without signing in, it's
saved only in that browser.

- If you haven't chosen one, you see the platform default language, which the
  coordination team picks in *Settings*. If they haven't picked one, it's the
  installation's language ([technical manual, *Languages*](manual-tecnico.md#languages)); if that wasn't set either, it's Mexican Spanish.
- The coordination team can set an account's language when creating or editing it in
  *Users* (*Language* field), so the person uses the app in their language from day one.
  After that, everyone changes their own with the selector. If the person is signed in at
  the time, the change reaches them within 10 minutes.
- Dates and numbers follow the language you chose; the currency (MXN) and the time zone don't change.
- What the system saves or prepares for someone else (for example, the summary of a
  request in *Approvals*) comes out in the platform default language, not in yours.
- The WhatsApp bot is still in Spanish only. The password reset email is the same for the
  whole installation: it goes out in the language its template was installed in.

**Fixing a translation.** The translations were made with the help of AI and still need
to be read by a native speaker. If a text sounds odd or is wrong, open an issue on GitHub
with the screen, the text you see and what it should say. Someone who codes fixes it in
that language's catalog, `web/src/idiomas/<idioma>.json` ([technical manual, *Languages*](manual-tecnico.md#languages)).

---

## 16. Glossary

| Term | Meaning |
|---|---|
| Accent | The main color of buttons, links and details. You change it in *Appearance*. |
| Discharge | The formal end of a person's process. Their history is kept. |
| Approval | The coordination team's review of a therapist's request. |
| AI assistant | A chat in the panel that explains how to use the system and helps you write text. It can't see data or make changes. |
| Audit log | A record of who did what and when (changes, exports, sign-ins). |
| Weekly settlement | The calculation of what each therapist is due for the week. |
| Contrast | How clearly one color stands out from another. With low contrast, text is hard to read. |
| Fee | What a person pays per session. It can be $0 (a free spot). |
| Profile | A person's record: details, process, notes, sessions, payments and documents. |
| Intake | An appointment request that comes in from the public form. |
| Payment link | A link for paying online with Stripe or Mercado Pago. |
| Practice type | The kind of practice (psychology, nutrition, tutoring…). It changes the system's wording. |
| Note | What is written down after each session (clinical, follow-up, progress…). |
| Onboarding | The initial details still missing for someone who was just added. |
| Balance policy | What happens to the cash a therapist collects (carry over or settle). |
| Pre-authorize | To record in advance someone who will write on WhatsApp, so the assistant can add them. |
| Payment split | How each payment is divided between the organization and the therapist. |
| Series | Sessions that repeat every set number of weeks, on the same day at the same time. |
| Theme | A set of colors, fonts and corners that you choose in *Appearance*. |
| Two-step verification | A code from your phone that is requested in addition to your password. |
