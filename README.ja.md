<!-- fuente: README.md b0caa26e731f -->
# Consultorio Abierto

[Español](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · **日本語** · [Português](README.pt-BR.md) · [Deutsch](README.de.md)

> アプリ本体と、リンク先のマニュアル・スクリーンショットは現在スペイン語で、順次翻訳を進めています。不自然な日本語を見つけたら、修正案を添えてissueでお知らせください。

![2脚の椅子が置かれた相談室と、サンプルデータが入った運営担当の週間カレンダー](./docs/img/portada.png)

**予約制の相談室・治療院・教室に必要なものがそろったシステム**です。Consultorio Abierto（スペイン語で「開かれた相談室」）には、利用申し込みを受け付ける公開サイト、共有スケジュール、カルテ、組織と専門スタッフの間で配分する支払い管理、承認、書類管理がそろい、WhatsAppボットも必要に応じて追加できます。プログラミングなしでインストールでき、業種に合わせて調整できます。オンライン決済を使うかどうかも自由です。

> **30秒でわかる概要**：予約制の事業所のための、スケジュール、カルテ、支払い、承認の管理システムです。スタッフ用のAIアシスタントも任意で使えます。対象は組織と個人の専門職（心理、栄養、個別指導、コーチングなど）。インストールは、Supabaseで無料のプロジェクトを作り、SQLファイルを貼り付け、`web/`をホスティングに公開するだけです（[インストール](#インストール)）。開発者やAIエージェントは、[AGENTS.md](./AGENTS.md)（または[llms.txt](./llms.txt)）から読み始めてください。

| 運営担当：週間カレンダー | 専門スタッフ：利用者のカルテ |
|---|---|
| ![運営担当のカレンダー](./docs/img/escritorio/admin-calendario.png) | ![利用者のカルテ](./docs/img/escritorio/terapeuta-ficha.png) |

> [Strivark](https://strivark.com)のオープンソースプロジェクトで、[Azahid García](https://github.com/AzahidGarcia)が開発しています（MITライセンス）。スクリーンショットは実際の画面です。コミュニティ心理支援モードで、架空の名前のサンプルデータを使っています。

**目次**：[こんな方に](#こんな方に) · [主な機能](#主な機能) · [ギャラリー](#ギャラリー) · [外観](#自分たちらしい外観に) · [AIアシスタント](#aiアシスタント任意) · [AIの活用](#aiを使ったカスタマイズ) · [仕組み](#1分でわかる仕組み) · [業種](#対応する業種) · [プログラミング不要のインストール](#プログラミングなしでインストールする個人事業主組織向け) · [開発者向け](#開発者向け) · [要件](#動作要件と対応デバイス) · [マニュアル](#マニュアル) · [ライセンス](#ライセンス)

---

## こんな方に

| こんな方なら… | こんなことに役立ちます |
|---|---|
| 複数のセラピストがいる組織や団体 | 共有スケジュール、一人ひとりに合わせた料金設定（支援価格や無料も可）、支払いごとの配分。 |
| 心理、栄養、理学療法の個人開業 | カルテ、予約、支払い、リマインダーを1か所で管理。 |
| 個別指導やコーチングのスクール | 講師と教室を割り当てた授業やセッション、生徒ごとの請求。 |
| 開発者や制作会社 | ロール別の権限を備えたテスト済みの土台に、足りない機能を追加。 |

**このシステムの特長**：利用者ごとに料金を設定でき、支払いのたびに組織と担当者の取り分が自動で配分されます。スケジュールやお金に関わる変更は、必ず専門スタッフが**申請**し、運営担当が**承認**します。

---

## 主な機能

| 一般の方向け | 専門スタッフ向け | 運営担当向け |
|---|---|---|
| スタッフ紹介、イベント、予約方法を載せたサイト | 今日の未対応事項がわかるダッシュボード | 1週間のダッシュボード |
| 利用申し込みフォーム | 自分のスケジュールと出席確認 | 部屋と専門スタッフの重複がわかるカレンダー |
| オンライン決済リンク（任意） | 臨床記録つきのカルテ | 利用者、専門スタッフ、スペースの管理 |
| WhatsAppボット（任意） | 運営担当への変更申請 | 承認と新規受け入れ |
| 自分たちの情報を載せたプライバシーポリシー | 自分の支払いと統計 | 支払い、週次締め、書き出せるレポート |
| | 書類管理とPDFへの署名 | リマインダー、各種設定、システムのアカウント |
| | | 外観エディター：色、フォント、トップページのセクション |
| | 管理画面のAIアシスタント（任意） | 管理画面のAIアシスタント（任意） |

このほか、2段階認証、権限の異なる4種類のアカウント、`/instalar`でのガイドつきインストールを備えています。Chromium、Firefox、Safariで、スマートフォン、タブレット、パソコンのエンドツーエンドテストも行っています（[テスト](./e2e/README.md)）。最新のブラウザーがあれば、OSを問わず動きます（[要件](#動作要件と対応デバイス)）。

---

## ギャラリー

**運営担当**

| ダッシュボード | 承認 | 支払い |
|---|---|---|
| ![運営担当のダッシュボード](./docs/img/escritorio/admin-dashboard.png) | ![承認](./docs/img/escritorio/admin-aprobaciones.png) | ![支払い](./docs/img/escritorio/admin-pagos.png) |

**専門スタッフ**

| ダッシュボード | 今日の出席確認 | 自分の申請 |
|---|---|---|
| ![セラピストのダッシュボード](./docs/img/escritorio/terapeuta-dashboard.png) | ![出席確認](./docs/img/escritorio/terapeuta-confirmar.png) | ![自分の申請](./docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**公開サイトとスマートフォン**

| トップページ | 利用申し込み | スマートフォンのスケジュール | スマートフォンのカルテ |
|---|---|---|---|
| <img src="./docs/img/celular/publico-inicio.png" width="180" alt="スマートフォンで見た公開サイト"> | <img src="./docs/img/celular/publico-solicitud.png" width="180" alt="スマートフォンで見た利用申し込み"> | <img src="./docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="スマートフォンで見たスケジュール"> | <img src="./docs/img/celular/terapeuta-ficha.png" width="180" alt="スマートフォンで見たカルテ"> |

すべての画面の使い方は、[ユーザーマニュアル](./docs/manual-usuario.md)で手順を追って説明しています。

---

## 自分たちらしい外観に

システムに特定のブランドは付いていません。**管理画面 → 外観**（Panel → Apariencia）でテーマを選び、自分たちのブランドに合わせて調整できます。プログラミングは不要です。保存前に仕上がりを確認でき、サイトには数秒で反映されます。

| セージ（Salvia、デフォルト） | ミスト（Bruma） | クレイ（Arcilla） | ナイト（Noche） |
|---|---|---|---|
| ![セージのテーマ](./docs/img/escritorio/publico-inicio.png) | ![ミストのテーマ](./docs/img/escritorio/tema-bruma.png) | ![クレイのテーマ](./docs/img/escritorio/tema-arcilla.png) | ![ナイトのテーマ](./docs/img/escritorio/tema-noche.png) |

![プレビューつきの外観エディター](./docs/img/escritorio/apariencia-1-tema.png)

| 方法 | 変更できるもの | 場所 |
|---|---|---|
| プログラミングなし | テーマ、6つの色、見出しと本文のフォント、大文字表示、角の丸み、トップページの各セクションの順番と表示・非表示 | 管理画面 → 外観（[マニュアル](./docs/manual-usuario.md#714-apariencia-colores-fuentes-y-secciones-de-inicio)） |
| プログラミングあり | 新しいテーマ、新しいフォント、トップページの新しいセクション、デザイントークン | `web/src/config/apariencia.ts`、`web/src/app/globals.css`、`web/src/lib/fuentes.ts`（[技術マニュアル](./docs/manual-tecnico.md#18-apariencia-temas-y-tokens-de-diseño)） |

読みにくい配色（コントラスト比4.5:1未満）にはエディターが警告を出し、書式の正しくない色は受け付けません。変更を保存できるのは運営担当（superadmin）だけです。

---

## AIアシスタント（任意）

管理画面の中のチャットで、システムの使い方を説明し、お知らせやリマインダーの文章づくりを手伝います。返すのは文章だけです。データベースは読まず、変更も行わず、各ロールに渡されるのは自分が使う画面のガイドだけです。OpenAIと互換API、Anthropic、Gemini、または自分のサーバーに置いたモデル（Ollama、LM Studio、vLLM）で動きます。初期状態では無効で、`ASISTENTE_*`の環境変数で有効にします。手順と安全対策は[技術マニュアル](./docs/manual-tecnico.md#asistente-de-ia)をご覧ください。

![運営担当の管理画面で開いたアシスタント（テストモード）](./docs/img/escritorio/asistente.png)

---

## AIを使ったカスタマイズ

ChatGPT、Claude、Gemini、Copilotなど、どのAIアシスタントでも、文言、色、業種、入力項目、業務フローの変更を手伝ってくれます。どんな事業か、何を変えたいかを説明し、下の表のファイルを渡すと、よりよい結果が得られます。

| 変えたいもの | AIに渡すファイル |
|---|---|
| 色とフォント | `web/src/config/apariencia.ts`、`web/src/app/globals.css` |
| サイトの文言や業種 | `web/src/config/nichos.ts`、`web/src/config/site.ts` |
| フォームやカルテの項目 | その画面（`web/src/app/...`）、対応するAPIルート、テーブルのマイグレーション |
| 業務フロー（承認、支払い） | `docs/MAPA.md`、`web/src/lib/domain/`、その部分のテスト |

AIが変更した内容を公開する前に、差分を確認し、`npm test`とe2eテストを実行して、別ブランチで試してください。コピーして使える指示の例も載せた完全なガイドは、[ユーザーマニュアル](./docs/manual-usuario.md#cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)（プログラミングなし）と[技術マニュアル](./docs/manual-tecnico.md#19-cómo-pedirle-a-una-ia-que-te-ayude-a-editarlo-o-adaptarlo-a-tu-negocio)（プログラミングあり）にあります。

---

## 1分でわかる仕組み

```mermaid
flowchart LR
  A[利用希望者が申し込みフォームに記入] --> B[運営担当が承認し、専門スタッフを割り当て]
  B --> C[カレンダーにセッションを作成]
  C --> D[専門スタッフが出席を確認し、記録を書く]
  D --> E{"支払い方法は？"}
  E -- "現金または銀行振込" --> F[支払いを配分つきで記録]
  E -- "オンライン決済リンク" --> G[StripeまたはMercado Pagoから通知が届き、自動で記録]
  G --> F
  F --> H[週次締めとレポート]
```

---

## マニュアル

| マニュアル | 対象者 | 内容 |
|---|---|---|
| [ユーザーマニュアル](./docs/manual-usuario.md) | 一般の方、専門スタッフ、運営担当 | 全画面のスクリーンショット、フロー図、ロールと権限、一連の操作の流れ、業種別の例、トラブルシューティング、よくある質問、用語集。 |
| [技術マニュアル](./docs/manual-tecnico.md) | インストールや保守をする人 | 図で見るアーキテクチャ、スクリーンショットつきのインストール手順、環境変数、メール、2段階認証、バックアップ、オンライン決済、ボット、AIアシスタント、技術用語集。 |
| [運用](./docs/OPERACION.md) | 保守をする人 | バックアップ、監視、復旧。 |
| [デフォルト設定の理由](./docs/DECISIONES.md) | カスタマイズする人 | なぜ今の初期設定になっているか。 |

---

## インストール

| 方法 | 対象者 | 必要なもの |
|---|---|---|
| [プログラミングなし](#プログラミングなしでインストールする個人事業主組織向け) | 組織や専門職の方：すべてブラウザー上のボタン操作 | GitHub、Supabase、ホスティングのアカウント |
| [開発者向け](#開発者向け) | ターミナルとGitを使う方 | Node.js 20.9以降、Supabase CLI、Docker |

## 対応する業種

| `NEXT_PUBLIC_NICHO` | 利用者 / 専門スタッフ / 予約 / 場所の呼び方 |
|---|---|
| `generico`（デフォルト） | クライアント / 専門スタッフ / セッション / 部屋（cliente / profesional / sesión / sala） |
| `psicologia` | 患者 / セラピスト / セッション / 相談室（paciente / terapeuta / sesión / consultorio） |
| `psicologia-comunitaria` | 利用者 / セラピスト / セッション / スペース（usuarix / terapeutx / sesión / espacio。性別を特定しない表現を使用、寄付に対応） |
| `nutricion` | 患者 / 専門家 / 診察 / 診察室（paciente / especialista / consulta / consultorio） |
| `fisioterapia` | 患者 / 理学療法士 / セッション / 施術室（paciente / fisioterapeuta / sesión / sala） |
| `tutorias` | 生徒 / 講師 / 授業 / 教室（estudiante / docente / clase / aula） |
| `coaching` | クライアント / コーチ / セッション / 部屋（cliente / coach / sesión / sala） |

業種を選ぶと、システム全体（メニュー、フォーム、ヘルプ、公開サイト、ボットのメッセージ）の言葉づかいが切り替わり、予約の長さなどの推奨値も設定されます。新しい業種の追加方法は[技術マニュアル](./docs/manual-tecnico.md#13-agregar-un-nicho-tipo-de-práctica)をご覧ください。

---

## プログラミングなしでインストールする（個人事業主・組織向け）

GitHub、Supabase、ホスティング（Vercel、Netlify、Renderのいずれか）のアカウントが必要です。どれも無料プランで始められますが、料金を受け取る前に[ホスティング](#公開先を選ぶホスティング)の注意事項を読んでください。

1. **プロジェクトを自分用にコピーする**：GitHubで**Fork**ボタンを押します。下のデプロイボタンは、このリポジトリが公開されているときに使えます。自分のコピーからデプロイする場合は、ボタンのURLにある`AzahidGarcia`を自分のユーザー名に変えてください。
2. **Supabaseでプロジェクトを作成する**（無料）：[supabase.com](https://supabase.com)で作成します。データベースのパスワードは安全な場所に保管してください。
3. **データベースを作成する**：[`supabase/instalacion-completa.sql`](./supabase/instalacion-completa.sql)を開いて全文をコピーし、Supabaseの**SQL Editor**に貼り付けて、**Run**を一度だけ押します。エラーなしで終われば成功です。
4. **Supabaseを設定する**（2分）：*Authentication > Sign In / Providers*で**Allow new users to sign up**をオフにし（アカウントは運営担当が作成します）、*URL Configuration*にサイトのURLを入力します。詳しくは[技術マニュアル、4.1](./docs/manual-tecnico.md#41-supabase)をご覧ください。
5. **Supabaseのキーをコピーする**：*Project Settings > API*から、プロジェクトのURL、`anon`キー、`service_role`キー（こちらは秘密の情報です）をコピーします。
6. **サイトを公開する**：ボタンを押し、求められる環境変数を入力します（それぞれの意味は[環境変数](./docs/manual-tecnico.md#5-variables-de-entorno)を参照）。

   [![Vercelにデプロイ](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![Renderにデプロイ](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   Netlifyの場合は、*Add new site > Import an existing project*で自分のコピーを選び、*Base directory*に`web`と入力します。**インストールキー**（`CLAVE_INSTALACION`）は自分で決めてください。無作為に選んだ4つの単語などがよいでしょう。
7. **`/instalar`を開く**：自分のサイトで開きます（例：`https://tu-sitio.vercel.app/instalar`）。環境変数、データベース、運営担当アカウント、業種、オンライン決済、メール、未成年者、プライバシーポリシーの各項目が、✓、✗、注意つきで表示されます。✗の項目を修正してください。
8. **運営担当アカウントを作成する**：同じページで、インストールキー、氏名、ユーザー名、メールアドレス、12文字以上のパスワードを入力します。終わったら、ホスティングから`CLAVE_INSTALACION`を削除してください。

   | 7. `/instalar`のチェック | 8. 最初のアカウント |
   |---|---|
   | ![インストールのチェック](./docs/img/instalacion/instalar-1-revision.png) | ![運営担当アカウントの作成](./docs/img/instalacion/instalar-2-formulario.png) |
9. **事業所の設定をする**：管理画面の*設定 > パラメーター*（Configuración > Parámetros）で予約の長さ、配分の割合、営業時間を決め、部屋、専門スタッフ、チームのアカウントを登録します。
10. **メールを設定する**：「パスワードをお忘れですか」（Olvidé mi contraseña）が使えるようになります（[技術マニュアル、第6節](./docs/manual-tecnico.md#6-correo-recuperar-contraseña)）。
11. **オンライン決済を有効にする**（任意）：[オンライン決済](#オンライン決済任意)をご覧ください。

一般公開の前に、プライバシーポリシーの情報（`NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD`）を入力し、**必ず弁護士に確認してもらってください**。`/aviso-de-privacidad`はひな形にすぎず、このシステムは機微な個人情報（健康に関する情報）を保存します。

### 公開先を選ぶ（ホスティング）

どこに公開するかは自由です。Node.jsが動くホスティングならどこでも動作します。無料プランの現在の案内は次のとおりです（2026年12月18日に確認）。

| ホスティング | 公式ページの記載 | 出典 |
|---|---|---|
| Vercel Hobby（無料） | 規約によると、Hobbyプランは個人利用または非営利の利用に限られる。料金を受け取る事業所なら、Vercel Proか別のホスティングを使うこと。 | [Vercelの規約、第4条](https://vercel.com/terms) |
| Render Free | 15分間アクセスがないとスリープし、復帰に約1分かかる。月750時間まで無料。Renderは"Do not use them for production applications"（本番アプリケーションには使わないこと）と記載している。 | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 月300クレジットの固定上限で、自動追加はなし。小規模な実験に最適と説明されている。料金ページに商用利用についての記載はない。 | [料金](https://netlify.com/pricing)と[クレジット制プラン](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

Supabase Freeにも制限があります（1週間操作がないとプロジェクトが一時停止する、バックアップがないなど）。[技術マニュアル、第2節](./docs/manual-tecnico.md#2-stack-gratuito-y-sus-límites)をご覧ください。

### オンライン決済（任意）

初期状態では**無効**で、支払いはこれまでどおり手動で記録します（現金または銀行振込）。有効にする手順は次のとおりです。

1. 決済サービス（StripeまたはMercado Pago）のアカウントを開設します。手数料と条件は各サービスが定めています。
2. ホスティングで`PAGOS_EN_LINEA=stripe`（または`mercadopago`）、決済サービスのキー、`NEXT_PUBLIC_SITE_URL`を設定し、再デプロイします。
3. 決済サービスの管理画面で、通知用のURL（Webhook）を登録します：`https://tu-sitio/api/pagos-en-linea/aviso`
4. `/instalar`を開き、「オンライン決済」（Pago en línea）の項目が✓になっていることを確認します。

これ以降、各利用者のカルテに**決済リンクを作成**（Crear liga de pago）が表示されます。リンクをWhatsAppやメールで送り、決済サービスが支払いを確認すると、銀行振込と同じ配分で記録されます。テストモードも含めた詳しい手順：[技術マニュアル、オンライン決済](./docs/manual-tecnico.md#14-pago-en-línea-opcional)

---

## 動作要件と対応デバイス

**使うために必要なもの（利用者、専門スタッフ、運営担当）**：ブラウザーで動くので、何もインストールする必要はありません。ブラウザーが次のバージョン以降であれば、OS（Windows、macOS、Linux、ChromeOS、Android、iOS、iPadOS）を問わず使えます。

| ブラウザー | 最低バージョン | 目安 |
|---|---|---|
| Chrome / Edge（およびBrave、Opera、最近のSamsung InternetなどChromium系） | 111（2023年3月） | 最新のChromeが入ったAndroidスマートフォン |
| Firefox | 128（2024年7月） | |
| Safari | 16.4（2023年3月） | iOS/iPadOS 16.4以降のiPhoneとiPad。iPhoneではどのブラウザーもSafariのエンジンを使用 |

これらのバージョンはNext.js 16（[対応ブラウザー](https://nextjs.org/docs/architecture/supported-browsers)）とTailwind CSS 4（[互換性](https://tailwindcss.com/docs/compatibility)）の要件によるもので、`web/package.json`の`browserslist`で指定しています。Internet Explorerや、これより古いブラウザーでは動きません。

**画面サイズ**：幅360pxのスマートフォンから大型モニターまで、レイアウトが自動で切り替わります。スマートフォンでは管理画面のメニューを☰ボタンで開き、フォームは1列に、表は横スクロールになります。運営担当の日常業務（カレンダー、承認、レポート）には、横向きのタブレットかパソコンが向いています。アプリストアのアプリではなく、PWAでもありません。ブラウザーで使い、ホーム画面にショートカットを追加できます。

**インストールとホスティングに必要なもの**

- サーバー：**Node.js 20.9以降**（22 LTSを推奨）が動くホスティング。OSはLinux、macOS、Windows、CPUはx64またはARM64。独自のアーキテクチャ要件はなく、Node.jsの要件に従います（[対応プラットフォーム](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)）。
- データベース：Supabaseのプロジェクト（無料または有料プラン）。
- WhatsAppボット（任意）：Python 3.11またはDocker。
- 開発用：Node.js 20.9以降とGit。ローカルのデータベースにはSupabase CLIとDocker。

---

## 開発者向け

### 構成

| フォルダー | 内容 |
|---|---|
| `web/` | Next.js 16（App Router）：公開サイト、管理画面（`/admin/*`）、セラピスト用ポータル（`/terapeuta/*`）、カレンダーロール（`/calendario`）、API（`/api/*`）。 |
| `bot/` | Python 3.11 + FastAPIのWhatsAppボット（Evolution API経由）：予約の確認と、48時間前・24時間前のリマインダー。任意。 |
| `supabase/migrations/` | Postgresのスキーマ、RLS、関数、Storageのバケット（001 → 051）。 |
| `supabase/seed.sql` | ローカル開発用の架空のサンプルデータ。 |
| `supabase/instalacion-completa.sql` | 全マイグレーションを1つにまとめたファイル（`npm run sql:instalacion`で生成）。CLIなしのインストール用。 |
| `render.yaml`、`web/netlify.toml` | RenderまたはNetlifyへのデプロイ。 |
| `scripts/tests/` | スモークテスト、ロール別の権限、お金のルール、空き状況、整合性のテスト（テスト環境に対して実行）。 |

### 主な機能の詳細

- **ロール**：superadmin（運営担当）、admin（権限を広げたセラピスト。操作は承認を経て反映）、lectura（レポートの閲覧のみ）、calendario（イベントのみ）。
- **スケジュール**：単発のセッションと毎週の繰り返し、部屋とセラピストの重複検出、人数無制限のオンラインルーム、設定できる営業時間。
- **支払い**：セッションの金額と支払い方法（銀行振込・現金）に応じて設定できる組織とセラピストの配分、週次締め、繰り越しまたは精算ができる現金残高。
- **承認**：セラピストの申請（新しいセッション、繰り返し予約、支払い、利用者の新規登録、料金の変更、担当の変更）を運営担当が承認。
- **書類**：非公開バケットへのアップロード、有効期限の短い署名つきURL、ブラウザー上でのPDFへの署名。
- **2段階認証**：任意。認証アプリを使用（TOTP、Supabaseで無料）。データベース側でも検証。
- **コードを書かずに変えられる業種とブランド**：`NEXT_PUBLIC_NICHO`でシステム全体の言葉づかいを、`NEXT_PUBLIC_*`の環境変数でブランドを変更（`web/src/config/nichos.ts`と`site.ts`）。
- **オンライン決済（任意）**：StripeまたはMercado Pagoの決済リンク（`web/src/lib/pagos-en-linea/`）。支払いの共通ルールに従って記録。
- **ガイドつきインストール**：`/instalar`で設定をチェックし、最初の運営担当アカウントを作成。
- **AIアシスタント（任意）**：文章だけを返す管理画面のチャット。ロールごとの画面ガイドを使い、ツールもデータベースへのアクセスもなし（`web/src/lib/asistente/`）。AIサービスは`ASISTENTE_*`の環境変数で指定。

### ローカルでの起動

必要なもの：Node.js 20.9以降、[Supabase CLI](https://supabase.com/docs/guides/cli)、Docker。

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) ローカルのデータベース: マイグレーションとサンプルデータを適用
supabase init        # 初回のみ。supabase/config.tomlがない場合
supabase start
supabase db reset    # supabase/migrations/*、続いてsupabase/seed.sqlを実行

# 2) Web
cd web
cp .env.example .env.local   # `supabase start`が表示するURLとキーを貼り付ける
npm install
npm run dev                  # http://localhost:3000
```

サンプルデータはコミュニティ心理支援の団体のものです。画面の文言と合わせるため、ローカルでは`web/.env.local`に`NEXT_PUBLIC_NICHO=psicologia-comunitaria`を設定してください。

サンプルユーザー（**ユーザー名**でログインします。パスワードは全員`cambia-esta-clave-123`で、**ローカル開発専用**です。ログイン時に変更を求められます）：`admin`（superadmin）、`terapeuta1`～`terapeuta4`、`lectura`、`calendario`（`supabase/seed.sql`を参照）。

Supabase Authでは、*Redirect URLs*に`http://localhost:3000/**`を追加し（パスワードの再設定用）、*Secure password change*を有効にします。本番環境で再設定メールを送るには、独自のSMTPが必要です。[技術マニュアル](./docs/manual-tecnico.md#6-correo-recuperar-contraseña)をご覧ください。

### WhatsAppボット（任意）

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRETとDEMO_TOKENは必須（16文字以上）
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true`にすると、管理画面のシミュレーターが使う`POST /demo/simulate`が有効になります。本番環境では`false`のままにしてください。

### テスト

```bash
cd web && npm test                                  # 純粋なルール: 支払い、営業時間、CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # ローカルのデータベースに対する権限（RLS）
```

エンドツーエンドテスト（アプリとテスト用のSupabaseが必要）：

```bash
cd scripts/tests
cp .env.example .env      # 必ずテスト環境を指定する。本番環境は絶対に指定しない
npm install && node run-all.js
```

### デプロイ

- **Web**：Node.jsが動くホスティングならどこでも可。ルートディレクトリは`web/`にします（Vercel、Netlify、Render、VPS）。`web/.env.example`の環境変数を設定してください。`SUPABASE_SERVICE_ROLE_KEY`はサーバー側だけに置きます。
- **データベース**：テスト用と本番用でSupabaseのプロジェクトを**分けて**ください。マイグレーションは`supabase db push`で適用します（新しいプロジェクトなら`supabase/instalacion-completa.sql`を貼り付けても構いません）。本番環境で`seed.sql`を実行しないでください。マイグレーションを追加したら`npm run sql:instalacion`を実行し、生成されたファイルもコミットします（CIが確認します）。
- **ボット**：コンテナが動くホスティングならどこでも可（`bot/Dockerfile`があります）。

### 業務ルールと影響範囲の追跡

業務ルールはそれぞれ**1か所だけ**に置き、ほかのコードはすべてそれを呼び出します（WMSの中核コマンドと同じ考え方です）。

- `web/src/lib/domain/pagos.ts`：支払いの記録（配分、締めの対象週）。
- `web/src/lib/domain/reglas-pago.ts`：組織とセラピストの配分の計算式（画面でも使用）。
- `web/src/lib/domain/tiempo.ts`：事業所のタイムゾーンでの日と週。
- `web/src/lib/conflict-checker.ts`、`web/src/lib/availability.ts`、`web/src/lib/auth.ts`：予約の重複、空き状況、権限。
- `supabase/migrations/`のSQL関数（最後の定義が有効）。

これらの関数を変更する前に、次を実行してください。

```bash
npm run impacto -- <nombreDeLaFuncion>   # 呼び出し元の全経路と、再テストが必要な画面・API
npm run mapa                              # docs/MAPA.mdを再生成（SQL関数、トリガー、ポリシー、.rpc()も一覧化）
```

[docs/MAPA.md](./docs/MAPA.md)は自動で生成され、内容が古いとCIが失敗します。そのため、ルールを変更すると、影響を受ける範囲が同じコミットに必ず記録されます。

### 運用

バックアップ、監視、復旧、データの保存期間：[docs/OPERACION.md](./docs/OPERACION.md)。GitHub Actionsによる暗号化された日次バックアップも用意していますが、初期状態では無効です（`.github/workflows/respaldo.yml`）。システムを一般公開する前に、プライバシーポリシーの情報（`NEXT_PUBLIC_RAZON_SOCIAL`、`NEXT_PUBLIC_DOMICILIO`、`NEXT_PUBLIC_CORREO_PRIVACIDAD`）を入力し、**必ず弁護士に確認してもらってください**。`/aviso-de-privacidad`のページはひな形です。

### セキュリティ

認可は2つの層で行います。`/api`の各ルートでのロールと所属の確認と、PostgresのRLSポリシーです（ログイン中のクエリはユーザーのJWTで実行されます）。適用済みのセキュリティ強化は、マイグレーション`045_oss_security_hardening.sql`に記録しています。脆弱性の報告方法は[SECURITY.md](./SECURITY.md)をご覧ください。

### ライセンス

[MIT](./LICENSE)

### プロジェクトを支援する

お役に立ちましたら、このリポジトリの**Sponsor**ボタンからご支援いただけます（[GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)）。個別の導入やサポートのご相談は[strivark.com](https://strivark.com)へどうぞ。
