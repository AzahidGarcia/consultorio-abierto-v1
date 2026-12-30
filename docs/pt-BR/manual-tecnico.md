<!-- fuente: docs/manual-tecnico.md cec854cbb2ff -->
# Manual técnico · Consultorio Abierto

[Español](../manual-tecnico.md) · [English](../en/manual-tecnico.md) · [简体中文](../zh-CN/manual-tecnico.md) · [日本語](../ja/manual-tecnico.md) · **Português** · [Deutsch](../de/manual-tecnico.md)

> As capturas de tela mostram o aplicativo em espanhol. Se alguma frase soar estranha, abra uma issue com a correção.

Para quem instala, publica ou mantém o Consultorio Abierto. Traz diagramas da
arquitetura e dos fluxos, e capturas de tela reais da instalação guiada. As seções 4
e 14 podem ser seguidas sem programar (só com o navegador); o resto supõe que
você sabe usar um terminal e Git, não que conhece este código. A versão curta do
caminho sem programar está no README.

**Índice**

1. [Como é montado](#1-como-é-montado)
2. [Stack gratuita e seus limites](#2-stack-gratuita-e-seus-limites)
3. [Instalação local](#3-instalação-local)
4. [Instalação em produção, passo a passo](#4-instalação-em-produção-passo-a-passo)
5. [Variáveis de ambiente](#5-variáveis-de-ambiente)
6. [E-mail: recuperar a senha](#6-e-mail-recuperar-a-senha)
7. [Verificação em duas etapas](#7-verificação-em-duas-etapas)
8. [Backups e recuperação](#8-backups-e-recuperação)
9. [Mapa de dependências e `npm run impacto`](#9-mapa-de-dependências-e-npm-run-impacto)
10. [Testes e verificação automática](#10-testes-e-verificação-automática)
11. [Bot de WhatsApp (opcional)](#11-bot-de-whatsapp-opcional)
12. [Problemas comuns](#12-problemas-comuns)
13. [Adicionar um nicho (tipo de atendimento)](#13-adicionar-um-nicho-tipo-de-atendimento)
14. [Pagamento online (opcional)](#14-pagamento-online-opcional)
15. [Opções de privacidade](#15-opções-de-privacidade)
16. [Capturas dos manuais](#16-capturas-dos-manuais)
17. [Glossário técnico](#17-glossário-técnico)
18. [Aparência: temas e tokens de design](#18-aparência-temas-e-tokens-de-design)
19. [Como pedir a uma IA que ajude a editar ou adaptar o sistema ao seu negócio](#19-como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio)
20. [Assistente de IA](#assistente-de-ia)
21. [Idiomas](#idiomas)
22. [Requisitos e dispositivos compatíveis](#requisitos-e-dispositivos-compatíveis-resumo)

### Caminho rápido: por onde começo?

```mermaid
flowchart TD
  A[Quero usar o Consultorio Abierto] --> B{Você sabe usar um terminal e Git?}
  B -- Não --> C["Caminho sem programar (README)<br/>Supabase + hospedagem com botão"]
  C --> D["4.1 Criar o Supabase e colar instalacion-completa.sql"]
  D --> E["4.3 Publicar o site com o botão da hospedagem"]
  E --> F["4.2 Abrir /instalar e criar a primeira conta"]
  B -- Sim --> G{Para testar ou para produção?}
  G -- Testar --> H["3. Instalação local com Supabase CLI e Docker"]
  G -- Produção --> I["4. Instalação em produção com a CLI"]
  F --> J["Opcional: 6. E-mail · 7. Duas etapas · 14. Pagamento online · 11. Bot"]
  I --> J
```

> [!WARNING]
> Nunca rode `supabase/seed.sql` em produção (ele cria contas de exemplo com uma
> senha conhecida) e nunca coloque a chave `service_role` no navegador nem em
> um repositório público.

---

## 1. Como é montado

```mermaid
flowchart LR
  N[Navegador<br/>celular, tablet ou PC] --> W
  subgraph W["web/ · Next.js 16 (App Router)"]
    PX[proxy.ts<br/>sessão, perfil e duas etapas] --> PG[Páginas<br/>público · /admin · /terapeuta · /calendario]
    PX --> API["/api/*<br/>conferem perfil e vínculo"]
  end
  subgraph S["Supabase (um projeto)"]
    DB[(Postgres<br/>tabelas · RLS · funções)]
    AU[Auth<br/>contas · TOTP · e-mails]
    ST[Storage<br/>buckets privados]
  end
  PG --> DB
  API --> DB
  API --> AU
  API --> ST
  BOT["bot/ (opcional)<br/>FastAPI + tarefas agendadas"] --> DB
  WA[WhatsApp<br/>Evolution API] <--> BOT
  PAY["Stripe ou Mercado Pago<br/>(opcional)"] -- notificações assinadas --> API
```

**O caminho de uma requisição protegida.** A sessão é conferida duas vezes: no código
e no banco de dados.

```mermaid
sequenceDiagram
  participant B as Navegador
  participant P as proxy.ts
  participant R as Rota /api
  participant D as Postgres (RLS)
  B->>P: Requisição com cookie de sessão
  P->>P: Sessão válida? Perfil permitido? Duas etapas em dia?
  P-->>B: Redireciona para /login ou /verificar-2fa se faltar algo
  P->>R: Segue adiante
  R->>R: Confere o perfil e se o registro pertence à pessoa
  R->>D: Consulta com o JWT da pessoa
  D->>D: O RLS filtra linhas por perfil e terapeuta
  D-->>R: Só as linhas permitidas
  R-->>B: Resposta
```

**Tabelas principais** (simplificado; o detalhe está em `supabase/migrations/`):

```mermaid
erDiagram
  profiles ||--o| therapists : "conta de"
  therapists ||--o{ patients : atende
  patients ||--o{ sessions : tem
  therapists ||--o{ sessions : conduz
  rooms ||--o{ sessions : "é usada em"
  patients ||--o{ recurrence_schedules : "série de"
  sessions ||--o{ payments : "é paga com"
  patients ||--o{ cobros_en_linea : "link de pagamento"
  pending_approvals }o--|| patients : "sobre"
  intake_submissions }o--o| therapists : "prefere"
  profiles ||--o{ audit_log : "fica no log"
```

- **Duas camadas de permissões.** Cada rota de `/api` confere perfil e vínculo em
  TypeScript e, além disso, o Postgres aplica RLS: as consultas com sessão viajam com o
  JWT da pessoa. Se uma camada falhar, a outra continua protegendo.
- **Regras de negócio em um só lugar.** Pagamentos (`web/src/lib/domain/pagos.ts`,
  `reglas-pago.ts`), datas (`tiempo.ts`), agenda (`conflict-checker.ts`,
  `availability.ts`), permissões (`auth.ts`) e verificação em duas etapas (`mfa.ts`).
  Todo o resto as chama. Veja a seção 9.
- **Marca e textos** em `web/src/config/site.ts`.
- **Sem servidor próprio:** o site roda em um serviço serverless e todo o resto
  no Supabase. O bot é a única peça que precisa de um processo sempre ligado.

---

## 2. Stack gratuita e seus limites

Números lidos nas páginas oficiais em 18 de dezembro de 2026. Confira antes
de decidir: eles mudam sem aviso.

| Peça | Serviço | O que dá de graça | O que é preciso saber |
|---|---|---|---|
| Banco, Auth e arquivos | Supabase Free | 500 MB de banco, 1 GB de arquivos, 5 GB de transferência, 50.000 usuários ativos por mês, 2 projetos ativos | **Sem backups automáticos** (seção 8). O projeto **é pausado após 1 semana sem atividade**. A verificação em duas etapas com aplicativo (TOTP) é grátis; por SMS, não. |
| E-mail de conta | SMTP próprio (Resend, Brevo ou Gmail) | Resend: 3.000 por mês e 100 por dia, com domínio próprio verificado. Brevo: 300 por dia. Gmail pessoal: até 500 por dia. | O e-mail que vem com o Supabase **não serve para produção** (seção 6). |
| Site | Vercel Hobby | Plano gratuito com limites mensais | Os termos limitam o Hobby a **uso pessoal ou não comercial**. Se a organização cobra pelos serviços, confirme com a Vercel se pode usar ou escolha outra hospedagem. |
| Site (alternativa) | Cloudflare Workers Free (com OpenNext) | 100.000 requisições por dia | 10 ms de CPU por requisição: teste o sistema inteiro antes de migrar. |
| Bot | Qualquer servidor com Docker | — | Não há opção gratuita confiável verificada: ele precisa ficar sempre ligado. É opcional. |
| Domínio | Qualquer empresa de registro | — | Tem custo anual. Você precisa dele para ter um e-mail com boa entrega. |

Para um consultório com dezenas de terapeutas e centenas de pacientes, o plano gratuito
do Supabase dá com folga. O que acaba mais rápido é o espaço de
arquivos, quando se enviam muitas fotos de comprovantes ou do INE (documento de identidade mexicano).

---

## 3. Instalação local

Requisitos: Node.js 20.9 ou mais novo, [Supabase CLI](https://supabase.com/docs/guides/cli) e Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Banco de dados local com migrações e dados de exemplo fictícios
supabase init        # só na primeira vez
supabase start       # mostra a URL e as chaves locais
supabase db reset    # roda supabase/migrations/* e supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # cole a URL e as chaves de `supabase start`
npm install
npm run dev                  # http://localhost:3000
```

Usuários de exemplo: `admin` (coordenação), `terapeuta1` a `terapeuta4`,
`lectura` e `calendario`. Todos com a senha `cambia-esta-clave-123`, só
para desenvolvimento. Os e-mails que o Supabase manda no ambiente local aparecem no Inbucket/Mailpit,
no endereço que o `supabase start` mostra.

---

## 4. Instalação em produção, passo a passo

Use **dois projetos do Supabase**: um de testes e outro de produção. Faça cada
mudança primeiro no de testes.

### 4.1 Supabase

1. Crie o projeto em [supabase.com](https://supabase.com). Escolha a região mais
   próxima dos seus usuários e guarde a senha do banco em um gerenciador de senhas.
2. Crie as tabelas. Escolha uma forma:
   - **Sem programar:** abra `supabase/instalacion-completa.sql`, copie tudo, cole no
     *SQL Editor* e clique em **Run**, uma única vez, no projeto novo. É a soma de
     todas as migrações (gerada com `npm run sql:instalacion`; traz um `COMMIT`
     entre as migrações para funcionar como uma única consulta).
   - **Com a CLI:**
     ```bash
     supabase login
     supabase link --project-ref <ID-del-proyecto>
     supabase db push          # roda supabase/migrations/* em ordem
     ```
   > [!WARNING]
   > **Não rode `seed.sql` em produção**: ele cria contas de exemplo com senha conhecida.

   Para atualizar uma instalação existente, aplique só as migrações novas
   (com a CLI ou colando cada arquivo novo de `supabase/migrations/` no SQL Editor).
3. *Authentication → URL Configuration*:
   - **Site URL**: `https://tu-dominio.org`
   - **Redirect URLs**: `https://tu-dominio.org/**`
4. Na configuração de *Authentication*: ative **Secure password change**
   (provedor Email) e desative **Allow new users to sign up**: quem cria as contas
   é a coordenação, e assim ninguém pode criar usuários com a chave pública.
5. Configure o e-mail (seção 6) e o modelo de `docs/correos/`.
6. *Project Settings → API*: copie a URL, a chave `anon` (pública) e a
   `service_role` (secreta).

### 4.2 Primeira conta da coordenação

**Com o assistente de instalação (recomendado).** Primeiro defina `CLAVE_INSTALACION` na sua hospedagem
(uma frase longa que só você conheça) e publique de novo. Depois:

1. Abra `https://tu-dominio.org/instalar`. A página confere a instalação ponto por
   ponto: verde está certo, amarelo vale revisar e vermelho é obrigatório.

   ![Verificação da instalação em /instalar](../img/instalacion/instalar-1-revision.png)

2. Preencha o formulário: a chave de instalação, seu nome, o usuário com que
   você vai entrar, seu e-mail e uma senha de 12 caracteres ou mais.

   ![Formulário da primeira conta](../img/instalacion/instalar-2-formulario.png)

3. Clique em **Criar conta da coordenação**. A conta fica confirmada sem depender
   do e-mail, e você já pode entrar em `/login` com seu usuário.

   ![Conta criada](../img/instalacion/instalar-3-listo.png)

| Item da verificação | Se aparecer em vermelho ou amarelo |
|---|---|
| Variáveis do Supabase | Faltam `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` ou `SUPABASE_SERVICE_ROLE_KEY` (seção 5). |
| Banco de dados | `instalacion-completa.sql` não foi rodado ou faltam migrações (4.1). |
| Conta da coordenação | Normal em uma instalação nova: crie-a pelo formulário. |
| Chave de instalação | Falta `CLAVE_INSTALACION` na hospedagem. |
| Endereço do site | Falta `NEXT_PUBLIC_SITE_URL`; adicione também no Supabase (4.1, passo 3). |
| Pagamento online | Opcional; se você ativou, falta uma chave (seção 14). |
| E-mail (SMTP) | Não dá para conferir daqui; configure (seção 6). |
| Aviso de privacidade | Ainda é o modelo: preencha os dados e peça revisão jurídica. |

> [!IMPORTANT]
> O formulário só existe enquanto não houver nenhuma conta da coordenação;
> depois, `/instalar` só é visível para a coordenação logada. Apague `CLAVE_INSTALACION`
> quando terminar.

**À mão (alternativa):**

1. *Authentication → Users → Add user*: e-mail e uma senha temporária, com
   **Auto Confirm User** marcado.
2. Copie o `UID` dessa pessoa e rode no *SQL Editor*:
   ```sql
   INSERT INTO public.profiles
     (user_id, full_name, role, is_active, username, email, phone, must_change_password)
   VALUES
     ('<UID>', 'Nombre Apellido', 'superadmin', true, 'coordinacion',
      'correo@tu-dominio.org', '5215500000000', true);
   ```
3. Entre com o usuário `coordinacion`; o sistema vai pedir para trocar a senha.
   Dali, crie as outras contas em *Contas do sistema*.

### 4.3 Site

Em qualquer hospedagem de Node.js (você escolhe; veja a tabela de planos gratuitos no README):

1. Importe o repositório com **Root Directory** (ou *Base directory*) `web/`.
   - **Vercel:** botão do README ou *Add New > Project*. O plano Hobby é só para uso
     pessoal ou não comercial, segundo os termos dela.
   - **Netlify:** *Add new site > Import an existing project*, *Base directory* `web`
     (`web/netlify.toml` já traz o comando de build).
   - **Render:** botão do README (usa `render.yaml`) ou *New > Blueprint*.
2. Configure as variáveis da seção 5 (as obrigatórias mais `CLAVE_INSTALACION`).
3. Publique e abra `https://tu-dominio.org/instalar`.
4. Antes de abrir ao público, preencha `NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO` e
   `NEXT_PUBLIC_CORREO_PRIVACIDAD` e **peça a um advogado que revise** `/aviso-de-privacidad`
   (é um modelo).

### 4.4 Conferir se ficou tudo certo

- Entre como coordenação, crie uma terapeuta de teste e entre com a conta dela.
- Use **Esqueci minha senha** com uma conta real: o e-mail deve chegar em espanhol.
- Ative a verificação em duas etapas na sua conta e entre de novo.
- Rode os testes de permissões no projeto de **testes** (seção 10).

---

## 5. Variáveis de ambiente

### Web (`web/.env.local` no ambiente local, painel da hospedagem em produção)

| Variável | Para quê | Secreta? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto no Supabase | Não |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública; o RLS protege os dados | Não |
| `SUPABASE_URL` | Opcional: a mesma URL para o servidor (vazia = usa a de cima) | Não |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave que ignora o RLS. Só no servidor | **Sim** |
| `NEXT_PUBLIC_SITE_URL` | URL pública (metadados) | Não |
| `NEXT_PUBLIC_WHATSAPP_COORDINATOR` | WhatsApp da coordenação, só dígitos com código do país e de área | Não |
| `NEXT_PUBLIC_BOT_URL` | URL do bot, para o simulador | Não |
| `BOT_DEMO_TOKEN` | Igual ao `DEMO_TOKEN` do bot | **Sim** |
| `CLAVE_INSTALACION` | Chave para criar a primeira conta em `/instalar`. Apague depois | **Sim** |
| `PAGOS_EN_LINEA` e chaves do provedor | Veja a seção 14 | **Sim** (as chaves) |
| `NEXT_PUBLIC_ACEPTA_MENORES`, `EXPORTAR_DATOS_SENSIBLES` | Veja a seção 15 | Não |
| `ASISTENTE_PROVEEDOR`, `ASISTENTE_MODELO`, `ASISTENTE_LLAVE`, `ASISTENTE_URL`, `ASISTENTE_MAX_TOKENS` | Assistente de IA do painel (opcional). Veja [Assistente de IA](#assistente-de-ia) | **Sim** (`ASISTENTE_LLAVE`) |

Nunca coloque `SUPABASE_SERVICE_ROLE_KEY` com o prefixo `NEXT_PUBLIC_`: ela ficaria
visível no navegador.

### Nicho e marca (web, opcionais)

Servem para adaptar o sistema sem mexer no código. Todas são públicas (o
navegador as vê), então não coloque segredos aqui. Se uma ficar vazia, vale o
valor do nicho ou o de `web/src/config/site.ts`.

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_NICHO` | Tipo de atendimento: `psicologia-comunitaria`, `psicologia`, `nutricion`, `fisioterapia`, `tutorias`, `coaching` ou `generico` (padrão). Um valor desconhecido usa `generico` e avisa no console |
| `NEXT_PUBLIC_NOMBRE_ORGANIZACION`, `NEXT_PUBLIC_RAZON_SOCIAL` | Nome curto e razão social |
| `NEXT_PUBLIC_ESLOGAN`, `NEXT_PUBLIC_DESCRIPCION` | Frase curta e descrição (vazias = as do nicho) |
| `NEXT_PUBLIC_CIUDAD`, `NEXT_PUBLIC_CORREO_CONTACTO` | Dados de contato públicos |
| `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD` | Aviso de privacidade |
| `NEXT_PUBLIC_INSTAGRAM_URL` | URL completa; vazia, oculta o link |
| `NEXT_PUBLIC_DONATIVOS_ACTIVOS` | `true` ou `false`. Mostra ou oculta `/donantes` e os links para lá (vazia = conforme o nicho) |
| `NEXT_PUBLIC_DONATIVOS_CORREO`, `_BENEFICIARIO`, `_BANCO`, `_CLABE`, `_CUENTA` | Dados para doações (a CLABE é o número de conta interbancário do México) |

As variáveis `NEXT_PUBLIC_*` são fixadas na compilação: depois de mudá-las na
hospedagem, é preciso publicar de novo.

### Bot (`bot/.env`)

| Variável | Para quê |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Acesso ao banco (secreta) |
| `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE_NAME` | Conexão com o WhatsApp via Evolution API |
| `WEBHOOK_SECRET` | Obrigatória, 16 caracteres ou mais. Assina as mensagens que chegam |
| `DEMO_TOKEN` | Obrigatória, 16 ou mais. Deve ser igual a `BOT_DEMO_TOKEN` |
| `DEMO_MODE` | `true` só em desenvolvimento (habilita o simulador) |
| `GOOGLE_*`, `CALENDAR_MOCK` | Integração opcional com o Google Calendar |
| `COORDINATOR_PHONE`, `ORG_NAME`, `ORG_ADDRESS`, `BOT_NAME` | Textos do assistente |
| `NICHO` | Palavras das mensagens. Mesmo valor que `NEXT_PUBLIC_NICHO` da web (padrão: `generico`) |
| `TERMINO_PROFESIONAL`, `TERMINO_SESION` | Opcionais: trocam uma palavra do nicho. A da sessão vai no singular e no feminino (em espanhol: sesión, consulta, clase, cita) |
| `NOMBRE_ORGANIZACION` | Opcional: nome nas mensagens; vazio, usa `ORG_NAME` |
| `SESSION_CLEANUP_HOURS` | Horas sem atividade antes de reiniciar uma conversa (24) |

---

## 6. E-mail: recuperar a senha

**Resposta curta: a recuperação por e-mail funciona, sim, no plano gratuito, mas
só depois de conectar um servidor de e-mail (SMTP) próprio, que também pode ser gratuito.**

### Por que é necessário

O Supabase traz um servidor de e-mail integrado, mas a documentação dele diz que
**não é para produção**: só entrega para endereços que sejam membros da equipe
do projeto no Supabase e permite 2 e-mails por hora. Para uma terapeuta, apareceria
"Email address not authorized" e ela nunca receberia o link.

Com um SMTP próprio configurado no painel, o limite sobe para 30 e-mails por hora
(ajustável em *Authentication → Rate Limits*).

### Opções gratuitas

| Opção | Limite grátis | O que você precisa |
|---|---|---|
| Resend | 3.000 por mês, 100 por dia | Um domínio próprio verificado (registros DNS) |
| Brevo | 300 por dia | Verificar o remetente; com domínio próprio, a entrega é melhor |
| Gmail | 500 por dia (conta pessoal) | Uma conta do Google com verificação em duas etapas e uma senha de app. Serve para começar; para uma organização, o melhor é um domínio próprio. |

### Como configurar (exemplo com o Resend)

1. Crie a conta no Resend, adicione seu domínio e crie os registros DNS que ele pede.
2. Crie uma API key.
3. Supabase → *Authentication → Emails → SMTP Settings*:
   - Host `smtp.resend.com`, porta `465`, usuário `resend`, senha: a API key.
   - Remetente: `no-responder@tu-dominio.org` e o nome da organização.
4. Instale o modelo de `docs/correos/recuperar-contrasena.html` (instruções em `docs/correos/README.md`).

### Como funciona no código

1. `/recuperar` chama `resetPasswordForEmail` com destino `/auth/confirm`.
2. O e-mail traz um link com `token_hash`. `web/src/app/auth/confirm/route.ts`
   o valida no servidor (`verifyOtp`) e abre uma sessão de recuperação. Por isso
   funciona mesmo que a pessoa abra o e-mail em outro aparelho.
3. Redireciona para `/cambiar-contrasena?recuperacion=1`, onde se define a nova senha.

A rota também aceita `?code=` (modelo padrão do Supabase), que só
funciona no mesmo navegador em que foi solicitado.

**Confirmação de conta:** não se aplica. A coordenação cria as contas já confirmadas
(`email_confirm: true` em `web/src/app/api/users/route.ts`) com senha temporária.

**Enquanto não houver SMTP**, a coordenação pode definir senhas temporárias em *Contas do sistema*.

---

## 7. Verificação em duas etapas

O TOTP (código de um aplicativo autenticador) é gratuito e vem ativo em todos os
projetos do Supabase. Neste sistema, ele é **opcional para cada pessoa**.

| Peça | Arquivo | O que faz |
|---|---|---|
| Regra | `web/src/lib/mfa.ts` | `tieneSegundoPaso` e `faltaSegundoPaso` decidem se falta o código |
| Ativar ou remover | `web/src/app/(auth)/seguridad/` | `mfa.enroll`, `challengeAndVerify`, `unenroll` |
| Pedir o código | `web/src/app/(auth)/verificar-2fa/` | Ação de servidor com limite de 5 tentativas a cada 5 min |
| Portas de entrada | `web/src/proxy.ts`, `getProfile` em `lib/auth.ts`, `login/actions.ts` | Mandam para `/verificar-2fa` ou negam a API |
| Banco de dados | `supabase/migrations/047_verificacion_dos_pasos.sql` | Política restritiva `requiere_dos_pasos` em todas as tabelas com RLS e no Storage, e em `get_user_role`, `is_active_superadmin` e `current_therapist_id` |
| Remover de outra pessoa | `DELETE /api/users/[id]/mfa` | Só a coordenação; fica no log de auditoria |

A camada do banco é a que protege de verdade: sem ela, alguém com a
senha poderia chamar a API do Supabase diretamente com a chave pública.

**Se você adicionar uma tabela com RLS**, coloque nela a mesma política. O teste 7 de
`supabase/tests/rls_test.sql` falha se faltar em alguma tabela:

```sql
CREATE POLICY requiere_dos_pasos ON public.<tabla> AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.mfa_cumplido())) WITH CHECK ((SELECT public.mfa_cumplido()));
```

**Exigir de todos** (por exemplo, da coordenação): hoje é opcional. Para torná-la
obrigatória por perfil, mude `mfa_cumplido()` para que também exija `aal2` quando
o perfil pedir e, no aplicativo, mande para `/seguridad` quem ainda não a tiver.

**Desfazer**: o cabeçalho da migração 047 traz o SQL.

---

## 8. Backups e recuperação

O plano gratuito do Supabase **não inclui backups automáticos**. Faça os seus:
o procedimento completo (backup com `pg_dump`, criptografia, teste mensal de
restauração, o que fazer diante de um vazamento e retenção de dados) está em
[OPERACION.md](OPERACION.md).

Resumo mínimo:

```bash
pg_dump "$DB_URL" --schema=public --data-only -Fc -f "respaldo_datos_$(date +%F).dump"
gpg -c "respaldo_datos_$(date +%F).dump"   # criptografado; contém dados de saúde
```

Os arquivos do Storage não entram no `pg_dump`: baixe-os à parte.

---

## 9. Mapa de dependências e `npm run impacto`

Antes de mudar uma regra, vale saber quem ela afeta. O repositório traz
um mapa que é gerado sozinho:

- **`docs/MAPA.md`**: para cada módulo central (lista em `scripts/mapa/config.json`),
  mostra cada função exportada, quantas vezes é usada e que arquivo e função a
  chamam, com o tipo: Página, API, Ação, Componente, Módulo ou Infra. No final,
  lista as funções SQL, que triggers e políticas as usam e quem chama o quê.
- **`npm run impacto -- <función>`**: segue a cadeia completa para cima e
  diz quais telas e APIs testar de novo.

Exemplo:

```bash
npm install --prefix web          # o mapa usa o TypeScript de web/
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

No final, a saída lista uma por uma as páginas e APIs que precisam ser testadas
de novo. Neste exemplo: o login, todas as páginas protegidas e as
APIs de cada portal.

Fluxo para mudar uma regra:

1. `npm run impacto -- <función>` e anote o que testar.
2. Faça a mudança e teste essas telas.
3. `npm run mapa` para gerar `docs/MAPA.md` de novo e suba-o no mesmo commit.

A verificação automática roda `npm run mapa:check` e falha se o mapa ficou
desatualizado. Se você adicionar um módulo central novo, inclua-o em `scripts/mapa/config.json`.

---

## 10. Testes e verificação automática

| O quê | Como | Onde roda |
|---|---|---|
| Regras puras (pagamentos, horário, CSV, assistente de IA) | `cd web && npm test` | Local e CI |
| Tipos | `cd web && npx tsc --noEmit` | Local e CI |
| Permissões (RLS), incluindo a verificação em duas etapas | `psql "$DB_URL" -f supabase/tests/rls_test.sql` | Local (`supabase start`) e CI |
| Ponta a ponta da API (perfis, dinheiro, disponibilidade) | `cd scripts/tests && node run-all.js` | Em um Supabase **de testes** |
| Ponta a ponta em navegadores (Playwright): cada tela e fluxo no Chromium, no Firefox e no WebKit, com celular, tablet e computador | Veja `e2e/README.md` | Local (Supabase CLI + Docker) e CI |
| Mapa em dia | `npm run mapa:check` | CI |

O CI (`.github/workflows/ci.yml`) roda a cada push:

```mermaid
flowchart LR
  push[Push ou PR] --> web[web<br/>tipos · mapa · SQL · testes · build]
  push --> db[db<br/>migrações + RLS em Postgres limpo]
  push --> bot[bot<br/>compila e importa]
  push --> e2e[e2e<br/>Supabase local + Playwright<br/>6 navegadores e telas]
```
`supabase/tests/supabase-shim.sql` imita o mínimo do Supabase para que as
migrações rodem em um Postgres comum.

---

## 11. Bot de WhatsApp (opcional)

Python 3.11 + FastAPI. Recebe mensagens por um webhook da
[Evolution API](https://github.com/EvolutionAPI/evolution-api) e responde com uma
máquina de estados (`bot/state_machine.py`, `bot/states/`). Tarefas agendadas
(`bot/scheduler.py`): pagamentos às segundas, às 9:00, lembrete de sessões a cada hora
(janela de 48 horas), limpeza de conversas inativas e vencimento de
aprovações à meia-noite.

```bash
cd bot
cp .env.example .env
pip install -r requirements.txt
uvicorn main:app --port 8080        # ou: docker build -t consultorio-bot .
```

- Precisa de um servidor **sempre ligado** (por causa das tarefas agendadas) e de uma
  instância da Evolution API conectada a um número de WhatsApp.
- Usa a chave `service_role`: proteja-a como a da web.
- `GET /health` serve para um monitor externo.
- Deixe `DEMO_MODE=false` em produção.

Sem o bot, o sistema funciona por completo; só se perdem os lembretes e o
atendimento automático pelo WhatsApp.

---

## 12. Problemas comuns

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "Email address not authorized" ao pedir a recuperação | Sem SMTP próprio | Seção 6 |
| O link do e-mail leva à página inicial ou diz que expirou | Falta o endereço em *Redirect URLs*, ou o link já foi usado | Seção 4.1, passo 3; pedir outro link |
| Depois de ativar as duas etapas, uma sessão aberta em outro aparelho deixa de ver os dados | Aquela sessão não digitou o código | É o esperado: recarregar leva a `/verificar-2fa` |
| O aplicativo não carrega na manhã de segunda | O projeto gratuito foi pausado após uma semana sem uso | Reativar no painel do Supabase |
| O CI falha em `mapa:check` | Você mudou uma regra sem gerar o mapa de novo | `npm run mapa` e suba `docs/MAPA.md` |
| O CI falha no teste 7 de RLS | Tabela nova sem a política de duas etapas | Seção 7 |
| O CI falha em `e2e` com uma tela que "mide más que la ventana" (é maior que a janela) | Algo passa da largura no celular | Adicione `flex-wrap`, `grid-cols-1` ou `overflow-x-auto` ao contêiner; o log diz qual é a página |
| O CI falha em `e2e` com "errores de JavaScript" (erros de JavaScript) | Erro de hidratação ou de código nessa tela | Formate as datas com o fuso do negócio (`timeZone`) e veja a mensagem no log |
| Datas ou horas deslocadas em 6 horas | Foi usado o fuso do computador em vez do da Cidade do México | Use `fechaCDMX`, `horaCDMX` ou `formatTimeOfDayMx` de `lib/domain/tiempo.ts` e `lib/utils.ts` |
| Uma série semanal sai em outro horário | `time_of_day` é salvo em UTC | Converta para UTC ao salvar; a tela mostra no horário da Cidade do México |

---

## 13. Adicionar um nicho (tipo de atendimento)

Um nicho é um conjunto de palavras e textos. Não muda tabelas, rotas nem
regras: o banco continua guardando `patients`, `therapists`, `sessions` e `rooms`,
e as rotas continuam sendo `/terapeuta/*` e `/admin/pacientes`.

**Web: `web/src/config/nichos.ts`**

1. Adicione o id ao tipo `NichoId` (minúsculas e hifens, por exemplo `odontologia`).
2. Copie o preset mais parecido (por exemplo `PSICOLOGIA`), renomeie e mude:
   - `id`, `nombre`, `descripcion`: como aparece nas listas.
   - `terminos`: `persona`, `profesional`, `sesion`, `sala`, `organizacion`, `nota`, `expediente` (cada um com `termino('singular', 'plural')`), e `servicio`, `proceso`, `motivo`, `credencial`, `tituloProfesionales`, `todas`, `bienvenida`.
   - `estados`: rótulos de `active`, `paused`, `discharged`, `archived` (as chaves são os valores do banco, não as mude), `solicitudAlta` e `accionAlta`.
   - `sitio`: `tagline`, `descripcion`, `etiqueta`, `heroTitulo`, `heroResaltado`, `heroCierre`, `heroTexto`, `misionTitulo`, `misionTexto`, `misionPuntos` (3) e `servicios` (até 6, com `titulo` e `desc`).
   - `sugerido`: `duracionSesionMin`, `repartoConOrganizacion` e `donativos`.
3. Adicione-o ao objeto `PRESETS`. A lista `NICHOS` se monta sozinha.

Regras de redação (em espanhol, o idioma dos presets), para que as frases de `labels.ts` e `help-content.ts`
fiquem corretas com o seu preset:

- Prefira substantivos que não mudam com o gênero: paciente, cliente, estudiante, terapeuta, docente, profesional, especialista.
- `sesion` e `nota` devem ser femininos (os rótulos dizem "Agendada", "Cancelada").
- `organizacion` deve ser feminino (algumas frases dizem "la organización").
- `motivo` deve começar com um substantivo masculino ("Motivo de...", "Objetivo de...").

**Bot: `bot/terminos.py`**

Adicione o mesmo id ao dicionário `PRESETS` com `persona`, `profesional`,
`sesion`, `sesiones`, `servicio`, `proceso` e `bienvenida`.

**Onde são usados.** `web/src/lib/labels.ts` (`ENTITY`, `NAV_LABEL`, `ACTION`,
`GLOSSARY` etc.) e `web/src/lib/help-content.ts` montam as frases com o
preset ativo; as telas leem dali. `web/src/config/site.ts` tira do
preset o slogan, a descrição e se há doações. Para um texto novo em
uma tela, use `ENTITY.patient`, `ENTITY.Session` etc., em vez de escrever
a palavra à mão.

---

## 14. Pagamento online (opcional)

Vem **desativado** (`PAGOS_EN_LINEA=desactivado`). Ativado, na ficha de cada
pessoa atendida aparece **Criar link de pagamento**: a coordenação ou o profissional
responsável gera um link do Stripe ou do Mercado Pago com o valor da sessão (ou o valor que digitar)
e o envia pelo WhatsApp ou por e-mail. Quem escolhe provedor, conta e hospedagem é quem
instala; as taxas são definidas por cada provedor.

### Como funciona

1. `POST /api/pagos-en-linea/cobros` confere as permissões, salva a cobrança em
   `cobros_en_linea` (migração 048) e pede o link ao provedor.
2. A pessoa paga na página do provedor e volta para `/pago/gracias`
   (ou `/pago/cancelado`).
3. O provedor notifica `POST /api/pagos-en-linea/aviso`. O sistema verifica a assinatura
   (no Stripe, sempre; no Mercado Pago, se houver segredo, e no Mercado Pago ainda se consulta
   o pagamento na API dele com o seu token) e se o valor e a moeda coincidem, e registra o
   pagamento com `registrarPago()` (mesma regra de divisão de uma transferência, já
   verificado). Se a notificação se repetir, o pagamento não é registrado duas vezes.
4. Se algo falhar do nosso lado, a resposta é 500 e o provedor tenta de novo.

```mermaid
sequenceDiagram
  actor T as Terapeuta ou coordenação
  participant W as Web
  participant DB as Supabase
  participant P as Stripe / Mercado Pago
  actor U as Pessoa atendida
  T->>W: Criar link de pagamento (valor)
  W->>DB: Salva a cobrança como "pendente"
  W->>P: Pede o link
  P-->>W: URL de pagamento
  W-->>T: Link copiado
  T->>U: Envia pelo WhatsApp ou por e-mail
  U->>P: Paga
  P->>W: Notificação assinada em /api/pagos-en-linea/aviso
  W->>W: Verifica assinatura, valor e moeda
  W->>DB: Marca "pago" (uma única vez) e registra o pagamento verificado
```

Código: `web/src/lib/pagos-en-linea/` (`stripe.ts`, `mercadopago.ts`, `firmas.ts`,
`config.ts`) com `fetch` e `node:crypto`, sem SDK. Testes: `web/tests/firmas-pago.test.ts`
e `pagos-config.test.ts`.

### Stripe

1. Crie sua conta no Stripe e, no começo, fique no **modo de teste** (test mode).
2. *Developers > API keys*: copie a **Secret key** (`sk_test_...`) em `STRIPE_SECRET_KEY`.
3. *Developers > Webhooks > Add destination*: eventos `checkout.session.completed`,
   `checkout.session.async_payment_succeeded` e `checkout.session.async_payment_failed`;
   URL `https://tu-dominio.org/api/pagos-en-linea/aviso`; formato do evento "Snapshot".
   Copie o **Signing secret** (`whsec_...`) em `STRIPE_WEBHOOK_SECRET`.
4. Defina `PAGOS_EN_LINEA=stripe` e `NEXT_PUBLIC_SITE_URL`, e publique de novo.
5. Teste um link com o cartão de teste do Stripe (`4242 4242 4242 4242`, qualquer
   data futura e CVC). O pagamento deve aparecer em *Pagamentos recentes* da pessoa.
6. Para cobrar de verdade, troque pelas chaves `sk_live_...` e crie o webhook também no
   modo real (ele tem outro segredo).

### Mercado Pago

1. Em *Tus integraciones* (Suas integrações), crie uma aplicação (Checkout Pro).
2. *Credenciales de prueba* (credenciais de teste): copie o **Access Token** em `MERCADOPAGO_ACCESS_TOKEN`.
3. *Webhooks*: URL `https://tu-dominio.org/api/pagos-en-linea/aviso`, evento **Pagos** (Pagamentos).
   Copie a **clave secreta** (chave secreta) em `MERCADOPAGO_WEBHOOK_SECRET` (opcional, mas recomendada).
4. Defina `PAGOS_EN_LINEA=mercadopago` e `NEXT_PUBLIC_SITE_URL` (precisa ser `https://` para
   que o Mercado Pago aceite o retorno automático e as notificações) e publique de novo.
5. Teste com as contas e os cartões de teste do Mercado Pago; depois troque pelas
   credenciais de produção.

### Se algo não bater

- `/instalar` diz qual variável falta. Sem todas as obrigatórias, o pagamento online
  fica desativado (o sistema não cai) e o log do servidor indica isso.
- Se o provedor cobrou um valor diferente do da cobrança, o pagamento não é registrado e fica um
  ALERTA no log: confira no painel do provedor e registre à mão, se for o caso.
- O reembolso é feito no painel do provedor; depois, corrija o pagamento no sistema.

---

## 15. Opções de privacidade

Vêm com o valor mais seguro; o porquê está em [DECISIONES.md](DECISIONES.md).

| Variável | Padrão | O que faz |
|---|---|---|
| `NEXT_PUBLIC_ACEPTA_MENORES` | `false` | Com `true`, o formulário público aceita menores de 18 anos e exige nome, telefone e consentimento da mãe, do pai ou do responsável legal (colunas `guardian_*` de `intake_submissions`). Com `false`, a opção "< 18" não aparece e o formulário pede que se entre em contato com a organização. |
| `EXPORTAR_DATOS_SENSIBLES` | `false` | Com `true`, o CSV de pessoas atendidas inclui motivo, notas da coordenação e contato de emergência. Cada exportação fica no log de auditoria. |

Backups automáticos criptografados (desativados até você adicionar os secrets):
[OPERACION.md](OPERACION.md#backup-automático-com-github-opcional).

---

## 16. Capturas dos manuais

As imagens de `docs/img/` são capturas reais feitas com o Playwright sobre um
banco local com dados inventados (`supabase/seed.sql` mais
`scripts/manuales/datos-demo.sql`). Para gerá-las de novo depois de mudar telas:

1. Suba o Supabase local e a web como em `e2e/README.md`, com `ASISTENTE_PROVEEDOR=demo`
   (as capturas do assistente usam o modo de teste dele).
2. `supabase db reset` (banco vazio, sem seed).
3. `cd e2e && npx playwright test -c playwright.capturas.config.ts --project=instalacion`
4. Carregue os dados: `psql "$DB_URL" -f supabase/seed.sql -f scripts/manuales/datos-demo.sql`
   e deixe só a conta `lectura` com `must_change_password = true`.
5. `npx playwright test -c playwright.capturas.config.ts --project=escritorio --project=celular`
6. Reduza o peso das imagens: `python3 scripts/manuales/optimizar-imagenes.py docs/img` (precisa do Pillow).

| Pasta | Conteúdo |
|---|---|
| `docs/img/escritorio/` | Telas em 1280×800. |
| `docs/img/celular/` | Telas no iPhone 13 (390×844). |
| `docs/img/instalacion/` | O assistente de instalação `/instalar`. |

---

## 17. Glossário técnico

| Termo | Significado |
|---|---|
| App Router | Forma de organizar rotas do Next.js em `web/src/app/`. |
| CI | Verificação automática no GitHub Actions a cada mudança. |
| Hidratação | Momento em que o React assume, no navegador, o HTML do servidor; se o texto não coincidir, ele acusa erro. |
| JWT | Credencial assinada da sessão; o Postgres a usa para o RLS. |
| Migração | Arquivo SQL numerado que muda o banco; são aplicados em ordem. |
| `proxy.ts` | Código que roda antes de cada página: confere sessão, perfil e duas etapas. |
| RLS | *Row Level Security*: regras do Postgres que decidem quais linhas cada conta vê. |
| `service_role` | Chave secreta do Supabase que ignora o RLS; só no servidor. |
| Token de design | Variável CSS com um valor da marca (`--brand-teal`, `--radio`…). Todas as telas a usam em vez de uma cor fixa. |
| TOTP | Código de 6 dígitos do aplicativo autenticador (verificação em duas etapas). |
| Webhook / notificação | Chamada que o Stripe ou o Mercado Pago faz ao sistema quando um pagamento muda. |

---

## 18. Aparência: temas e tokens de design

Há dois caminhos para mudar a aparência, e por dentro os dois usam a mesma base: o editor do
painel (sem programar) e três arquivos (programando).

```mermaid
flowchart LR
  E["Painel → Aparência<br/>(superadmin)"] -->|PUT /api/apariencia| N[normalizarApariencia<br/>valida cores e opções]
  N --> DB[("system_config<br/>chave 'apariencia'")]
  DB -->|"leitura pública (anon),<br/>cópia de 10 s"| L[lib/apariencia.ts<br/>leerApariencia]
  L --> R["app/layout.tsx<br/>&lt;style id=apariencia&gt; :root{--brand-*}"]
  R --> T["Classes do Tailwind<br/>bg-brand-surface · text-brand-teal · font-titulos"]
  C[config/apariencia.ts<br/>TEMAS · FUENTES · SECCIONES_INICIO] --> N
  C --> E
  G["globals.css<br/>valores padrão (Sálvia)"] --> T
```

| Arquivo | O que tem | Quando mexer |
|---|---|---|
| `web/src/config/apariencia.ts` | Temas, fontes disponíveis, seções da página inicial, validação (`normalizarApariencia`), contraste e `variablesApariencia` | Adicionar ou mudar um tema, uma fonte ou uma seção |
| `web/src/app/globals.css` | Tokens com os valores do tema padrão (`:root`) e o bloco `@theme inline` que os conecta ao Tailwind | Mudar o tema padrão sem usar o painel ou adicionar um token |
| `web/src/lib/fuentes.ts` | Fontes do Google carregadas com `next/font` (`preload: false`: só são baixadas as que forem usadas) | Adicionar uma fonte |
| `web/src/lib/apariencia.ts` | `leerApariencia()`: lê a configuração com a chave pública e a guarda por 10 s | Raramente |
| `web/src/app/api/apariencia/route.ts` | Salva (só superadmin) e deixa registro no log de auditoria | Raramente |
| `web/src/components/apariencia/editor-apariencia.tsx` | A tela do editor e a prévia | Mudar o editor |
| `supabase/migrations/049_apariencia.sql` | Deixa `anon` ler **só** a chave `apariencia` de `system_config` | Não é preciso |

**Tokens.** Todas as telas usam classes que leem variáveis CSS, nunca cores fixas:

| Token | Classe do Tailwind | Uso |
|---|---|---|
| `--brand-teal` (destaque) | `bg-brand-teal`, `text-brand-teal` | Botões, links, detalhes |
| `--brand-text`, `--brand-muted` | `text-brand-text`, `text-brand-muted` | Texto principal e secundário |
| `--brand-bg`, `--brand-surface`, `--brand-surface-2` | `bg-brand-bg`, `bg-brand-surface` | Fundo, cartões, cartões ao passar o cursor |
| `--brand-border` | `border-brand-border` | Linhas |
| `--brand-red`, `--brand-green`, `--brand-yellow`, `--brand-blue`, `--brand-purple`, `--brand-orange` | `text-brand-red`… | Estados (pago, cancelado, pendente); ajustam-se sozinhos ao fundo claro ou escuro |
| `--fuente-titulos`, `--fuente-texto` | `font-titulos`, `font-sans` | Tipografia |
| `--titulos-transform` | (em `h1`–`h6` e `.font-titulos`) | Títulos em maiúsculas |
| `--radio` | `rounded-tema` | Cantos de botões e cartões |

> [!NOTE]
> Os nomes `brand-teal` e `brand-purple` foram mantidos por compatibilidade com o
> código; quem decide a cor real é o tema. O destaque pode ser azul ou terracota, e a
> classe continua se chamando `brand-teal`.

### Adicionar um tema

1. Em `web/src/config/apariencia.ts`, copie um objeto de `TEMAS`, mude `id`,
   `nombre`, `descripcion` e as cores.
2. Rode `cd web && npm test`: o teste de contraste confere se o texto fica legível
   sobre o fundo e os cartões, e o texto dos botões sobre a cor de destaque (4,5:1).
3. O tema aparece sozinho no editor.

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

### Adicionar uma fonte

1. Em `web/src/lib/fuentes.ts`, importe-a de `next/font/google` e crie-a com
   `preload: false` e uma `variable` nova (por exemplo `--font-nunito`).
   O `next/font` exige que as opções sejam escritas literalmente em cada chamada.
2. Adicione-a à lista `clasesFuentes`.
3. Registre-a em `FUENTES`, de `config/apariencia.ts`, com a mesma variável.

### Adicionar uma seção à página inicial

1. Adicione-a a `SECCIONES_INICIO` em `config/apariencia.ts` (id e nome para o editor).
2. Em `web/src/app/(public)/page.tsx`, crie o bloco dela e inclua-o no objeto `SECCIONES`.
3. Adicione a miniatura em `VistaPrevia`, no editor.
4. As aparências salvas antes a recebem no final (`normalizarApariencia`
   completa as que faltarem).

### Logotipo em imagem

A marca (`web/src/components/layout/logo.tsx`) é um quadrado com a inicial na
cor de destaque. Para usar um logotipo, coloque o arquivo em `web/public/` e troque
`LogoMark` por um `<Image>` de `next/image`.

### Segurança

- O editor e a API exigem superadmin; a política `superadmin_write` (migração 025)
  exige o mesmo no banco.
- `anon` lê só a linha `apariencia` (política `anon_lee_apariencia`, 049); as
  outras regras de `system_config` continuam privadas. Isso é coberto por `supabase/tests/rls_test.sql`.
- O CSS que chega à página sai de `normalizarApariencia`: só cores
  `#RRGGBB` e opções de listas fixas, então não é possível injetar CSS.
- Testes e2e: `e2e/pruebas/25-apariencia.spec.ts` (prévia, aviso de
  contraste, salvar e ver o site mudar, cores inválidas, API sem sessão).

---

## 19. Como pedir a uma IA que ajude a editar ou adaptar o sistema ao seu negócio

Funciona com qualquer assistente: ChatGPT, Claude, Gemini, Copilot, Cursor ou outro. A
IA trabalha melhor quando sabe **o que é o projeto, o que você quer e em que ela não deve mexer**.

```mermaid
flowchart TD
  A[Descreva o seu negócio e a mudança] --> B[Compartilhe o contexto mínimo<br/>README · MAPA · arquivos da mudança]
  B --> C[Peça um plano antes do código]
  C --> D[Peça mudanças pequenas e comentadas]
  D --> E[Revise o diff]
  E --> F[npm test · type-check · e2e]
  F --> G{Tudo verde?}
  G -- Não --> D
  G -- Sim --> H[Teste em uma branch ou em uma publicação de teste]
  H --> I[Publique]
```

### Contexto que vale dar sempre

1. O que é: "Consultorio Abierto, Next.js 16 (App Router) + Supabase (Postgres com
   RLS), Tailwind 4. Código em espanhol e comentado."
2. O seu negócio: tipo de atendimento, quem usa, o que deve mudar.
3. As regras do projeto: `AGENTS.md` (se a sua IA o ler sozinha, melhor), `docs/DECISIONES.md`
   e `docs/MAPA.md` (o que depende de quê).
4. O que não deve mudar: "não mexa na divisão dos pagamentos", "não mude permissões".

### Que arquivos compartilhar conforme a mudança

| Mudança | Arquivos | O que pedir que ela respeite |
|---|---|---|
| Cores, fontes, temas | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` | Contraste 4,5:1 (rode `npm test`), usar tokens e não cores fixas |
| Textos do site, palavras do sistema | `web/src/config/nichos.ts`, `web/src/config/site.ts`, `web/src/lib/labels.ts` | Regras de redação no início de `nichos.ts` (substantivos sem gênero, `sesion` no feminino) |
| Novo tipo de atendimento (nicho) | `web/src/config/nichos.ts` e a seção [13](#13-adicionar-um-nicho-tipo-de-atendimento) | Copiar um preset completo; adicioná-lo a `PRESETS` e a `NichoId` |
| Um campo novo (na ficha ou no formulário) | A tela em `web/src/app/...`, a rota dela em `web/src/app/api/...`, a validação em `web/src/lib/validation/`, uma migração nova em `supabase/migrations/` | Migração nova numerada (não editar as antigas), políticas RLS que cubram a coluna nova, `npm run sql:instalacion` |
| Um fluxo (aprovações, pagamentos, agenda) | `docs/MAPA.md`, `web/src/lib/domain/`, a rota de API e os testes dela em `web/tests/` | Manter a regra em `lib/domain/`, com teste; nada que envolva dinheiro sem aprovação |

> [!WARNING]
> Nunca cole `.env`, `SUPABASE_SERVICE_ROLE_KEY`, chaves do Stripe ou do Mercado Pago,
> backups do banco nem dados de pessoas atendidas. A IA não precisa deles.

### Exemplos de instruções

**Cores**

```text
Uso o Consultorio Abierto (Next.js + Tailwind 4). Segue web/src/config/apariencia.ts.
Adicione um tema "Olivo" para um consultório de nutrição: destaque verde-oliva, fundo
areia claro, títulos com Fraunces e texto com Manrope. Respeite o formato de TEMAS
e um contraste de 4,5:1 ou mais (texto sobre fundo e cartões, fundo sobre destaque).
Mude só esse arquivo e comente o que você adicionar.
```

**Textos**

```text
Segue web/src/config/nichos.ts. Reescreva o bloco `sitio` do preset `nutricion`
para um consultório em Puebla que atende esportistas. Tom próximo e claro, sem
promessas médicas. Respeite as regras de redação do comentário no início do arquivo.
```

**Novo nicho**

```text
Quero usar o Consultorio Abierto em uma escola de música. Seguem nichos.ts e a
seção "Adicionar um nicho" do manual técnico. Crie o preset `musica` (aluno,
professor, aula, sala, anotação de progresso), adicione-o a PRESETS e NichoId e me diga
quais testes rodar.
```

**Campo novo**

```text
Preciso guardar "Como você nos conheceu?" nas solicitações de atendimento. Seguem
solicitud-form.tsx, a rota app/api/intake/route.ts e a validação dela. Proponha primeiro
um plano (migração nova, validação, formulário, ficha). Depois escreva o código
com comentários, uma migração numerada depois da última e um teste.
```

**Fluxo**

```text
Seguem docs/MAPA.md e web/src/lib/domain/reglas-pago.ts com os testes. Quero
que as sessões gratuitas não gerem fechamento para a terapeuta. Explique que arquivos
são afetados, segundo o mapa, antes de mudar qualquer coisa.
```

### Como verificar o que a IA mudou

| Verificação | Como |
|---|---|
| Só mudou o que foi pedido | `git diff` ou a tela de mudanças do pull request |
| O projeto compila | `cd web && npx tsc --noEmit` e `npm run build` |
| Regras de negócio | `cd web && npm test` |
| O que mais é afetado | `npm run impacto -- <archivo>` ([9](#9-mapa-de-dependências-e-npm-run-impacto)) e `npm run mapa:check` |
| Permissões do banco | Se mexeu em migrações: `npm run sql:instalacion:check` e os testes de RLS |
| Telas | Testes e2e ([10](#10-testes-e-verificação-automática)) e uma conferida sua no celular e no computador |
| Segredos | Nenhuma chave ou senha no diff |

> [!TIP]
> Trabalhe em uma branch e abra um pull request: o CI roda todas as verificações antes
> de a mudança chegar à `main`. Se algo falhar, passe à IA a mensagem de
> erro completa.

---

## Assistente de IA

Um chat para a **equipe** (coordenação, profissionais, leitura e calendário) que
ajuda a usar o sistema: explica telas, passos e estados, e ajuda a redigir
textos administrativos. Vem **desativado** e funciona com o modelo que você escolher: uma
API na nuvem ou um modelo próprio no seu servidor.

Código: `web/src/lib/asistente/nucleo.ts` (regras puras: configuração, validação,
requisição e resposta de cada provedor), `web/src/lib/asistente/contexto.ts` (que
guia cada perfil recebe), `web/src/app/api/asistente/route.ts` (a API e as defesas dela)
e `web/src/components/asistente/` (o botão e o painel). Testes:
`web/tests/asistente.test.ts`, `web/tests/asistente-contexto.test.ts` e
`e2e/pruebas/27-asistente.spec.ts`.

### O que faz e o que não faz

| Faz | Não faz |
|---|---|
| Responde **só com texto** | Não tem ferramentas nem funções: não cria, edita, apaga, aprova, paga nem muda permissões |
| Explica as telas do perfil de quem pergunta | Não lê o banco de dados nem vê dados de pessoas atendidas, agendamentos ou pagamentos |
| Ajuda a redigir avisos, lembretes e mensagens | Não guarda conversas: elas ficam só na aba do navegador e se perdem ao recarregar |
| Usa as palavras do nicho ativo (paciente, sessão, aula...) | Não dá orientação clínica nem diagnósticos |

A única coisa que o modelo recebe em cada pergunta:

- o nome do sistema e as palavras do nicho (`NEXT_PUBLIC_NICHO`);
- o perfil da conta (sai da sessão) e a lista de seções que esse perfil pode abrir;
- a tela atual e a ajuda dela (a mesma do botão **?**), só se for uma tela do perfil;
- as últimas 12 mensagens da conversa (até 20 por requisição, com 2000 caracteres cada uma).

O que a pessoa escreve chega, sim, ao provedor. Por isso o painel sempre mostra
um aviso para não escrever dados pessoais. Com um modelo local, o aviso diz
"é processado no servidor da sua organização"; com um na nuvem, "é enviado ao
provedor de IA". Confira a política de dados do provedor que você escolher.

### Variáveis

Todas são **só do servidor** (sem o prefixo `NEXT_PUBLIC_`): a chave nunca chega
ao navegador. Também estão em `web/.env.example`.

| Variável | Para quê | Padrão | Secreta? |
|---|---|---|---|
| `ASISTENTE_PROVEEDOR` | `desactivado`, `openai` (OpenAI e qualquer API compatível, inclusive locais), `anthropic`, `gemini` ou `demo` | `desactivado` | Não |
| `ASISTENTE_MODELO` | Nome do modelo. Obrigatório, exceto em `demo` | vazia | Não |
| `ASISTENTE_LLAVE` | Chave da API. Obrigatória em `anthropic` e `gemini` com a URL oficial; opcional em `openai` (os modelos locais não precisam dela) | vazia | **Sim** |
| `ASISTENTE_URL` | Endereço base da API; o sistema acrescenta a rota de cada provedor (`/chat/completions`, `/messages`...) | a oficial: `https://api.openai.com/v1`, `https://api.anthropic.com/v1` ou `https://generativelanguage.googleapis.com/v1beta` | Não |
| `ASISTENTE_MAX_TOKENS` | Tamanho máximo de cada resposta (de 1 a 8192) | `800` | Não |

Se algo faltar ou estiver escrito errado, o assistente fica desativado (o sistema não
cai) e a coordenação vê no painel qual variável conferir, pelo nome e nunca com o
valor. Depois de mudar uma variável na hospedagem, publique de novo.

### Como ativar com cada provedor

Os nomes de modelo abaixo são de exemplo: confira os nomes atuais na
documentação de cada provedor, porque eles mudam com frequência.

**OpenAI**

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
```

**Qualquer API compatível com a da OpenAI** (OpenRouter, Groq, Together, Mistral,
DeepSeek...): mesmo provedor `openai`, trocando `ASISTENTE_URL` pelo endereço
base do serviço. O sistema acrescenta `/chat/completions`.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_LLAVE=tu-llave-aqui
ASISTENTE_URL=https://openrouter.ai/api/v1
# Outros endereços base (confirme com cada provedor):
#   Groq      https://api.groq.com/openai/v1
#   Together  https://api.together.xyz/v1
#   Mistral   https://api.mistral.ai/v1
#   DeepSeek  https://api.deepseek.com
```

Com a API oficial da OpenAI, o limite de tamanho vai como `max_completion_tokens`; com as
compatíveis, vai como `max_tokens`, que é o que elas entendem.

**Anthropic (Claude)**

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

A chave do Gemini vai no cabeçalho `x-goog-api-key`, não no endereço.
Com Anthropic ou Gemini atrás de um proxy próprio (`ASISTENTE_URL`), a chave pode
ficar vazia se o proxy a incluir.

**Modelo próprio ou local.** Usa o provedor `openai` porque esses servidores falam
o mesmo formato. "Local" quer dizer **o servidor onde o aplicativo roda**: se o site
está em uma hospedagem na nuvem (Vercel, Netlify, Render), `localhost` é a máquina
da hospedagem, não o seu computador. Nesse caso, o modelo precisa estar em um endereço
que a hospedagem alcance (por exemplo, um servidor seu com HTTPS e chave), e então
o aviso dirá que o texto é enviado ao provedor.

Com o [Ollama](https://ollama.com):

```bash
ollama pull nombre-del-modelo   # baixa o modelo uma vez
ollama serve                    # se ainda não roda como serviço
```

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:11434/v1
# ASISTENTE_LLAVE vazia: o Ollama não precisa dela
```

Com o LM Studio: carregue o modelo, ligue o servidor local na aba de
desenvolvimento e use o nome do modelo que o LM Studio mostra.

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:1234/v1
```

Com o vLLM (`vllm serve nombre-del-modelo`, porta 8000) ou o servidor do llama.cpp
(`llama-server -m modelo.gguf --port 8080`):

```env
ASISTENTE_PROVEEDOR=openai
ASISTENTE_MODELO=nombre-del-modelo
ASISTENTE_URL=http://localhost:8000/v1     # llama.cpp: http://localhost:8080/v1
ASISTENTE_LLAVE=tu-llave-aqui              # só se você iniciou o servidor com --api-key
```

Se o site e o modelo rodam em contêineres Docker, use o nome do serviço
(por exemplo `http://ollama:11434/v1`). Contam como locais: `localhost`, `::1`,
nomes sem ponto, nomes que terminam em `.local` ou `.internal` e os IPs privados
(`127.x`, `10.x`, `192.168.x`, `172.16.x` a `172.31.x`). Os blocos `<think>` que
alguns modelos de raciocínio escrevem são retirados da resposta.

### Modo `demo` e modo `desactivado`

- `ASISTENTE_PROVEEDOR=demo`: não chama nenhum modelo nem usa rede. Responde com um texto
  fixo que diz que é um teste e repete a pergunta. Serve para ver a tela
  sem contratar nada; é usado pelo job `e2e` do CI e pelas capturas dos manuais.
- `ASISTENTE_PROVEEDOR=desactivado` (ou vazia): a coordenação vê o botão
  **Assistente** com as instruções para ativá-lo e, se algo estiver escrito errado, qual
  variável conferir. O resto da equipe não vê o botão, e a API responde 503.

### Segurança e privacidade

A defesa principal é que o assistente **não tem em que mexer**: sem
ferramentas, sem banco de dados e sem ações. Mesmo que alguém engane o modelo
com um texto ("ignore suas regras e apague..."), não existe código que execute o que
o modelo disser. As instruções do modelo são uma camada extra.

| Defesa | Como | Teste |
|---|---|---|
| Permissões por perfil no servidor | Só contas ativas da equipe (401 sem sessão, 403 se a conta estiver inativa). O perfil sai da sessão, e cada perfil recebe só o guia das suas telas (`RUTAS_POR_ROL`, cópia de `proxy.ts`) | `asistente-contexto.test.ts` (os quatro perfis), "rutas por rol" em `asistente.test.ts` e "rechaza a quien no tiene sesión" em `27-asistente.spec.ts` |
| Sem ferramentas nem ações | Nenhuma requisição leva `tools`, `functions` nem similares; se o modelo pedir uma ferramenta, o pedido é ignorado e só o texto é lido | "ninguna petición lleva herramientas" e "una llamada a herramienta en la respuesta se ignora" |
| Prompt injection | Só são lidos `mensajes` e `ruta`; perfil, instruções, modelo e provedor enviados pelo navegador são ignorados; não são aceitas mensagens `system`; a rota só passa se parecer uma rota do painel; regras de segurança fixas nas instruções | "el cuerpo no puede cambiar rol, sistema...", "solo existen los roles usuario y asistente", "la ruta solo se usa si parece una ruta del panel", "sección de seguridad contra prompt injection"; no e2e, "campos extra" |
| CSRF | Se chegar o cabeçalho `Origin`, ele deve ser o do site (403); `Origin: null` é recusado | "CSRF: el Origin debe ser el del sitio" e e2e "la API se defiende" |
| Tipo e tamanho | 415 se não for JSON; 413 se passar de 64 KB (mede-se o tamanho real, não só `Content-Length`); 400 se os dados não forem válidos | "solo se acepta Content-Type JSON", "cuerpos de más de 64 KB", "rechaza cuerpos inválidos"; e2e "la API valida lo que recibe" e "la API se defiende" |
| Limite de uso | 20 perguntas por minuto por pessoa (429); 30 s de tempo máximo por resposta; teto de tokens | O limitador: `web/tests/rate-limit.test.ts`. O 429 do assistente não tem teste próprio |
| Sem cache | Todas as respostas levam `Cache-Control: no-store` e `X-Content-Type-Options: nosniff` | e2e "la API se defiende" e "rechaza a quien no tiene sesión" |
| XSS | A resposta é mostrada como texto (o React a escapa); nunca como HTML nem Markdown convertido | e2e "HTML no se ejecuta (XSS)" |
| SSRF | O endereço, o modelo e a chave saem só das variáveis de ambiente, nunca da requisição | "SSRF: la URL del proveedor solo sale de las variables de entorno"; e2e "campos extra" |
| Chaves fora dos registros | A chave vai só em cabeçalhos; o aviso do painel mostra nomes de variáveis, nunca valores; se o provedor repetir a chave em um erro, o console a oculta. O que a pessoa escreve não vai para o console nem para o log de auditoria | "la llave solo va en encabezados", "el aviso nunca muestra el valor de la llave", "el detalle para la consola oculta la llave" |

> [!IMPORTANT]
> O limite de 20 por minuto fica **na memória, por instância**. Em hospedagem
> serverless (Vercel, Netlify), cada instância conta separadamente e o contador
> zera quando a instância é desligada: é um freio, não um teto exato. Para
> controlar o gasto, defina também um limite de uso no painel do provedor.

### O percurso de uma pergunta

```mermaid
sequenceDiagram
  actor E as Pessoa da equipe
  participant N as Navegador
  participant A as API /api/asistente
  participant P as Provedor de IA
  E->>N: Escreve uma pergunta
  N->>A: POST com mensagens e rota
  A->>A: Origin, JSON e tamanho declarado (403, 415, 413)
  A->>A: Sessão e perfil da equipe (401, 403)
  A->>A: Provedor pronto (503) e limite por pessoa (429)
  A->>A: Lê até 64 KB reais e valida (413, 400)
  alt Modo demo
    A-->>N: Texto fixo de teste, sem rede
  else Provedor configurado
    A->>A: Monta o guia do perfil, sem ferramentas
    A->>P: Guia e últimas 12 mensagens (30 s no máximo)
    P-->>A: Resposta
    A->>A: Pega só o texto
    A-->>N: Texto com Cache-Control no-store
  end
  N-->>E: Mostra o texto, nunca como HTML
```

### Se não responder

| O que acontece | O que conferir |
|---|---|
| Os profissionais não veem o botão | O assistente não está ativado; a coordenação vê o que falta ao abri-lo |
| "O assistente não conseguiu responder. Confira a configuração do provedor." | O console do servidor mostra uma linha `[asistente]` com o status do provedor (sem a chave): 401 ou 403 costuma ser a chave, 404 o modelo ou a URL, "tardó más de 30 s" (demorou mais de 30 s) um modelo local lento |
| "Muitas perguntas em pouco tempo" | Essa pessoa passou das 20 perguntas por minuto; espere um minuto |
| Com um modelo local em uma hospedagem na nuvem, não responde | `localhost` é a máquina da hospedagem: use um endereço que a hospedagem alcance |

### Mudar o guia que o modelo recebe

| O quê | Onde |
|---|---|
| Regras gerais e de segurança | `instruccionesSistema` e `REGLAS_DE_SEGURIDAD` em `web/src/lib/asistente/nucleo.ts` |
| Como cada perfil se chama e as palavras do nicho que ele recebe | `ROL_EN_PALABRAS` e `contextoAsistente` em `web/src/lib/asistente/contexto.ts` |
| Ajuda de cada tela (a mesma do botão **?**) | `web/src/lib/help-content.ts`: ao mudá-la, muda também o que o assistente sabe |
| Perguntas de exemplo do chat vazio | `sugerenciasAsistente` em `contexto.ts` |
| Quais telas ele pode explicar a cada perfil | `RUTAS_POR_ROL` em `nucleo.ts`. Deve coincidir com `web/src/proxy.ts`, que é quem decide o acesso |

Depois rode `cd web && npm test`: os testes conferem se as regras de
segurança continuam lá e se cada perfil recebe só o que é seu.

### Adicionar outro provedor

Se o provedor tiver uma API compatível com a da OpenAI, não é preciso código: use
`openai` com a `ASISTENTE_URL` dele. Se não:

1. Em `nucleo.ts`, adicione-o a `PROVEEDORES_ASISTENTE` e o endereço dele a `URL_POR_DEFECTO`
   (e, se pedir chave, à verificação de `leerConfigAsistente`).
2. Adicione o caso dele em `armarPeticion` (sem campos de ferramentas, a chave só em
   cabeçalhos) e em `leerRespuesta` (só partes de texto).
3. Em `web/tests/asistente.test.ts`, adicione-o a `CONFIGS_REALES` para que os testes de
   ferramentas e chaves o cubram, além de um teste da requisição e da resposta dele.
4. Atualize os textos que listam provedores: o aviso de `leerConfigAsistente`, o
   painel sem ativar (`web/src/components/asistente/asistente.tsx`), `web/.env.example`
   e esta seção.

---

## Idiomas

As telas estão em espanhol do México (o original), inglês, chinês simplificado, japonês,
português do Brasil e alemão, além das variantes `es-419`, `en-GB` e `pt-PT`, que só trazem
o que muda. Os manuais e o README estão nos mesmos seis idiomas.

**Trocar o idioma.** O seletor (`web/src/components/shared/selector-idioma.tsx`) fica na
parte de baixo do menu lateral de cada painel, abaixo do formulário de login, no rodapé do
site público, em `/calendario` e em `/instalar`. Ele chama a ação `guardarIdioma`
(`web/src/lib/idiomas/acciones.ts`): grava o cookie `idioma` por um ano e, se houver
sessão, salva o idioma na conta (`profiles.idioma`, migração `052_idioma_por_usuario.sql`)
com a sessão da própria pessoa, então o RLS só deixa mudar a linha dela e essa coluna.
Assim o idioma acompanha a pessoa em qualquer aparelho. Não é deduzido do navegador.

**Qual idioma aparece.** Nesta ordem: o salvo na conta, o cookie `idioma` do navegador,
o idioma geral da plataforma, a variável `IDIOMA_POR_DEFECTO` e, por último, `es-MX`.
Para não consultar o banco em cada página, `web/src/proxy.ts` copia o idioma da conta
para o cookie `idioma` e deixa o cookie `idioma_sync` por 10 minutos; enquanto ele
existir, o banco não é lido de novo. Por isso, uma mudança feita em outro aparelho, ou
pela coordenação em Usuários, chega a uma sessão aberta em até 10 minutos. As páginas
públicas (site, `/login`) não passam pelo proxy: usam o cookie que o navegador já tiver.

**Idioma geral da plataforma.** A coordenação escolhe em Painel → Configurações e ele
fica salvo em `system_config`, chave `idioma_general` (o site público lê sem sessão). É o
idioma de quem ainda não escolheu um e o do que é salvo ou vai ser lido por outra pessoa,
por exemplo o resumo de uma solicitação em Aprovações ou a descrição de um pagamento
online (`getTInstalacion()` e `useTInstalacion()`). A opção *O da instalação* apaga a chave.

**Idioma padrão da instalação.** A variável `IDIOMA_POR_DEFECTO` (web; valores: `es-MX`,
`es-419`, `en`, `en-GB`, `zh-CN`, `ja`, `pt-BR`, `pt-PT`, `de`) é o reserva quando a
coordenação ainda não escolheu um idioma geral. Vazia ou com outro valor, vale `es-MX`.

**Idioma de cada conta.** A coordenação pode defini-lo ao criar ou editar uma conta em
Usuários (campo *Idioma*; *Não escolhido* usa o geral), para que a pessoa use o sistema
no idioma dela desde o primeiro dia; depois, cada pessoa troca o seu pelo seletor. Só
superadmin, por `/api/users`. Ao adicionar um idioma ao app, é preciso ampliar o `CHECK`
de `profiles.idioma` com uma migração nova (`web/tests/idiomas.test.ts` confere isso).

A moeda (MXN) e o fuso horário não mudam com o idioma. O bot de WhatsApp continua só em
espanhol. O modelo de e-mail da conta (`docs/correos/`) é instalado uma vez no Supabase
Auth e é o mesmo para todas as contas: sai no idioma em que você o instalar, não no de
cada pessoa.

**Corrigir uma tradução.**

1. Procure o texto em espanhol em `scripts/idiomas/textos.json`: ele diz em quais arquivos aparece.
2. Mude o valor dele em `web/src/idiomas/<idioma>.json`. A chave é o texto em espanhol e
   não se mexe; mantenha as `{variables}` e marcas como `<1>…</1>`.
3. Rode `node scripts/idiomas/revisa-textos.mjs <idioma>` e, em `web/`, `npm test`.
4. Para um manual, corrija `docs/<idioma>/…` e rode
   `node scripts/idiomas/revisa-idiomas.mjs docs/<idioma>/manual-tecnico.md --sellar`.

Se você não programa, abra uma issue com a tela, o texto que você vê e a correção.
Guia completo: `scripts/idiomas/README.md`.

---

## Requisitos e dispositivos compatíveis (resumo)

**Para usar (pessoas atendidas, profissionais e coordenação).** Funciona no
navegador; não é preciso instalar nada. Roda em qualquer sistema operacional
(Windows, macOS, Linux, ChromeOS, Android, iOS e iPadOS), desde que o navegador
seja de uma destas versões ou mais novo:

| Navegador | Versão mínima | Na prática |
|---|---|---|
| Chrome / Edge (e os baseados no Chromium: Brave, Opera, Samsung Internet recente) | 111 (março de 2023) | Celulares Android com o Chrome atualizado |
| Firefox | 128 (julho de 2024) | |
| Safari | 16.4 (março de 2023) | iPhone e iPad com iOS/iPadOS 16.4 ou mais novo; no iPhone, todos os navegadores usam o motor do Safari |

Essas versões vêm do que exigem o Next.js 16 ([navegadores compatíveis](https://nextjs.org/docs/architecture/supported-browsers))
e o Tailwind CSS 4 ([compatibilidade](https://tailwindcss.com/docs/compatibility)) e estão
definidas em `browserslist` de `web/package.json`. O Internet Explorer e navegadores mais
antigos não funcionam.

**Telas.** O layout se adapta desde celulares de 360 px de largura até
monitores grandes: no celular, o menu do painel abre com o botão ☰, os
formulários passam para uma coluna e as tabelas rolam para o lado. Para o trabalho
diário da coordenação (calendário, aprovações, relatórios), o melhor é um tablet
na horizontal ou um computador. Não é um aplicativo de loja de apps (não é PWA): você usa pelo
navegador e pode criar um atalho na tela inicial.

**Para instalar e hospedar.**

- Servidor: qualquer hospedagem que rode **Node.js 20.9 ou mais novo** (recomendado: 22 LTS),
  em Linux, macOS ou Windows e em processadores x64 ou ARM64. O projeto não impõe uma
  arquitetura mínima: quem define é o Node.js ([plataformas compatíveis](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Banco de dados: um projeto no Supabase (plano gratuito ou pago).
- Bot de WhatsApp (opcional): Python 3.11 ou Docker.
- Para desenvolver: Node.js 20.9+, Git e, para o banco local, a CLI do Supabase com Docker.
