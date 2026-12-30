<!-- fuente: docs/OPERACION.md f86ef476b797 -->
# Operação: backups, monitoramento e recuperação

[Español](../OPERACION.md) · [English](../en/OPERACION.md) · [简体中文](../zh-CN/OPERACION.md) · [日本語](../ja/OPERACION.md) · **Português** · [Deutsch](../de/OPERACION.md)

> Se alguma frase soar estranha, abra uma issue com a correção.

Guia curto para quem mantém uma instalação em produção. Revise uma vez
por mês e depois de qualquer incidente.

## 1. Backups do banco de dados

O Supabase só faz backups diários automáticos nos planos pagos, e a
recuperação para um ponto exato no tempo (PITR) é um complemento à parte. No plano
gratuito **não há backups**: faça os seus.

Backup manual (precisa da string de conexão de *Project Settings → Database*):

```bash
# Esquema e dados separados, comprimidos e com data
pg_dump "$DB_URL" --schema=public --schema-only -Fc -f "respaldo_esquema_$(date +%F).dump"
pg_dump "$DB_URL" --schema=public --data-only   -Fc -f "respaldo_datos_$(date +%F).dump"
```

- Guarde os backups **criptografados** (por exemplo `gpg -c archivo.dump`) e fora
  do Supabase. Eles contêm dados de saúde: nunca em um repositório, um chat ou uma
  pasta compartilhada sem criptografia.
- Os arquivos do Storage (comprovantes, documentos assinados, INE, o documento de
  identidade mexicano) não entram no `pg_dump`. Baixe-os com a CLI do Supabase ou pelo painel.
- Frequência sugerida: diária, se houver movimento todos os dias; no mínimo semanal.
- Mantenha 4 semanais e 3 mensais; apague os mais antigos.

### Backup automático com GitHub (opcional)

O repositório traz `.github/workflows/respaldo.yml`. Ele vem **desativado**: não faz
nada até você adicionar dois secrets em *Settings > Secrets and variables > Actions*:

- `RESPALDO_DB_URL`: a string de conexão do Supabase (*Connect > Session pooler*).
- `RESPALDO_CLAVE`: uma senha longa para criptografar (guarde em um gerenciador de
  senhas; sem ela não é possível abrir o backup).

Todo dia ele roda o `pg_dump`, criptografa o resultado com `gpg` e o deixa por 7 dias como *artifact* do
run (Actions > Respaldo > o run do dia > *respaldo-cifrado*). Use só em um
repositório **privado** e baixe os backups que quiser manter por mais tempo.
Para abrir um deles: `gpg -d respaldo_AAAA-MM-DD.dump.gpg > respaldo.dump` e depois
`pg_restore`, como na seção 2. Não inclui os arquivos do Storage.

## 2. Testar se o backup funciona (todo mês)

Um backup que nunca foi restaurado não está testado.

```bash
supabase start && supabase db reset          # banco local vazio com as migrações
pg_restore --data-only --disable-triggers -d "$LOCAL_DB_URL" respaldo_datos_AAAA-MM-DD.dump
psql "$LOCAL_DB_URL" -c "select count(*) from patients; select count(*) from sessions;"
```

## 3. Se algo der errado

1. **Contenha:** se houver um vazamento ou um acesso indevido, desative a conta em
   */admin/usuarios* (desde a migração 046, isso corta o acesso dela ao banco) e
   troque as chaves no Supabase (*Project Settings → API*).
2. **Dimensione:** confira o `audit_log` (quem fez o quê e quando) e os logs da
   Vercel e do Supabase (*Logs → API / Auth / Postgres*).
3. **Restaure** só o necessário a partir do backup mais recente.
4. **Avise:** a LFPDPPP (lei mexicana de proteção de dados) exige informar imediatamente as pessoas afetadas
   quando um incidente de segurança afetar de forma significativa os direitos delas.
5. **Anote** o que aconteceu e o que mudou, para que não se repita.

## 4. Monitoramento mínimo

| O quê | Como |
|---|---|
| O site responde | Um monitor externo gratuito (UptimeRobot, Better Stack) em `/` e em `/login` a cada 5 min. |
| Erros do servidor | Logs da Vercel; para alertas, conecte o Sentry ou um *log drain*. |
| O bot está no ar | Monitor em `GET /health` do bot. |
| Uso do banco | *Supabase → Reports*: conexões, CPU e tamanho. |

## 5. Retenção de dados pessoais

O sistema ainda não apaga dados automaticamente. Enquanto isso:

- `contact_messages` e `intake_submissions` recusadas: apague as que tiverem
  mais de 12 meses.
- `audit_log` guarda IP e navegador: defina por quanto tempo mantê-los
  (sugestão: 2 anos) e limpe o que for mais antigo.
- Prontuários de pacientes que tiveram alta: mantenha pelo tempo exigido pela
  norma aplicável ao prontuário clínico e depois elimine ou anonimize.
- Atenda às solicitações ARCO (na lei mexicana: acesso, retificação, cancelamento e oposição) que chegarem ao e-mail de
  `siteConfig.privacy.contactEmail` em no máximo 20 dias úteis.
