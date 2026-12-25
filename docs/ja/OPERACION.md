<!-- fuente: docs/OPERACION.md f86ef476b797 -->
# 運用：バックアップ、監視、復旧

[Español](../OPERACION.md) · [English](../en/OPERACION.md) · [简体中文](../zh-CN/OPERACION.md) · **日本語** · [Português](../pt-BR/OPERACION.md) · [Deutsch](../de/OPERACION.md)

> 不自然な日本語を見つけたら、修正案を添えてissueでお知らせください。アプリの画面は現在スペイン語です。

本番環境を保守する人のための短いガイドです。月に1回と、何か問題が起きたあとに見直してください。

## 1. データベースのバックアップ

Supabaseが毎日自動でバックアップを取るのは有料プランだけで、特定の時点への復旧（PITR）は別のアドオンです。無料プランには**バックアップがありません**。自分で取ってください。

手動のバックアップ（*Project Settings → Database*の接続文字列が必要です）：

```bash
# スキーマとデータを別々に、圧縮して日付つきで保存
pg_dump "$DB_URL" --schema=public --schema-only -Fc -f "respaldo_esquema_$(date +%F).dump"
pg_dump "$DB_URL" --schema=public --data-only   -Fc -f "respaldo_datos_$(date +%F).dump"
```

- バックアップは**暗号化**し（例：`gpg -c archivo.dump`）、Supabaseの外に保管します。健康に関するデータを含むので、リポジトリ、チャット、暗号化していない共有フォルダーには絶対に置かないでください。
- Storageのファイル（領収書、署名済みの書類、INE〈メキシコの公的な身分証〉）は`pg_dump`に含まれません。SupabaseのCLIか管理画面からダウンロードします。
- 頻度の目安：毎日利用があるなら毎日、少なくとも週に1回。
- 週次を4つ、月次を3つ残し、それより古いものは削除します。

### GitHubでの自動バックアップ（任意）

リポジトリには`.github/workflows/respaldo.yml`が入っています。初期状態では**無効**で、*Settings > Secrets and variables > Actions*に次の2つのシークレットを追加するまで何もしません。

- `RESPALDO_DB_URL`：Supabaseの接続文字列（*Connect > Session pooler*）。
- `RESPALDO_CLAVE`：暗号化に使う長いパスワード（パスワードマネージャーに保管してください。なくすとバックアップを開けません）。

毎日`pg_dump`を実行し、`gpg`で暗号化して、実行結果の*artifact*として7日間保存します（Actions > Respaldo > その日の実行 > *respaldo-cifrado*）。必ず**非公開**のリポジトリで使い、もっと長く残したいバックアップはダウンロードしてください。開くときは`gpg -d respaldo_AAAA-MM-DD.dump.gpg > respaldo.dump`を実行し、続けて第2節のように`pg_restore`を使います。Storageのファイルは含まれません。

## 2. バックアップが使えるか試す（毎月）

一度も復元したことのないバックアップは、使えるかどうかわかりません。

```bash
supabase start && supabase db reset          # マイグレーションだけを適用した空のローカルDB
pg_restore --data-only --disable-triggers -d "$LOCAL_DB_URL" respaldo_datos_AAAA-MM-DD.dump
psql "$LOCAL_DB_URL" -c "select count(*) from patients; select count(*) from sessions;"
```

## 3. 何か壊れたとき

1. **食い止める：** 情報漏えいや不正アクセスがあれば、*/admin/usuarios*でそのアカウントを無効にし（マイグレーション046以降は、データベースへのアクセスもこれで止まります）、Supabaseでキーを更新します（*Project Settings → API*）。
2. **被害を把握する：** `audit_log`（だれが、いつ、何をしたか）と、VercelとSupabaseのログ（*Logs → API / Auth / Postgres*）を確認します。
3. **復元する：** 最新のバックアップから、必要なものだけを戻します。
4. **知らせる：** LFPDPPP（メキシコの民間向け個人情報保護法）は、漏えいなどが本人の権利に重大な影響を与える場合、対象者にただちに知らせるよう求めています。
5. **記録する：** 何が起き、何を変えたかを書き残し、再発を防ぎます。

## 4. 最低限の監視

| 対象 | 方法 |
|---|---|
| サイトが応答するか | 無料の外部監視サービス（UptimeRobot、Better Stack）で、`/`と`/login`を5分ごとに確認。 |
| サーバーのエラー | Vercelのログ。アラートが必要なら、Sentryか*log drain*を接続。 |
| ボットが動いているか | ボットの`GET /health`を監視。 |
| データベースの使用状況 | *Supabase → Reports*：接続数、CPU、サイズ。 |

## 5. 個人データの保存期間

このシステムには、データを自動で削除する機能がまだありません。それまでは、次のように対応してください。

- `contact_messages`と、却下した`intake_submissions`：12か月を過ぎたものを削除します。
- `audit_log`にはIPアドレスとブラウザーの情報が残ります。保存期間を決め（目安は2年）、古いものを整理してください。
- 利用を終えた患者のカルテ：診療記録に適用される規則が求める期間は保管し、そのあと削除または匿名化します。
- `siteConfig.privacy.contactEmail`のメールアドレスに届くARCO請求（個人データの開示・訂正・削除・利用への異議の請求）には、20営業日以内に対応してください。
