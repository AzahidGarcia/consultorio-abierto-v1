<!-- fuente: docs/OPERACION.md f86ef476b797 -->
# 运维：备份、监控与恢复

[Español](../OPERACION.md) · [English](../en/OPERACION.md) · **简体中文** · [日本語](../ja/OPERACION.md) · [Português](../pt-BR/OPERACION.md) · [Deutsch](../de/OPERACION.md)

> 如果哪里读起来别扭，欢迎提 issue 告诉我们怎么改。

写给负责维护生产环境的人的简短指南。每月看一遍，出了任何事故之后也要看一遍。

## 1. 数据库备份

Supabase 只在付费套餐里提供每日自动备份，而恢复到某个精确时间点（PITR）是另外购买的附加功能。免费套餐**没有备份**，请自己做。

手动备份（需要 *Project Settings → Database* 里的连接字符串）：

```bash
# 表结构和数据分开备份，压缩并带日期
pg_dump "$DB_URL" --schema=public --schema-only -Fc -f "respaldo_esquema_$(date +%F).dump"
pg_dump "$DB_URL" --schema=public --data-only   -Fc -f "respaldo_datos_$(date +%F).dump"
```

- 备份要**加密**保存（例如 `gpg -c archivo.dump`），并放在 Supabase 之外。里面有健康数据：绝对不要未经加密就放进仓库、聊天或共享文件夹。
- Storage 里的文件（收据、已签署的文档、INE，即墨西哥选民证）不在 `pg_dump` 里。请用 Supabase CLI 或从后台下载。
- 建议频率：每天都有业务的话，每天备份；至少每周一次。
- 保留 4 份周备份和 3 份月备份，更旧的删掉。

### 用 GitHub 自动备份（可选）

仓库里带有 `.github/workflows/respaldo.yml`，默认**关闭**：在 *Settings > Secrets and variables > Actions* 里添加两个密钥之前，它什么都不做：

- `RESPALDO_DB_URL`：Supabase 的连接字符串（*Connect > Session pooler*）。
- `RESPALDO_CLAVE`：用来加密的长密码（存进密码管理器；没有它就打不开备份）。

它每天运行 `pg_dump`，用 `gpg` 加密，并作为该次运行的 *artifact* 保留 7 天（Actions > Respaldo > 当天的运行 > *respaldo-cifrado*）。请只在**私有**仓库里使用，想保留更久的备份请自行下载。打开备份：先运行 `gpg -d respaldo_AAAA-MM-DD.dump.gpg > respaldo.dump`，再按第 2 节使用 `pg_restore`。它不包含 Storage 里的文件。

## 2. 验证备份能用（每月）

从没恢复过的备份，不算验证过。

```bash
supabase start && supabase db reset          # 只执行过迁移的空本地数据库
pg_restore --data-only --disable-triggers -d "$LOCAL_DB_URL" respaldo_datos_AAAA-MM-DD.dump
psql "$LOCAL_DB_URL" -c "select count(*) from patients; select count(*) from sessions;"
```

## 3. 出问题时怎么办

1. **控制**：如果有数据泄露或未经授权的访问，在 */admin/usuarios* 停用该账号（从迁移 046 起，这会切断它对数据库的访问），并在 Supabase 里更换密钥（*Project Settings → API*）。
2. **评估**：查看 `audit_log`（谁在什么时候做了什么），以及 Vercel 和 Supabase 的日志（*Logs → API / Auth / Postgres*）。
3. **恢复**：从最近的备份里只恢复必要的部分。
4. **通知**：LFPDPPP（墨西哥个人数据保护法）要求，安全事件严重影响当事人权利时，必须立即告知他们。
5. **记录**：写下发生了什么、改了什么，避免再次发生。

## 4. 最低限度的监控

| 监控什么 | 怎么做 |
|---|---|
| 网站有响应 | 用免费的外部监控（UptimeRobot、Better Stack）每 5 分钟检查一次 `/` 和 `/login`。 |
| 服务器错误 | 看 Vercel 日志；需要告警的话，接入 Sentry 或 *log drain*。 |
| 机器人在运行 | 监控机器人的 `GET /health`。 |
| 数据库用量 | *Supabase → Reports*：连接数、CPU 和大小。 |

## 5. 个人数据的保留

系统目前还不会自动删除数据。在此之前：

- `contact_messages`，以及被拒绝的 `intake_submissions`：删除超过 12 个月的。
- `audit_log` 会保存 IP 和浏览器信息：请定好保留多久（建议 2 年），并清理更旧的。
- 已结案患者的档案：按适用的临床病历法规要求的期限保留，之后删除或匿名化。
- 发到 `siteConfig.privacy.contactEmail` 邮箱的 ARCO 请求（墨西哥法律规定的查阅、更正、删除和反对的权利），最迟在 20 个工作日内处理。
