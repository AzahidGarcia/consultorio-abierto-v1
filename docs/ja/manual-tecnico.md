<!-- fuente: docs/manual-tecnico.md cec854cbb2ff -->
# 技術マニュアル · Consultorio Abierto

[Español](../manual-tecnico.md) · [English](../en/manual-tecnico.md) · [简体中文](../zh-CN/manual-tecnico.md) · **日本語** · [Português](../pt-BR/manual-tecnico.md) · [Deutsch](../de/manual-tecnico.md)

> スクリーンショットは、スペイン語で表示したアプリの画面です。不自然な日本語を見つけたら、修正案を添えてissueでお知らせください。

Consultorio Abiertoをインストール、デプロイ、保守する人のためのマニュアルです。アーキテクチャと処理の流れの図、ガイドつきインストールの実際のスクリーンショットを載せています。第4節と第14節は、プログラミングをしなくてもブラウザーだけで進められます。そのほかの節は、ターミナルとGitを使えることを前提にしていますが、このコードの知識は必要ありません。プログラミングなしでインストールする手順の短縮版はREADMEにあります。

**目次**

1. [全体の構成](#1-全体の構成)
2. [無料で使える構成とその制限](#2-無料で使える構成とその制限)
3. [ローカル環境へのインストール](#3-ローカル環境へのインストール)
4. [本番環境へのインストール手順](#4-本番環境へのインストール手順)
5. [環境変数](#5-環境変数)
6. [メール：パスワードの再設定](#6-メールパスワードの再設定)
7. [2段階認証](#7-2段階認証)
8. [バックアップと復旧](#8-バックアップと復旧)
9. [依存関係マップと`npm run impacto`](#9-依存関係マップとnpm-run-impacto)
10. [テストと自動チェック](#10-テストと自動チェック)
11. [WhatsAppボット（任意）](#11-whatsappボット任意)
12. [よくある問題](#12-よくある問題)
13. [業種を追加する](#13-業種を追加する)
14. [オンライン決済（任意）](#14-オンライン決済任意)
15. [プライバシーの設定](#15-プライバシーの設定)
16. [マニュアルのスクリーンショット](#16-マニュアルのスクリーンショット)
17. [技術用語集](#17-技術用語集)
18. [外観：テーマとデザイントークン](#18-外観テーマとデザイントークン)
19. [AIに手伝ってもらって、編集したり自分の事業に合わせたりする方法](#19-aiに手伝ってもらって編集したり自分の事業に合わせたりする方法)
20. [AIアシスタント](#aiアシスタント)
21. [言語](#言語)
22. [動作要件と対応デバイス](#動作要件と対応デバイス概要)

### 早見図：どこから始めるか

```mermaid
flowchart TD
  A[Consultorio Abiertoを使いたい] --> B{ターミナルとGitを使える？}
  B -- いいえ --> C["プログラミングなしの手順（README）<br/>Supabase + ボタンでホスティング"]
  C --> D["4.1 Supabaseを作成し、instalacion-completa.sqlを貼り付け"]
  D --> E["4.3 ホスティングのボタンでWebをデプロイ"]
  E --> F["4.2 /instalarを開き、最初のアカウントを作成"]
  B -- はい --> G{お試し？ それとも本番？}
  G -- お試し --> H["3. Supabase CLIとDockerでローカルにインストール"]
  G -- 本番 --> I["4. CLIで本番環境にインストール"]
  F --> J["任意：6. メール · 7. 2段階認証 · 14. オンライン決済 · 11. ボット"]
  I --> J
```

> [!WARNING]
> `supabase/seed.sql`は、本番環境では絶対に実行しないでください（パスワードが公開されているサンプルアカウントを作ります）。`service_role`キーは、ブラウザー側にも公開リポジトリにも絶対に置かないでください。

---

## 1. 全体の構成

```mermaid
flowchart LR
  N["ブラウザー<br/>スマートフォン、タブレット、PC"] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX["proxy.ts<br/>セッション、ロール、2段階認証"] --> PG["ページ<br/>公開 · /admin · /terapeuta · /calendario"]
    PX --> API["/api/*<br/>ロールと所属を確認"]
  end
  subgraph S["Supabase（1プロジェクト）"]
    DB[("Postgres<br/>テーブル · RLS · 関数")]
    AU["Auth<br/>アカウント · TOTP · メール"]
    ST["Storage<br/>非公開バケット"]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/（任意）<br/>FastAPI + 定期実行タスク"] --> DB
  WA[WhatsApp<br/>Evolution API] <--> BOT
  PAY["StripeまたはMercado Pago<br/>（任意）"] -- 署名つき通知 --> API
```

**保護されたリクエストの流れ。** セッションは、コードとデータベースで2回確認します。

```mermaid
sequenceDiagram
  participant B as ブラウザー
  participant P as proxy.ts
  participant R as /apiのルート
  participant D as Postgres (RLS)
  B->>P: セッションCookieつきのリクエスト
  P->>P: セッションは有効？ ロールは許可済み？ 2段階認証は完了？
  P-->>B: 足りなければ/loginか/verificar-2faへリダイレクト
  P->>R: 続行
  R->>R: ロールと、レコードが本人のものかを確認
  R->>D: 本人のJWTでクエリを実行
  D->>D: RLSがロールとセラピストで行を絞り込む
  D-->>R: 許可された行だけ
  R-->>B: レスポンス
```

**主なテーブル**（簡略版。詳細は`supabase/migrations/`にあります）：

```mermaid
erDiagram
  profiles ||--o| therapists : "のアカウント"
  therapists ||--o{ patients : "担当する"
  patients ||--o{ sessions : "持つ"
  therapists ||--o{ sessions : "行う"
  rooms ||--o{ sessions : "で使われる"
  patients ||--o{ recurrence_schedules : "の繰り返し予約"
  sessions ||--o{ payments : "の支払い"
  patients ||--o{ cobros_en_linea : "決済リンク"
  pending_approvals }o--|| patients : "に関する申請"
  intake_submissions }o--o| therapists : "希望する"
  profiles ||--o{ audit_log : "監査ログに残る"
```

- **2層の権限。** `/api`の各ルートがTypeScriptでロールと所属を確認し、さらにPostgresがRLSを適用します。ログイン中のクエリは、本人のJWTで実行されます。片方の層に不備があっても、もう片方が守ります。
- **業務ルールは1か所に。** 支払い（`web/src/lib/domain/pagos.ts`、`reglas-pago.ts`）、日付（`tiempo.ts`）、スケジュール（`conflict-checker.ts`、`availability.ts`）、権限（`auth.ts`）、2段階認証（`mfa.ts`）です。ほかのコードは、すべてこれらを呼び出します。第9節をご覧ください。
- **ブランドと文言**は`web/src/config/site.ts`にあります。
- **自前のサーバーは不要：** Webはサーバーレスのサービスで、残りはすべてSupabaseで動きます。常時起動のプロセスが必要なのはボットだけです。

---

## 2. 無料で使える構成とその制限

数値は、2026年12月18日に各社の公式ページで確認したものです。予告なく変わるので、決める前に確かめてください。

| 部分 | サービス | 無料で使える範囲 | 知っておくこと |
|---|---|---|---|
| データベース、Auth、ファイル | Supabase Free | データベース500 MB、ファイル1 GB、転送量5 GB、月間アクティブユーザー50,000人、アクティブなプロジェクト2つ | **自動バックアップなし**（第8節）。プロジェクトは**1週間操作がないと一時停止**する。アプリを使う2段階認証（TOTP）は無料、SMSは無料ではない。 |
| アカウント用メール | 独自のSMTP（Resend、Brevo、Gmail） | Resend：月3,000通、1日100通（検証済みの独自ドメインが必要）。Brevo：1日300通。個人のGmail：1日500通まで。 | Supabaseに付属のメール機能は**本番では使えない**（第6節）。 |
| Web | Vercel Hobby | 月ごとの上限がある無料プラン | 規約により、Hobbyは**個人利用または非営利の利用**に限られる。組織がサービスの料金を受け取っている場合は、対象になるかをVercelに確認するか、別のホスティングを使うこと。 |
| Web（代替） | Cloudflare Workers Free（OpenNextを使用） | 1日100,000リクエスト | 1リクエストあたりCPU 10 ms。移行する前にシステム全体を試すこと。 |
| ボット | Dockerが動く任意のサーバー | — | 信頼できる無料の選択肢は確認できていない。常時起動が必要。ボット自体は任意。 |
| ドメイン | 任意の登録事業者 | — | 年間費用がかかる。メールを確実に届けるために必要。 |

セラピスト数十人、患者数百人の事業所なら、Supabaseの無料プランで十分に余裕があります。最初に足りなくなるのはファイルの容量で、支払い証明やINE（メキシコの公的な身分証）の写真を大量にアップロードした場合です。

---

## 3. ローカル環境へのインストール

必要なもの：Node.js 20.9以降、[Supabase CLI](https://supabase.com/docs/guides/cli)、Docker。

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) ローカルのデータベース: マイグレーションと架空のサンプルデータ
supabase init        # 初回のみ
supabase start       # ローカルのURLとキーを表示
supabase db reset    # supabase/migrations/*とsupabase/seed.sqlを実行

# 2) Web
cd web
cp .env.example .env.local   # `supabase start`が表示したURLとキーを貼り付ける
npm install
npm run dev                  # http://localhost:3000
```

サンプルユーザー：`admin`（運営担当）、`terapeuta1`～`terapeuta4`、`lectura`、`calendario`。パスワードは全員`cambia-esta-clave-123`で、開発専用です。ローカルのSupabaseが送るメールは、`supabase start`が表示するアドレスのInbucket/Mailpitで確認できます。

---

## 4. 本番環境へのインストール手順

**Supabaseのプロジェクトは2つ**、テスト用と本番用に分けてください。変更は、必ずテスト用で先に試します。

### 4.1 Supabase

1. [supabase.com](https://supabase.com)でプロジェクトを作成します。利用者にいちばん近いリージョンを選び、データベースのパスワードはパスワードマネージャーに保管してください。
2. テーブルを作成します。次のどちらかの方法を選んでください。
   - **プログラミングなし：** `supabase/instalacion-completa.sql`を開いて全文をコピーし、新しいプロジェクトの*SQL Editor*に貼り付けて、**Run**を一度だけ押します。全マイグレーションをまとめたファイルです（`npm run sql:instalacion`で生成。1つのクエリとして動くよう、マイグレーションの間に`COMMIT`が入っています）。
   - **CLIを使う：**
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # supabase/migrations/*を順番に実行
     ```
   > [!WARNING]
   > **本番環境で`seed.sql`を実行しないでください**。パスワードが公開されているサンプルアカウントが作られます。

   既存の環境を更新するときは、新しいマイグレーションだけを適用します（CLIを使うか、`supabase/migrations/`の新しいファイルを1つずつSQL Editorに貼り付けます）。
3. *Authentication → URL Configuration*：
   - **Site URL**：`https://tu-dominio.org`
   - **Redirect URLs**：`https://tu-dominio.org/**`
4. *Authentication*の設定で、**Secure password change**（Emailプロバイダー）をオンにし、**Allow new users to sign up**をオフにします。アカウントは運営担当が作成するので、こうしておけば、だれも公開キーでユーザーを作れません。
5. メール（第6節）と、`docs/correos/`のテンプレートを設定します。
6. *Project Settings → API*で、URL、`anon`キー（公開用）、`service_role`キー（秘密）をコピーします。

### 4.2 最初の運営担当アカウント

**ガイドつきの方法（おすすめ）。** まず、ホスティングで`CLAVE_INSTALACION`（自分だけが知る長いフレーズ）を設定し、再デプロイします。そのあと：

1. `https://tu-dominio.org/instalar`を開きます。インストールの状態が項目ごとにチェックされます。緑は問題なし、黄色は確認をおすすめするもの、赤は対応が必須です。

   ![/instalarでのインストールのチェック](../img/instalacion/instalar-1-revision.png)

2. フォームに、インストールキー、氏名、ログインに使うユーザー名、メールアドレス、12文字以上のパスワードを入力します。

   ![最初のアカウントのフォーム](../img/instalacion/instalar-2-formulario.png)

3. **運営担当アカウントを作成**を押します。メールによる確認なしでアカウントが有効になり、すぐに`/login`からユーザー名でログインできます。

   ![アカウントの作成完了](../img/instalacion/instalar-3-listo.png)

| チェック項目 | 赤または黄色になったら |
|---|---|
| Supabaseの環境変数 | `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`のどれかが足りない（第5節）。 |
| データベース | `instalacion-completa.sql`を実行していないか、足りないマイグレーションがある（4.1）。 |
| 運営担当アカウント | 新規インストールなら正常。フォームから作成する。 |
| インストールキー | ホスティングに`CLAVE_INSTALACION`がない。 |
| サイトのURL | `NEXT_PUBLIC_SITE_URL`がない。Supabaseにも追加する（4.1の手順3）。 |
| オンライン決済 | 任意。有効にしている場合は、キーが足りない（第14節）。 |
| メール（SMTP） | ここからは確認できないので、設定しておく（第6節）。 |
| プライバシーポリシー | ひな形のまま。情報を入力し、法律の専門家に確認を依頼する。 |

> [!IMPORTANT]
> フォームが表示されるのは、運営担当のアカウントが1つもない間だけです。そのあと`/instalar`を見られるのは、ログイン中の運営担当だけになります。終わったら`CLAVE_INSTALACION`を削除してください。

**手動の方法（代替）：**

1. *Authentication → Users → Add user*で、メールアドレスと仮パスワードを入力し、**Auto Confirm User**にチェックを入れます。
2. その人の`UID`をコピーし、*SQL Editor*で次を実行します。
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. ユーザー名`coordinacion`でログインすると、パスワードの変更を求められます。ほかのアカウントは、*システムのアカウント*の画面から作成します。

### 4.3 Web

Node.jsが動くホスティングなら、どこでも使えます（選ぶのはあなたです。無料プランの比較表はREADMEにあります）。

1. **Root Directory**（または*Base directory*）を`web/`にして、リポジトリをインポートします。
   - **Vercel：** READMEのボタン、または*Add New > Project*。Hobbyプランは、規約により個人利用または非営利の利用に限られます。
   - **Netlify：** *Add new site > Import an existing project*で、*Base directory*に`web`を指定します（ビルドコマンドは`web/netlify.toml`に入っています）。
   - **Render：** READMEのボタン（`render.yaml`を使用）、または*New > Blueprint*。
2. 第5節の環境変数を設定します（必須のものと`CLAVE_INSTALACION`）。
3. デプロイし、`https://tu-dominio.org/instalar`を開きます。
4. 一般公開の前に、`NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD`を入力し、`/aviso-de-privacidad`（ひな形です）を**必ず弁護士に確認してもらってください**。

### 4.4 正しく動くか確かめる

- 運営担当としてログインし、テスト用のセラピストを作成して、そのアカウントでもログインします。
- 実際のアカウントで**パスワードをお忘れですか**を試します。スペイン語のメールが届くはずです。
- 自分のアカウントで2段階認証を有効にし、ログインし直します。
- **テスト用**のプロジェクトに対して、権限のテストを実行します（第10節）。

---

## 5. 環境変数

### Web（ローカルは`web/.env.local`、本番はホスティングの管理画面）

| 変数 | 用途 | 秘密か |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseプロジェクトのURL | いいえ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公開キー。データはRLSが保護 | いいえ |
| `SUPABASE_URL` | 任意：サーバー用の同じURL（空なら上の値を使用） | いいえ |
| `SUPABASE_SERVICE_ROLE_KEY` | RLSを迂回するキー。サーバー専用 | **はい** |
| `NEXT_PUBLIC_SITE_URL` | 公開URL（メタデータ） | いいえ |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | 運営担当のWhatsApp。国番号・市外局番つきの数字のみ | いいえ |
| `NEXT_PUBLIC_BOT_URL` | シミュレーター用のボットのURL | いいえ |
| `BOT_DEMO_TOKEN` | ボットの`DEMO_TOKEN`と同じ値 | **はい** |
| `CLAVE_INSTALACION` | `/instalar`で最初のアカウントを作るためのキー。使ったら削除する | **はい** |
| `PAGOS_EN_LINEA`と決済サービスのキー | 第14節を参照 | **はい**（キー） |
| `NEXT_PUBLIC_ACEPTA_MENORES`、`EXPORTAR_DATOS_SENSIBLES` | 第15節を参照 | いいえ |
| `ASISTENTE_PROVEEDOR`、`ASISTENTE_MODELO`、`ASISTENTE_LLAVE`、`ASISTENTE_URL`、`ASISTENTE_MAX_TOKENS` | 管理画面のAIアシスタント（任意）。[AIアシスタント](#aiアシスタント)を参照 | **はい**（`ASISTENTE_LLAVE`） |

`SUPABASE_SERVICE_ROLE_KEY`には、絶対に`NEXT_PUBLIC_`を付けないでください。ブラウザーから見えてしまいます。

### 業種とブランド（Web、任意）

コードに触れずにシステムを調整するための環境変数です。すべて公開され、ブラウザーから見えるので、秘密の情報は入れないでください。空の場合は、業種の値か`web/src/config/site.ts`の値を使います。

| 変数 | 用途 |
|---|---|
| `NEXT_PUBLIC_NICHO` | 業種：`psicologia-comunitaria`、`psicologia`、`nutricion`、`fisioterapia`、`tutorias`、`coaching`、`generico`（デフォルト）。不明な値の場合は`generico`を使い、コンソールで知らせる |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`、`NEXT_PUBLIC_RAZON_SOCIAL` | 短い名称と正式名称（法人名） |
| `NEXT_PUBLIC_ESLOGAN`、`NEXT_PUBLIC_DESCRIPCION` | キャッチフレーズと説明（空なら業種の値） |
| `NEXT_PUBLIC_CIUDAD`、`NEXT_PUBLIC_CORREO_CONTACTO` | 公開する連絡先 |
| `NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD` | プライバシーポリシー |
| `NEXT_PUBLIC_INSTAGRAM_URL` | 完全なURL。空ならリンクを表示しない |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true`または`false`。`/donantes`とそのリンクの表示・非表示（空なら業種に従う） |
| `NEXT_PUBLIC_DONATIVOS_CORREO`、`_BENEFICIARIO`、`_BANCO`、`_CLABE`、`_CUENTA` | 寄付の受け取り情報（CLABEはメキシコの銀行口座番号） |

`NEXT_PUBLIC_*`の環境変数はビルド時に固定されます。ホスティングで変更したら、再デプロイが必要です。

### ボット（`bot/.env`）

| 変数 | 用途 |
|---|---|
| `SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` | データベースへのアクセス（秘密） |
| `EVOLUTION_API_URL`、`EVOLUTION_API_KEY`、`EVOLUTION_INSTANCE_NAME` | Evolution API経由のWhatsApp接続 |
| `WEBHOOK_SECRET` | 必須、16文字以上。届くメッセージの署名に使う |
| `DEMO_TOKEN` | 必須、16文字以上。`BOT_DEMO_TOKEN`と一致させる |
| `DEMO_MODE` | `true`は開発時のみ（シミュレーターが有効になる） |
| `GOOGLE_*`、`CALENDAR_MOCK` | Google Calendarとの連携（任意） |
| `COORDINATOR_PHONE`、`ORG_NAME`、`ORG_ADDRESS`、`BOT_NAME` | アシスタントの文言 |
| `NICHO` | メッセージの言葉づかい。Webの`NEXT_PUBLIC_NICHO`と同じ値にする（デフォルトは`generico`） |
| `TERMINO_PROFESIONAL`、`TERMINO_SESION` | 任意：業種の言葉を1つだけ変える。セッションの言葉は、スペイン語の単数形の女性名詞にする（sesión、consulta、clase、cita） |
| `NOMBRE_ORGANIZACION` | 任意：メッセージに出す名称。空なら`ORG_NAME`を使用 |
| `SESSION_CLEANUP_HOURS` | 会話をリセットするまでの、操作がない時間数（24） |

---

## 6. メール：パスワードの再設定

**結論：メールによる再設定は無料プランでも使えます。ただし、独自のメールサーバー（SMTP）をつないでからです。SMTPも無料のもので間に合います。**

### なぜ必要か

Supabaseにはメールサーバーが付属していますが、ドキュメントには**本番用ではない**と書かれています。届く宛先はSupabaseのプロジェクトのチームメンバーだけで、送れるのも1時間に2通までです。セラピストが使うと"Email address not authorized"と表示され、リンクは届きません。

管理画面で独自のSMTPを設定すると、上限は1時間30通に上がります（*Authentication → Rate Limits*で調整できます）。

### 無料の選択肢

| 選択肢 | 無料の上限 | 必要なもの |
|---|---|---|
| Resend | 月3,000通、1日100通 | 検証済みの独自ドメイン（DNSレコード） |
| Brevo | 1日300通 | 送信者の検証。独自ドメインがあると届きやすい |
| Gmail | 1日500通（個人アカウント） | 2段階認証を有効にしたGoogleアカウントとアプリパスワード。最初はこれで足りるが、組織なら独自ドメインがおすすめ。 |

### 設定方法（Resendの例）

1. Resendでアカウントを作り、ドメインを追加して、指定されたDNSレコードを登録します。
2. API keyを作成します。
3. Supabase → *Authentication → Emails → SMTP Settings*：
   - ホスト`smtp.resend.com`、ポート`465`、ユーザー`resend`、パスワードはAPI key。
   - 送信者：`no-responder@tu-dominio.org`と組織名。
4. `docs/correos/recuperar-contrasena.html`のテンプレートを設定します（手順は`docs/correos/README.md`にあります）。

### コードでの仕組み

1. `/recuperar`が、移動先を`/auth/confirm`として`resetPasswordForEmail`を呼び出します。
2. メールには`token_hash`つきのリンクが入っています。`web/src/app/auth/confirm/route.ts`がサーバー側で検証し（`verifyOtp`）、再設定用のセッションを開きます。そのため、別の端末でメールを開いても動きます。
3. `/cambiar-contrasena?recuperacion=1`にリダイレクトし、そこで新しいパスワードを決めます。

このルートは`?code=`（Supabaseのデフォルトのテンプレート）も受け付けますが、その場合は再設定を申し込んだのと同じブラウザーでしか動きません。

**アカウントの確認：** 必要ありません。運営担当が、確認済みのアカウントを仮パスワードつきで作成します（`web/src/app/api/users/route.ts`の`email_confirm: true`）。

**SMTPがない間は**、運営担当が*システムのアカウント*の画面で仮パスワードを設定できます。

---

## 7. 2段階認証

TOTP（認証アプリのコード）は無料で、Supabaseのすべてのプロジェクトで最初から有効です。このシステムでは、**使うかどうかを各自で選べます**。

| 部分 | ファイル | 役割 |
|---|---|---|
| ルール | `web/src/lib/mfa.ts` | `tieneSegundoPaso`と`faltaSegundoPaso`が、コードの入力が必要かを判断 |
| 有効化と解除 | `web/src/app/(auth)/seguridad/` | `mfa.enroll`、`challengeAndVerify`、`unenroll` |
| コードの要求 | `web/src/app/(auth)/verificar-2fa/` | 5分間に5回までに制限したサーバーアクション |
| 入口 | `web/src/proxy.ts`、`lib/auth.ts`の`getProfile`、`login/actions.ts` | `/verificar-2fa`へ移動させるか、APIを拒否 |
| データベース | `supabase/migrations/047_verificacion_dos_pasos.sql` | RLSのある全テーブルとStorage、`get_user_role`、`is_active_superadmin`、`current_therapist_id`に適用する制限ポリシー`requiere_dos_pasos` |
| 他人の解除 | `DELETE /api/users/[id]/mfa` | 運営担当のみ。監査ログに残る |

実際に守っているのは、データベースの層です。これがないと、パスワードを知る人が公開キーでSupabaseのAPIを直接呼び出せてしまいます。

**RLSのあるテーブルを追加したら**、同じポリシーも追加してください。ポリシーのないテーブルがあると、`supabase/tests/rls_test.sql`のテスト7が失敗します。

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**全員に義務づけるには**（たとえば運営担当全員に）：現在は任意です。ロールごとに必須にするには、対象のロールで`aal2`も求めるように`mfa_cumplido()`を変更し、アプリ側では、未設定の人を`/seguridad`へ移動させます。

**元に戻すには**：マイグレーション047の冒頭にSQLがあります。

---

## 8. バックアップと復旧

Supabaseの無料プランには**自動バックアップが含まれません**。自分で取ってください。詳しい手順（`pg_dump`でのバックアップ、暗号化、毎月の復元テスト、情報漏えい時の対応、データの保存期間）は、[OPERACION.md](OPERACION.md)にあります。

最低限やること：

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # 暗号化。健康に関するデータを含むため
```

Storageのファイルは`pg_dump`に含まれないので、別にダウンロードしてください。

---

## 9. 依存関係マップと`npm run impacto`

ルールを変える前に、どこに影響するかを知っておくと安心です。リポジトリには、自動で生成されるマップがあります。

- **`docs/MAPA.md`**：中心となるモジュール（`scripts/mapa/config.json`に一覧があります）ごとに、エクスポートされた関数、使われている回数、呼び出し元のファイルと関数を、Página、API、Acción、Componente、Módulo、Infraの種類つきで示します。最後に、SQL関数の一覧、それを使うトリガーとポリシー、呼び出し関係を載せています。
- **`npm run impacto -- <función>`**：呼び出し元をすべてさかのぼり、どの画面とAPIを再テストすべきかを示します。

例：

```bash
npm install --prefix web          # マップはweb/のTypeScriptを使う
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

出力の最後には、再テストが必要なページとAPIが1つずつ並びます。この例では、ログイン、保護されたすべてのページ、各ポータルのAPIです。

ルールを変えるときの流れ：

1. `npm run impacto -- <función>`を実行し、テストする対象を書き留めます。
2. 変更を加え、その画面をテストします。
3. `npm run mapa`で`docs/MAPA.md`を再生成し、同じコミットに含めます。

自動チェックは`npm run mapa:check`を実行し、マップが古いと失敗します。中心となるモジュールを新しく追加したら、`scripts/mapa/config.json`にも加えてください。

---

## 10. テストと自動チェック

| 対象 | 方法 | 実行場所 |
|---|---|---|
| 純粋なルール（支払い、営業時間、CSV、AIアシスタント） | `cd web && npm test` | ローカルとCI |
| 型 | `cd web && npx tsc --noEmit` | ローカルとCI |
| 権限（RLS）。2段階認証を含む | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | ローカル（`supabase start`）とCI |
| APIのエンドツーエンド（ロール、お金、空き状況） | `cd scripts/tests && node run-all.js` | **テスト用**のSupabaseに対して |
| ブラウザーのエンドツーエンド（Playwright）：全画面と全フローを、Chromium、Firefox、WebKitで、スマートフォン、タブレット、パソコンを想定して実行 | `e2e/README.md`を参照 | ローカル（Supabase CLI + Docker）とCI |
| マップが最新か | `npm run mapa:check` | CI |

CI（`.github/workflows/ci.yml`）はpushのたびに実行されます。

```mermaid
flowchart LR
  push[PushまたはPR] --> web["web<br/>型 · マップ · SQL · テスト · ビルド"]
  push --> db["db<br/>まっさらなPostgresでマイグレーション + RLS"]
  push --> bot["bot<br/>コンパイルとインポート"]
  push --> e2e["e2e<br/>ローカルのSupabase + Playwright<br/>6種類のブラウザーと画面"]
```

`supabase/tests/supabase-shim.sql`は、通常のPostgresでマイグレーションを実行できるよう、Supabaseの最低限の機能を再現しています。

---

## 11. WhatsAppボット（任意）

Python 3.11 + FastAPIで動きます。[Evolution API](https://github.com/EvolutionAPI/evolution-api)のWebhookでメッセージを受け取り、ステートマシン（`bot/state_machine.py`、`bot/states/`）で応答します。定期実行タスク（`bot/scheduler.py`）は、月曜9:00の支払いのお知らせ、1時間ごとのセッションのリマインダー（48時間以内が対象）、操作のない会話の整理、深夜0時の承認の期限切れ処理です。

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # または: docker build -t consultorio-bot .
```

- 定期実行タスクがあるため、**常時起動**のサーバーと、WhatsAppの番号につないだEvolution APIのインスタンスが必要です。
- `service_role`キーを使うので、Webのキーと同じように守ってください。
- `GET /health`は、外部からの監視に使えます。
- 本番では`DEMO_MODE=false`のままにします。

ボットがなくてもシステムは完全に動きます。使えなくなるのは、リマインダーとWhatsAppでの自動応答だけです。

---

## 12. よくある問題

| 症状 | 考えられる原因 | 対処 |
|---|---|---|
| 再設定を申し込むと"Email address not authorized"と出る | 独自のSMTPがない | 第6節 |
| メールのリンクを開くとホームページに移動する、または期限切れと表示される | *Redirect URLs*にURLがない、またはリンクが使用済み | 第4.1節の手順3。リンクを送り直してもらう |
| 2段階認証を有効にしたあと、別の端末で開いていたセッションにデータが表示されなくなった | そのセッションではコードを入力していない | 想定どおりの動作。再読み込みすると`/verificar-2fa`に移る |
| 月曜の朝にアプリが読み込めない | 1週間使われず、無料プロジェクトが一時停止した | Supabaseの管理画面から再開する |
| CIが`mapa:check`で失敗する | ルールを変えたあと、マップを再生成していない | `npm run mapa`を実行し、`docs/MAPA.md`をコミットする |
| CIがRLSのテスト7で失敗する | 新しいテーブルに2段階認証のポリシーがない | 第7節 |
| CIの`e2e`が「mide más que la ventana」（ウィンドウより幅が広い）というエラーで失敗する | スマートフォンの幅からはみ出している要素がある | コンテナに`flex-wrap`、`grid-cols-1`、`overflow-x-auto`のどれかを追加する。どのページかはログに出る |
| CIの`e2e`が「errores de JavaScript」（JavaScriptのエラー）と出て失敗する | その画面のハイドレーションまたはコードのエラー | 日付は事業所のタイムゾーン（`timeZone`）で整形し、ログのメッセージを確認する |
| 日付や時刻が6時間ずれる | メキシコシティではなく、端末のタイムゾーンを使っている | `lib/domain/tiempo.ts`と`lib/utils.ts`の`fechaCDMX`、`horaCDMX`、`formatTimeOfDayMx`を使う |
| 毎週の繰り返し予約が違う時刻になる | `time_of_day`はUTCで保存される | 保存時にUTCへ変換する。画面ではメキシコシティ時間で表示される |

---

## 13. 業種を追加する

業種は、言葉と文章のセットです。テーブル、ルート、ルールは変わりません。データベースは`patients`、`therapists`、`sessions`、`rooms`のままで、ルートも`/terapeuta/*`と`/admin/pacientes`のままです。

**Web：`web/src/config/nichos.ts`**

1. `NichoId`型にidを追加します（小文字とハイフン。例：`odontologia`）。
2. いちばん近いプリセット（例：`PSICOLOGIA`）をコピーして名前を変え、次を変更します。
   - `id`、`nombre`、`descripcion`：一覧での表示。
   - `terminos`：`persona`、`profesional`、`sesion`、`sala`、`organizacion`、`nota`、`expediente`（それぞれ`termino('singular', 'plural')`で指定）と、`servicio`、`proceso`、`motivo`、`credencial`、`tituloProfesionales`、`todas`、`bienvenida`。
   - `estados`：`active`、`paused`、`discharged`、`archived`の表示名（キーはデータベースの値なので変えないこと）、`solicitudAlta`、`accionAlta`。
   - `sitio`：`tagline`、`descripcion`、`etiqueta`、`heroTitulo`、`heroResaltado`、`heroCierre`、`heroTexto`、`misionTitulo`、`misionTexto`、`misionPuntos`（3つ）、`servicios`（6つまで。`titulo`と`desc`つき）。
   - `sugerido`：`duracionSesionMin`、`repartoConOrganizacion`、`donativos`。
3. `PRESETS`オブジェクトに追加します。`NICHOS`の一覧は自動で作られます。

`labels.ts`と`help-content.ts`のスペイン語の文が、新しいプリセットでも自然になるように、次の書き方を守ってください。

- 性別で形が変わらない名詞を選ぶ：paciente、cliente、estudiante、terapeuta、docente、profesional、especialista。
- `sesion`と`nota`は女性名詞にする（ラベルが「Agendada」「Cancelada」となっているため）。
- `organizacion`は女性名詞にする（「la organización」と書いた文があるため）。
- `motivo`は男性名詞で始める（「Motivo de...」「Objetivo de...」）。

**ボット：`bot/terminos.py`**

`PRESETS`辞書に同じidを追加し、`persona`、`profesional`、`sesion`、`sesiones`、`servicio`、`proceso`、`bienvenida`を設定します。

**使われる場所。** `web/src/lib/labels.ts`（`ENTITY`、`NAV_LABEL`、`ACTION`、`GLOSSARY`など）と`web/src/lib/help-content.ts`が、有効なプリセットを使って文を組み立て、各画面はそこから読み込みます。`web/src/config/site.ts`は、キャッチフレーズ、説明、寄付の有無をプリセットから取得します。画面に新しい文を加えるときは、言葉を直接書かずに、`ENTITY.patient`や`ENTITY.Session`などを使ってください。

---

## 14. オンライン決済（任意）

初期状態では**無効**です（`PAGOS_EN_LINEA=desactivado`）。有効にすると、各利用者のカルテに**決済リンクを作成**が表示されます。運営担当か担当の専門スタッフが、その人の料金（または入力した金額）でStripeかMercado Pagoのリンクを作り、WhatsAppやメールで送ります。決済サービス、アカウント、ホスティングを選ぶのはインストールする人で、手数料は各決済サービスが定めています。

### 仕組み

1. `POST /api/pagos-en-linea/cobros`が権限を確認し、請求を`cobros_en_linea`（マイグレーション048）に保存して、決済サービスにリンクの作成を依頼します。
2. 利用者は決済サービスのページで支払い、`/pago/gracias`（または`/pago/cancelado`）に戻ります。
3. 決済サービスが`POST /api/pagos-en-linea/aviso`に通知します。署名（Stripeは常に、Mercado Pagoはシークレットがある場合。Mercado Pagoではさらに、あなたのトークンを使ってAPIで支払いを照会します）と、金額と通貨の一致を確認し、`registrarPago()`で支払いを記録します（銀行振込と同じ配分ルールで、確認済みとして扱います）。通知が繰り返し届いても、二重には記録しません。
4. こちら側で何か失敗したときは500を返し、決済サービスが再送します。

```mermaid
sequenceDiagram
  actor T as セラピストまたは運営担当
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as 利用者
  T->>W: 決済リンクを作成（金額）
  W->>DB: 請求を「支払い待ち」で保存
  W->>P: リンクの作成を依頼
  P-->>W: 支払いURL
  W-->>T: リンクをコピー済み
  T->>U: WhatsAppかメールで送る
  U->>P: 支払う
  P->>W: /api/pagos-en-linea/avisoへ署名つき通知
  W->>W: 署名、金額、通貨を検証
  W->>DB: 「支払い済み」にし（一度だけ）、確認済みの支払いを記録
```

コード：`web/src/lib/pagos-en-linea/`（`stripe.ts`、`mercadopago.ts`、`firmas.ts`、`config.ts`）。`fetch`と`node:crypto`を使い、SDKは使いません。テスト：`web/tests/firmas-pago.test.ts`と`pagos-config.test.ts`。

### Stripe

1. Stripeのアカウントを作り、最初は**テストモード**（test mode）のままにします。
2. *Developers > API keys*で**Secret key**（`sk_test_...`）をコピーし、`STRIPE_SECRET_KEY`に設定します。
3. *Developers > Webhooks > Add destination*：イベントは`checkout.session.completed`、`checkout.session.async_payment_succeeded`、`checkout.session.async_payment_failed`、URLは`https://tu-dominio.org/api/pagos-en-linea/aviso`、イベントの形式は"Snapshot"です。**Signing secret**（`whsec_...`）をコピーし、`STRIPE_WEBHOOK_SECRET`に設定します。
4. `PAGOS_EN_LINEA=stripe`と`NEXT_PUBLIC_SITE_URL`を設定し、再デプロイします。
5. Stripeのテストカード（`4242 4242 4242 4242`、将来の日付ならいつでも可、CVCは任意）でリンクを試します。その人の*最近の支払い*に支払いが表示されるはずです。
6. 実際に料金を受け取るときは、`sk_live_...`のキーに切り替え、本番モードでもWebhookを作成します（シークレットは別のものになります）。

### Mercado Pago

1. *Tus integraciones*でアプリケーションを作成します（Checkout Pro）。
2. *Credenciales de prueba*で**Access Token**をコピーし、`MERCADOPAGO_ACCESS_TOKEN`に設定します。
3. *Webhooks*：URLは`https://tu-dominio.org/api/pagos-en-linea/aviso`、イベントは**Pagos**です。**clave secreta**（秘密キー）をコピーし、`MERCADOPAGO_WEBHOOK_SECRET`に設定します（任意ですが、おすすめします）。
4. `PAGOS_EN_LINEA=mercadopago`と`NEXT_PUBLIC_SITE_URL`を設定し（Mercado Pagoが自動で戻る動作と通知を受け付けるには`https://`が必須）、再デプロイします。
5. Mercado Pagoのテスト用アカウントとカードで試し、そのあと本番用の認証情報に切り替えます。

### うまくいかないとき

- 足りない環境変数は`/instalar`でわかります。必須のものがそろわないとオンライン決済は無効のままで（システムは止まりません）、サーバーのログにも出ます。
- 決済サービスが請求と違う金額を受け取った場合は記録せず、ログにALERTAを残します。決済サービスの管理画面で確認し、必要なら手動で記録してください。
- 返金は決済サービスの管理画面で行い、そのあとシステムの支払いを修正します。

---

## 15. プライバシーの設定

初期値は、いちばん安全なものにしています。理由は[DECISIONES.md](DECISIONES.md)をご覧ください。

| 変数 | 初期値 | 働き |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | `true`にすると、公開フォームが18歳未満の申し込みを受け付け、母親、父親、または後見人の氏名、電話番号、同意を必須にする（`intake_submissions`の`guardian_*`列）。`false`では「18歳未満」の選択肢が表示されず、組織に連絡するよう案内する。 |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | `true`にすると、利用者のCSVに相談内容、運営担当のメモ、緊急連絡先が含まれる。書き出しは毎回、監査ログに残る。 |

暗号化した自動バックアップ（シークレットを追加するまで無効）：[OPERACION.md](OPERACION.md#githubでの自動バックアップ任意)

---

## 16. マニュアルのスクリーンショット

`docs/img/`の画像は、架空のデータを入れたローカルのデータベース（`supabase/seed.sql`と`scripts/manuales/datos-demo.sql`）を使い、Playwrightで撮った実際の画面です。画面を変更したあとに撮り直す手順は次のとおりです。

1. `e2e/README.md`のとおりに、ローカルのSupabaseとWebを`ASISTENTE_PROVEEDOR=demo`で起動します（アシスタントのスクリーンショットはテストモードで撮ります）。
2. `supabase db reset`を実行します（空のデータベース、seedなし）。
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. `psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`でデータを読み込み、`lectura`アカウントだけを`must_change_password = true`にしておきます。
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. 画像を軽くします：`python3 scripts/manuales/optimizar-imagenes.py docs/img`（Pillowが必要）。

| フォルダー | 内容 |
|---|---|
| `docs/img/escritorio/` | 1280×800の画面。 |
| `docs/img/celular/` | iPhone 13（390×844）の画面。 |
| `docs/img/instalacion/` | `/instalar`のガイドつきインストール。 |

---

## 17. 技術用語集

| 用語 | 意味 |
|---|---|
| App Router | `web/src/app/`でルートを構成する、Next.jsの仕組み。 |
| CI | 変更のたびにGitHub Actionsで行う自動チェック。 |
| ハイドレーション | サーバーのHTMLを、ブラウザーでReactが引き継ぐ段階。文章が一致しないとエラーになる。 |
| JWT | セッションの署名つき認証情報。PostgresがRLSに使う。 |
| マイグレーション | データベースを変更する番号つきのSQLファイル。順番に適用する。 |
| `proxy.ts` | 各ページの前に実行されるコード。セッション、ロール、2段階認証を確認する。 |
| RLS | *Row Level Security*：どのアカウントがどの行を見られるかを決める、Postgresのルール。 |
| `service_role` | RLSを迂回する、Supabaseのシークレットキー。サーバーでだけ使う。 |
| デザイントークン | ブランドの値を持つCSS変数（`--brand-teal`、`--radio`など）。すべての画面が、固定の色の代わりに使う。 |
| TOTP | 認証アプリの6桁のコード（2段階認証）。 |
| Webhook / 通知 | 支払いに変化があったとき、StripeやMercado Pagoがシステムに送る呼び出し。 |

---

## 18. 外観：テーマとデザイントークン

外観を変える入口は2つあり、内部では同じものを使っています。管理画面のエディター（プログラミングなし）と、3つのファイル（プログラミングあり）です。

```mermaid
flowchart LR
  E["管理画面 → 外観<br/>（superadmin）"] -->|PUT /api/apariencia| N["normalizarApariencia<br/>色と選択肢を検証"]
  N --> DB[("system_config<br/>キー「apariencia」")]
  DB -->|"公開読み取り（anon）、<br/>10秒間キャッシュ"| L["lib/apariencia.ts<br/>leerApariencia"]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Tailwindのクラス<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C["config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO"] --> N
  C --> E
  G["globals.css<br/>デフォルト値（セージ）"] --> T
```

| ファイル | 内容 | 変更する場面 |
|---|---|---|
| `web/src/config/apariencia.ts` | テーマ、使えるフォント、ホームのセクション、検証（`normalizarApariencia`）、コントラスト、`variablesApariencia` | テーマ、フォント、セクションを追加・変更するとき |
| `web/src/app/globals.css` | デフォルトのテーマの値を持つトークン（`:root`）と、それをTailwindにつなぐ`@theme inline`ブロック | 管理画面を使わずにデフォルトのテーマを変えるとき、またはトークンを追加するとき |
| `web/src/lib/fuentes.ts` | `next/font`で読み込むGoogleのフォント（`preload: false`：使うものだけをダウンロード） | フォントを追加するとき |
| `web/src/lib/apariencia.ts` | `leerApariencia()`：公開キーで設定を読み、10秒間保持する | めったにない |
| `web/src/app/api/apariencia/route.ts` | 保存し（superadminのみ）、監査ログに記録する | めったにない |
| `web/src/components/apariencia/editor-apariencia.tsx` | エディターの画面とプレビュー | エディターを変えるとき |
| `supabase/migrations/049_apariencia.sql` | `anon`が`system_config`の`apariencia`キー**だけ**を読めるようにする | 変更不要 |

**トークン。** すべての画面はCSS変数を読むクラスを使い、色を固定で書くことはありません。

| トークン | Tailwindのクラス | 用途 |
|---|---|---|
| `--brand-teal`（アクセント） | `bg-brand-teal`、`text-brand-teal` | ボタン、リンク、細部 |
| `--brand-text`、`--brand-muted` | `text-brand-text`、`text-brand-muted` | 本文と補助テキスト |
| `--brand-bg`、`--brand-surface`、`--brand-surface-2` | `bg-brand-bg`、`bg-brand-surface` | 背景、カード、カーソルを重ねたときのカード |
| `--brand-border` | `border-brand-border` | 線 |
| `--brand-red`、`--brand-green`、`--brand-yellow`、`--brand-blue`、`--brand-purple`、`--brand-orange` | `text-brand-red`… | 状態（支払い済み、キャンセル、未処理）。背景の明暗に合わせて自動で調整される |
| `--fuente-titulos`、`--fuente-texto` | `font-titulos`、`font-sans` | フォント |
| `--titulos-transform` | （`h1`～`h6`と`.font-titulos`に適用） | 見出しの大文字表示 |
| `--radio` | `rounded-tema` | ボタンとカードの角 |

> [!NOTE]
> `brand-teal`と`brand-purple`という名前は、コードとの互換性のために残しています。実際の色を決めるのはテーマです。アクセントが青でもテラコッタでも、クラス名は`brand-teal`のままです。

### テーマを追加する

1. `web/src/config/apariencia.ts`で`TEMAS`のオブジェクトを1つコピーし、`id`、`nombre`、`descripcion`と色を変えます。
2. `cd web && npm test`を実行します。コントラストのテストが、背景とカードの上の文字、アクセントの上のボタンの文字が読めるかを確認します（4.5:1）。
3. テーマは、自動でエディターに表示されます。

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

### フォントを追加する

1. `web/src/lib/fuentes.ts`で`next/font/google`からインポートし、`preload: false`と新しい`variable`（例：`--font-nunito`）を指定して作成します。`next/font`では、呼び出しごとにオプションを直接書く必要があります。
2. `clasesFuentes`のリストに追加します。
3. `config/apariencia.ts`の`FUENTES`に、同じ変数で登録します。

### ホームページにセクションを追加する

1. `config/apariencia.ts`の`SECCIONES_INICIO`に追加します（idと、エディターに表示する名前）。
2. `web/src/app/(public)/page.tsx`でブロックを作り、`SECCIONES`オブジェクトに加えます。
3. エディターの`VistaPrevia`に縮小表示を追加します。
4. 以前に保存された外観では、新しいセクションが最後に加わります（足りないものは`normalizarApariencia`が補います）。

### 画像のロゴ

ブランドのマーク（`web/src/components/layout/logo.tsx`）は、アクセントの色で頭文字を入れた四角です。ロゴを使うには、ファイルを`web/public/`に置き、`LogoMark`を`next/image`の`<Image>`に置き換えます。

### セキュリティ

- エディターとAPIはsuperadminに限られ、ポリシー`superadmin_write`（マイグレーション025）によって、データベースでも同じ権限が必要です。
- `anon`が読めるのは`apariencia`の行だけです（ポリシー`anon_lee_apariencia`、049）。`system_config`のほかの設定は非公開のままです。`supabase/tests/rls_test.sql`でテストしています。
- ページに届くCSSは`normalizarApariencia`から出力されます。`#RRGGBB`形式の色と、決められたリストの選択肢だけなので、CSSを注入することはできません。
- e2eテスト：`e2e/pruebas/25-apariencia.spec.ts`（プレビュー、コントラストの警告、保存してサイトが変わること、無効な色、ログインなしのAPI）。

---

## 19. AIに手伝ってもらって、編集したり自分の事業に合わせたりする方法

ChatGPT、Claude、Gemini、Copilot、Cursorなど、どのアシスタントでも使える方法です。AIは、**どんなプロジェクトか、何をしたいか、何に触れてはいけないか**がはっきりしているほど、よい結果を出します。

```mermaid
flowchart TD
  A[事業と変更内容を説明する] --> B["最低限の情報を渡す<br/>README · MAPA · 変更に関わるファイル"]
  B --> C[コードの前に計画を頼む]
  C --> D[小さく、コメントつきの変更を頼む]
  D --> E[差分を確認する]
  E --> F["npm test · type-check · e2e"]
  F --> G{すべて成功？}
  G -- いいえ --> D
  G -- はい --> H[ブランチかテスト用デプロイで試す]
  H --> I[公開する]
```

### いつも伝えておくとよいこと

1. どんなものか：「Consultorio Abierto、Next.js 16（App Router）+ Supabase（RLSつきPostgres）、Tailwind 4。コードはスペイン語でコメントつき。」
2. あなたの事業：業種、使う人、変えたいこと。
3. プロジェクトのルール：`AGENTS.md`（AIが自動で読むなら、なおよい）、`docs/DECISIONES.md`、`docs/MAPA.md`（何が何に依存しているか）。
4. 変えてはいけないもの：「支払いの配分には触れないで」「権限は変えないで」。

### 変更ごとに渡すファイル

| 変更 | ファイル | 守るよう頼むこと |
|---|---|---|
| 色、フォント、テーマ | `web/src/config/apariencia.ts`、`web/src/app/globals.css`、`web/src/lib/fuentes.ts` | コントラスト比4.5:1（`npm test`で確認）。固定の色ではなくトークンを使う |
| サイトの文章、システムの言葉 | `web/src/config/nichos.ts`、`web/src/config/site.ts`、`web/src/lib/labels.ts` | `nichos.ts`冒頭の書き方のルール（性別で変わらない名詞、`sesion`は女性名詞） |
| 新しい業種 | `web/src/config/nichos.ts`と第[13](#13-業種を追加する)節 | プリセットを丸ごとコピーし、`PRESETS`と`NichoId`に追加する |
| 新しい項目（カルテまたはフォーム） | `web/src/app/...`の画面、`web/src/app/api/...`のルート、`web/src/lib/validation/`の検証、`supabase/migrations/`の新しいマイグレーション | 番号つきの新しいマイグレーション（既存のものは編集しない）、新しい列をカバーするRLSポリシー、`npm run sql:instalacion` |
| 業務フロー（承認、支払い、スケジュール） | `docs/MAPA.md`、`web/src/lib/domain/`、APIのルートと`web/tests/`のテスト | ルールは`lib/domain/`に置き、テストをつける。承認なしでお金を動かさない |

> [!WARNING]
> `.env`、`SUPABASE_SERVICE_ROLE_KEY`、StripeやMercado Pagoのキー、データベースのバックアップ、利用者のデータは、絶対に貼り付けないでください。AIには必要ありません。

### 指示の例

**色**

```text
Consultorio Abierto（Next.js + Tailwind 4）を使っています。web/src/config/apariencia.tsを渡します。
栄養相談室向けに「Olivo」というテーマを追加してください。アクセントはオリーブグリーン、背景は
明るいサンド、見出しはFraunces、本文はManropeです。TEMASの形式を守り、コントラスト比は
4.5:1以上にしてください（背景とカードの上の文字、アクセントの上の背景色）。
変更するのはこのファイルだけにし、追加した部分にはコメントをつけてください。
```

**文章**

```text
web/src/config/nichos.tsを渡します。プリセット`nutricion`の`sitio`ブロックを、プエブラで
スポーツ選手を診ている栄養相談室向けに書き直してください。親しみやすくわかりやすい文体で、
医療効果の約束はしないこと。ファイル冒頭のコメントにある書き方のルールを守ってください。
```

**新しい業種**

```text
Consultorio Abiertoを音楽教室で使いたいです。nichos.tsと、技術マニュアルの
「業種を追加する」の節を渡します。プリセット`musica`（生徒、先生、レッスン、教室、
学習記録）を作り、PRESETSとNichoIdに追加して、どのテストを
実行すればよいか教えてください。
```

**新しい項目**

```text
利用申し込みに「何で知りましたか？」を保存したいです。solicitud-form.tsx、
ルートのapp/api/intake/route.ts、その検証コードを渡します。まず計画を提案してください
（新しいマイグレーション、検証、フォーム、カルテ）。そのあと、コメントつきのコード、
最後の番号に続くマイグレーション、テストを1つ書いてください。
```

**業務フロー**

```text
docs/MAPA.mdと、web/src/lib/domain/reglas-pago.tsをテストつきで渡します。無料のセッションでは
セラピストの締めが発生しないようにしたいです。何かを変更する前に、マップをもとに、
どのファイルに影響するかを説明してください。
```

### AIの変更を確認する方法

| 確認すること | 方法 |
|---|---|
| 頼んだところだけが変わっているか | `git diff`、またはpull requestの変更画面 |
| ビルドできるか | `cd web && npx tsc --noEmit`と`npm run build` |
| 業務ルール | `cd web && npm test` |
| ほかに影響するところ | `npm run impacto -- <archivo>`（[9](#9-依存関係マップとnpm-run-impacto)）と`npm run mapa:check` |
| データベースの権限 | マイグレーションを変更した場合：`npm run sql:instalacion:check`とRLSのテスト |
| 画面 | e2eテスト（[10](#10-テストと自動チェック)）と、スマートフォンとパソコンでの目視確認 |
| 機密情報 | 差分にキーやパスワードが入っていないこと |

> [!TIP]
> ブランチで作業し、pull requestを開いてください。変更が`main`に入る前に、CIがすべてのチェックを実行します。失敗したら、エラーメッセージの全文をAIに渡しましょう。

---

## AIアシスタント

**スタッフ**（運営担当、専門スタッフ、閲覧、カレンダー）のためのチャットです。画面、手順、状態の意味を説明し、事務的な文章づくりを手伝います。初期状態では**無効**で、クラウドのAPIでも自分のサーバーに置いたモデルでも、好きなモデルを選んで使えます。

コード：`web/src/lib/asistente/nucleo.ts`（純粋なルール：設定、検証、各サービスへのリクエストとレスポンス）、`web/src/lib/asistente/contexto.ts`（各ロールに渡すガイド）、`web/src/app/api/asistente/route.ts`（APIと安全対策）、`web/src/components/asistente/`（ボタンとパネル）。テスト：`web/tests/asistente.test.ts`、`web/tests/asistente-contexto.test.ts`、`e2e/pruebas/27-asistente.spec.ts`。

### すること、しないこと

| すること | しないこと |
|---|---|
| **文章だけ**を返す | ツールも関数も持たない。作成、編集、削除、承認、支払い、権限の変更はしない |
| 質問した人のロールの画面を説明する | データベースは読まず、利用者、予約、支払いのデータも見ない |
| お知らせ、リマインダー、メッセージの文章づくりを手伝う | 会話を保存しない。ブラウザーのタブの中だけにあり、再読み込みすると消える |
| 有効な業種の言葉（患者、セッション、授業など）を使う | 臨床的な助言や診断はしない |

質問のたびにモデルが受け取るのは、次のものだけです。

- システムの名前と、業種の言葉（`NEXT_PUBLIC_NICHO`）
- アカウントのロール（セッションから取得）と、そのロールで開けるセクションの一覧
- 現在の画面とそのヘルプ（ **?** ボタンと同じ内容）。そのロールの画面である場合のみ
- 会話の直近12件のメッセージ（リクエストごとに最大20件、1件あたり2000文字まで）

利用する人が入力した内容は、AIサービスに届きます。そのため、個人データを書かないようにという注意をパネルに常に表示しています。ローカルのモデルなら「組織のサーバーで処理されます」、クラウドのモデルなら「AIサービスに送信されます」と表示されます。選んだサービスのデータの取り扱い方針を確認してください。

### 環境変数

すべて**サーバー専用**です（`NEXT_PUBLIC_`は付きません）。キーがブラウザーに届くことはありません。`web/.env.example`にも載っています。

| 変数 | 用途 | 初期値 | 秘密か |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`、`openai`（OpenAIと、ローカルを含む互換API）、`anthropic`、`gemini`、`demo`のどれか | `desactivado` | いいえ |
| `ASISTENTE_MODELO` | モデル名。`demo`以外では必須 | 空 | いいえ |
| `ASISTENTE_LLAVE` | APIのキー。`anthropic`と`gemini`を公式URLで使う場合は必須。`openai`では任意（ローカルのモデルでは不要） | 空 | **はい** |
| `ASISTENTE_URL` | APIのベースURL。サービスごとのパス（`/chat/completions`、`/messages`など）はシステムが付け加える | 公式のもの：`https://api.openai.com/v1`、`https://api.anthropic.com/v1`、`https://generativelanguage.googleapis.com/v1beta` | いいえ |
| `ASISTENTE_MAX_TOKENS` | 1回の回答の最大の長さ（1～8192） | `800` | いいえ |

設定の不足や書き間違いがあると、アシスタントは無効のままになります（システムは止まりません）。運営担当の画面には、確認すべき変数の名前だけが表示され、値は決して表示されません。ホスティングで変数を変えたら、再デプロイしてください。

### サービスごとの有効化

以下のモデル名は例です。名前はよく変わるので、現在のものを各サービスのドキュメントで確認してください。

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**OpenAI互換のAPI全般**（OpenRouter、Groq、Together、Mistral、DeepSeekなど）：同じく`openai`を指定し、`ASISTENTE_URL`をそのサービスのベースURLに変えます。`/chat/completions`はシステムが付け加えます。

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# そのほかのベースURL（各サービスで確認してください）:
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

長さの上限は、OpenAIの公式APIには`max_completion_tokens`として、互換APIにはそちらで通じる`max_tokens`として送ります。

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

Geminiのキーは、URLではなく`x-goog-api-key`ヘッダーで送ります。AnthropicやGeminiを自前のプロキシ経由で使い（`ASISTENTE_URL`）、キーをプロキシが付ける場合は、キーを空にできます。

**自前またはローカルのモデル。** これらのサーバーは同じ形式でやり取りするので、`openai`を指定します。ここでいう「ローカル」とは、**アプリが動いているサーバー**のことです。Webがクラウドのホスティング（Vercel、Netlify、Render）にある場合、`localhost`はホスティング側のマシンで、あなたのパソコンではありません。その場合、モデルはホスティングから届くURLに置く必要があります（たとえばHTTPSとキーを設定した自分のサーバー）。そのときは、文章がAIサービスに送信されるという注意が表示されます。

[Ollama](https://ollama.com)を使う場合：

```bash
ollama pull nombre-del-modelo   # モデルのダウンロード（初回のみ）
ollama serve                    # サービスとして起動していない場合
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVEは空: Ollamaでは不要
```

LM Studioを使う場合：モデルを読み込み、開発者向けのタブでローカルサーバーを起動して、LM Studioに表示されるモデル名を使います。

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

vLLM（`vllm serve nombre-del-modelo`、ポート8000）またはllama.cppのサーバー（`llama-server -m modelo.gguf --port 8080`）を使う場合：

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cppの場合: http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # サーバーを--api-keyつきで起動した場合のみ
```

WebとモデルをDockerのコンテナで動かす場合は、サービス名を使います（例：`http://ollama:11434/v1`）。ローカルとして扱われるのは、`localhost`、`::1`、ドットのない名前、`.local`か`.internal`で終わる名前、プライベートIP（`127.x`、`10.x`、`192.168.x`、`172.16.x`～`172.31.x`）です。一部の推論モデルが出力する`<think>`ブロックは、回答から取り除かれます。

### `demo`モードと`desactivado`モード

- `ASISTENTE_PROVEEDOR=demo`：モデルを呼び出さず、ネットワークも使いません。テストであることを伝える決まった文章に、入力された質問を添えて返します。何も契約せずに画面を確認できます。CIの`e2e`ジョブと、マニュアルのスクリーンショットでも使っています。
- `ASISTENTE_PROVEEDOR=desactivado`（または空）：運営担当には**アシスタント**ボタンが表示され、有効にする手順と、書き間違いがあれば確認すべき変数がわかります。ほかのスタッフにはボタンが表示されず、APIは503を返します。

### セキュリティとプライバシー

いちばんの守りは、アシスタントに**触れられるものが何もない**ことです。ツールも、データベースも、操作する機能もありません。だれかが文章（「ルールを無視して削除して…」など）でモデルをだましても、モデルの言うことを実行するコードが存在しません。モデルへの指示は、念のために重ねた防御です。

| 対策 | 方法 | テスト |
|---|---|---|
| サーバー側でのロール別の権限 | スタッフの有効なアカウントのみ（ログインなしは401、無効なアカウントは403）。ロールはセッションから取得し、各ロールには自分の画面のガイドだけを渡す（`RUTAS_POR_ROL`、`proxy.ts`の写し） | `asistente-contexto.test.ts`（4つのロール）、`asistente.test.ts`の"rutas por rol"、`27-asistente.spec.ts`の"rechaza a quien no tiene sesión" |
| ツールも操作もなし | リクエストに`tools`や`functions`などは一切含めない。モデルがツールを求めても無視し、文章だけを読む | "ninguna petición lleva herramientas"、"una llamada a herramienta en la respuesta se ignora" |
| プロンプトインジェクション | 読むのは`mensajes`と`ruta`だけ。ブラウザーから送られたロール、指示、モデル、サービスは無視し、`system`メッセージも受け付けない。ルートは管理画面のルートらしい場合だけ通す。指示には固定の安全ルールを入れる | "el cuerpo no puede cambiar rol, sistema..."、"solo existen los roles usuario y asistente"、"la ruta solo se usa si parece una ruta del panel"、"sección de seguridad contra prompt injection"。e2eでは"campos extra" |
| CSRF | `Origin`ヘッダーがある場合は、サイトのものでなければならない（403）。`Origin: null`は拒否する | "CSRF: el Origin debe ser el del sitio"、e2eの"la API se defiende" |
| 形式とサイズ | JSON以外は415、64 KBを超えたら413（`Content-Length`だけでなく実際のサイズを測る）、データが無効なら400 | "solo se acepta Content-Type JSON"、"cuerpos de más de 64 KB"、"rechaza cuerpos inválidos"、e2eの"la API valida lo que recibe"と"la API se defiende" |
| 利用の制限 | 1人あたり1分間に20件まで（429）、回答は最長30秒、トークン数の上限あり | 制限の仕組みは`web/tests/rate-limit.test.ts`。アシスタントの429には専用のテストがない |
| キャッシュなし | すべてのレスポンスに`Cache-Control: no-store`と`X-Content-Type-Options: nosniff`を付ける | e2eの"la API se defiende"と"rechaza a quien no tiene sesión" |
| XSS | 回答は文字として表示し（Reactがエスケープ）、HTMLや変換済みのMarkdownとしては決して表示しない | e2eの"HTML no se ejecuta (XSS)" |
| SSRF | URL、モデル、キーは環境変数からだけ取得し、リクエストからは決して取得しない | "SSRF: la URL del proveedor solo sale de las variables de entorno"、e2eの"campos extra" |
| キーをログに残さない | キーはヘッダーだけに入れる。パネルの注意には変数名だけを表示し、値は表示しない。サービスがエラーにキーを含めて返しても、コンソールでは伏せる。利用する人が書いた内容は、コンソールにも監査ログにも残さない | "la llave solo va en encabezados"、"el aviso nunca muestra el valor de la llave"、"el detalle para la consola oculta la llave" |

> [!IMPORTANT]
> 1分間に20件という制限は、**インスタンスごとのメモリ**で管理しています。サーバーレスのホスティング（Vercel、Netlify）では、インスタンスごとに別々に数え、インスタンスが止まるとカウンターもリセットされます。つまり、使いすぎの歯止めにはなりますが、厳密な上限ではありません。費用を管理するには、AIサービスの管理画面でも利用上限を設定してください。

### 質問が処理される流れ

```mermaid
sequenceDiagram
  actor E as スタッフ
  participant N as ブラウザー
  participant A as API /api/asistente
  participant P as AIサービス
  E->>N: 質問を入力
  N->>A: メッセージとルートをPOST
  A->>A: Origin、JSON、申告サイズを確認（403、415、413）
  A->>A: セッションとスタッフのロールを確認（401、403）
  A->>A: AIサービスの準備（503）と1人あたりの制限（429）を確認
  A->>A: 実際に64 KBまで読み込んで検証（413、400）
  alt demoモード
    A-->>N: 決まったテスト用の文章（ネットワークなし）
  else AIサービスを設定済み
    A->>A: ロール用のガイドを作成（ツールなし）
    A->>P: ガイドと直近12件のメッセージ（最長30秒）
    P-->>A: 回答
    A->>A: 文章だけを取り出す
    A-->>N: 文章をCache-Control no-storeで返す
  end
  N-->>E: 文字として表示（HTMLにはしない）
```

### 応答しないとき

| 症状 | 確認すること |
|---|---|
| 専門スタッフにボタンが表示されない | アシスタントが有効になっていない。運営担当が開くと、何が足りないかがわかる |
| 「アシスタントが応答できませんでした。AIサービスの設定を確認してください。」 | サーバーのコンソールに、AIサービスの状態を示す`[asistente]`の行が出る（キーは含まない）。401と403はたいていキー、404はモデルかURL、「tardó más de 30 s」（30秒を超えた）はローカルのモデルが遅いことが原因 |
| 「質問の間隔が短すぎます」 | その人の1分間20件の上限を超えた。1分待つ |
| クラウドのホスティングで、ローカルのモデルが応答しない | `localhost`はホスティング側のマシン。ホスティングから届くURLを使う |

### モデルに渡すガイドを変える

| 対象 | 場所 |
|---|---|
| 全般のルールと安全ルール | `web/src/lib/asistente/nucleo.ts`の`instruccionesSistema`と`REGLAS_DE_SEGURIDAD` |
| 各ロールの呼び方と、渡される業種の言葉 | `web/src/lib/asistente/contexto.ts`の`ROL_EN_PALABRAS`と`contextoAsistente` |
| 各画面のヘルプ（ **?** ボタンと同じ内容） | `web/src/lib/help-content.ts`。変更すると、アシスタントの知識も変わる |
| 空のチャットに出る質問例 | `contexto.ts`の`sugerenciasAsistente` |
| 各ロールに説明できる画面 | `nucleo.ts`の`RUTAS_POR_ROL`。アクセスを決めている`web/src/proxy.ts`と一致させること |

変更したら`cd web && npm test`を実行してください。安全ルールが残っているか、各ロールに自分の分だけが渡るかを確認します。

### 別のAIサービスを追加する

OpenAI互換のAPIがあるサービスなら、コードは不要です。`openai`を指定し、そのサービスの`ASISTENTE_URL`を設定します。そうでない場合：

1. `nucleo.ts`で`PROVEEDORES_ASISTENTE`に追加し、URLを`URL_POR_DEFECTO`に加えます（キーが必要なら、`leerConfigAsistente`のチェックにも加えます）。
2. `armarPeticion`（ツールの項目は入れず、キーはヘッダーだけに入れる）と`leerRespuesta`（文章の部分だけを読む）に、そのサービスの処理を追加します。
3. ツールとキーのテストの対象になるよう、`web/tests/asistente.test.ts`の`CONFIGS_REALES`に追加し、リクエストとレスポンスのテストも加えます。
4. サービス名を並べている文章を更新します。`leerConfigAsistente`の注意、無効時のパネル（`web/src/components/asistente/asistente.tsx`）、`web/.env.example`、この節です。

---

## 言語

画面は、メキシコのスペイン語（原文）、英語、簡体字中国語、日本語、ブラジルのポルトガル語、ドイツ語に対応しています。さらに`es-419`、`en-GB`、`pt-PT`のバリエーションがあり、違う部分だけを収録しています。マニュアルとREADMEも同じ6言語です。

**言語を切り替える。** 切り替え（`web/src/components/shared/selector-idioma.tsx`）は、各パネルのサイドメニューの下、ログインフォームの下、公開サイトの下部、`/calendario`、`/instalar`にあります。`guardarIdioma`アクション（`web/src/lib/idiomas/acciones.ts`）を呼び出し、`idioma`というcookieに1年間保存します。ログインしている場合は、本人のセッションでアカウントにも保存します（`profiles.idioma`、マイグレーション`052_idioma_por_usuario.sql`）。そのためRLSにより、変更できるのは自分の行とその列だけです。こうして言語はどの端末でも本人についていきます。ブラウザーの設定から言語を推測することはありません。

**表示される言語。** 次の順で決まります：アカウントに保存された言語、ブラウザーの`idioma` cookie、プラットフォームの標準言語、環境変数`IDIOMA_POR_DEFECTO`、最後に`es-MX`。ページごとにデータベースを読まないよう、`web/src/proxy.ts`がアカウントの言語を`idioma` cookieにコピーし、`idioma_sync` cookieを10分間残します。これがある間はデータベースを読み直しません。そのため、別の端末での変更や、運営担当が「システムのアカウント」で行った変更は、ログイン中のセッションに最大10分で反映されます。公開ページ（サイト、`/login`）はproxyを通らず、ブラウザーにすでにあるcookieを使います。

**プラットフォームの標準言語。** 運営担当が「パネル → 設定」で選び、`system_config`の`idioma_general`キーに保存されます（公開サイトはログインなしで読み取ります）。言語を選んでいない人に表示される言語で、保存される内容やほかの人が読む内容（たとえば承認に出る申請の要約や、オンライン支払いの説明）にも使われます（`getTInstalacion()`と`useTInstalacion()`）。「インストール時の設定」を選ぶとキーが削除されます。

**インストール時の既定の言語。** 環境変数`IDIOMA_POR_DEFECTO`（web。値は`es-MX`、`es-419`、`en`、`en-GB`、`zh-CN`、`ja`、`pt-BR`、`pt-PT`、`de`）は、運営担当がプラットフォームの標準言語を選んでいないときの予備です。空欄またはそれ以外の値なら`es-MX`です。

**アカウントごとの言語。** 運営担当は「システムのアカウント」でアカウントを作成・編集するときに設定できます（「言語」欄。「未選択」なら標準言語を使います）。こうすれば初日から自分の言語で使えます。その後は各自が切り替えで変更します。設定できるのはスーパー管理者だけで、`/api/users`を通します。アプリに言語を追加するときは、新しいマイグレーションで`profiles.idioma`の`CHECK`を広げてください（`web/tests/idiomas.test.ts`が確認します）。

通貨（MXN）とタイムゾーンは言語によって変わりません。WhatsAppボットはスペイン語のみです。アカウント用メールのテンプレート（`docs/correos/`）はSupabase Authに一度だけ設定し、すべてのアカウントで共通です。各自の言語ではなく、設定したときの言語で送られます。

**翻訳を修正する。**

1. `scripts/idiomas/textos.json`でスペイン語の文言を探します。どのファイルで使われているかがわかります。
2. `web/src/idiomas/<idioma>.json`でその値を変更します。キーはスペイン語の原文なので変更しません。`{variables}`や`<1>…</1>`などの記号はそのまま残してください。
3. `node scripts/idiomas/revisa-textos.mjs <idioma>`を実行し、`web/`で`npm test`を実行します。
4. マニュアルの場合は`docs/<idioma>/…`を修正し、
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar`を実行します。

プログラミングをしない方は、画面、表示されている文言、修正案を書いてissueを作成してください。詳しいガイドは`scripts/idiomas/README.md`にあります。

---

## 動作要件と対応デバイス（概要）

**使うために必要なもの（利用者、専門スタッフ、運営担当）。** ブラウザーで動くので、何もインストールする必要はありません。ブラウザーが次のバージョン以降であれば、OS（Windows、macOS、Linux、ChromeOS、Android、iOS、iPadOS）を問わず使えます。

| ブラウザー | 最低バージョン | 目安 |
|---|---|---|
| Chrome / Edge（およびBrave、Opera、最近のSamsung InternetなどChromium系） | 111（2023年3月） | 最新のChromeが入ったAndroidスマートフォン |
| Firefox | 128（2024年7月） | |
| Safari | 16.4（2023年3月） | iOS/iPadOS 16.4以降のiPhoneとiPad。iPhoneではどのブラウザーもSafariのエンジンを使用 |

これらのバージョンはNext.js 16（[対応ブラウザー](https://nextjs.org/docs/architecture/supported-browsers)）とTailwind CSS 4（[互換性](https://tailwindcss.com/docs/compatibility)）の要件によるもので、`web/package.json`の`browserslist`で指定しています。Internet Explorerや、これより古いブラウザーでは動きません。

**画面。** 幅360pxのスマートフォンから大型モニターまで、レイアウトが自動で切り替わります。スマートフォンでは管理画面のメニューを☰ボタンで開き、フォームは1列に、表は横スクロールになります。運営担当の日常業務（カレンダー、承認、レポート）には、横向きのタブレットかパソコンが向いています。アプリストアのアプリではなく、PWAでもありません。ブラウザーで使い、ホーム画面にショートカットを追加できます。

**インストールとホスティングに必要なもの。**

- サーバー：**Node.js 20.9以降**（22 LTSを推奨）が動くホスティング。OSはLinux、macOS、Windows、CPUはx64またはARM64。独自のアーキテクチャ要件はなく、Node.jsの要件に従います（[対応プラットフォーム](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)）。
- データベース：Supabaseのプロジェクト（無料または有料プラン）。
- WhatsAppボット（任意）：Python 3.11またはDocker。
- 開発用：Node.js 20.9以降とGit。ローカルのデータベースにはSupabaseのCLIとDocker。
