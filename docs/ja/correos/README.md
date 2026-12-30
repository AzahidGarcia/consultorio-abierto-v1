<!-- fuente: docs/correos/README.md 191feea0b2b5 -->
# スペイン語のメールテンプレート

[Español](../../correos/README.md) · [English](../../en/correos/README.md) · [简体中文](../../zh-CN/correos/README.md) · **日本語** · [Português](../../pt-BR/correos/README.md) · [Deutsch](../../de/correos/README.md)

> 不自然な日本語を見つけたら、修正案を添えてissueでお知らせください。アプリの画面は現在スペイン語です。

アカウントに関してシステムが送るメールは、**パスワードをお忘れですか**のメール1種類だけです（アカウントは運営担当が作成するので、メールアドレスの確認は不要です）。

## 設定方法

1. Supabase → *Authentication* → *Emails*（*Email Templates*）→ **Reset password**を開きます。
2. 件名は`Crea una contraseña nueva`。本文には`recuperar-contrasena.html`を貼り付けます。
3. Supabase → *Authentication* → *URL Configuration*：
   - **Site URL**：システムのURL（例：`https://tu-dominio.org`）。
   - **Redirect URLs**：`https://tu-dominio.org/**`を追加します（開発用には`http://localhost:3000/**`も）。

手順3を省くと、Supabaseが移動先を*Site URL*に置き換えてしまい、リンクが機能しません。

## どの端末でも動く理由

`/recuperar`のページは、移動先を`…/auth/confirm`に指定してメールを送るよう依頼します。テンプレートは`{{ .RedirectTo }}`に`token_hash`と`type`を付け加えてリンクを組み立てます。`/auth/confirm`のルートがサーバー側でトークンを検証し、`/cambiar-contrasena`を開きます。

テンプレートを設定しない場合でも、デフォルトのメール（英語）は使えます。ただし、再設定を申し込んだのと同じブラウザーでしか動きません。

## 本番運用の前に：独自のSMTP

Supabaseに付属のメール機能は、Supabaseプロジェクトのチームメンバーのアドレスにしか届かず、1時間に送れるのも数通だけです。セラピストには**届きません**。技術マニュアルの*メール*の節に沿って、独自のSMTP（無料）を設定してください。それまでの間は、運営担当が*システムのアカウント*の画面から仮パスワードを設定できます。
