<!-- fuente: README.md 6e6411b19319 -->
# Consultorio Abierto

[Español](README.md) · [English](README.en.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **Português** · [Deutsch](README.de.md)

> O aplicativo e os manuais já estão em português; só as capturas de tela continuam em espanhol. Escolha o idioma no seletor no fim do menu lateral ou da página. Com a sessão iniciada, ele fica salvo na sua conta; a coordenação escolhe o idioma geral da plataforma em Configurações e pode definir o de cada conta em Usuários. Se alguma frase soar estranha, abra uma issue com a correção.

![Um consultório com duas poltronas, ao lado do calendário semanal da coordenação com dados de exemplo](docs/img/portada.png)

**O sistema completo para quem trabalha com horário marcado.** Site público com
solicitação de atendimento, agenda compartilhada, prontuários, pagamentos divididos
entre a organização e cada profissional, aprovações, documentos e um bot de WhatsApp
opcional. Dá para instalar sem programar, ele se adapta ao seu tipo de atendimento e
o pagamento online é opcional. O nome quer dizer "consultório aberto".

> **Em 30 segundos.** O que é: agenda, prontuários, pagamentos e aprovações para quem atende
> com horário marcado, com assistente de IA interno opcional. Para quem: organizações e profissionais
> independentes (psicologia, nutrição, aulas particulares, coaching...). Como se instala: você cria um
> projeto grátis no Supabase, cola um arquivo SQL e publica `web/` na sua hospedagem
> ([Instalar](#instalar)). Você programa ou é um agente de IA? Comece pelo [AGENTS.md](AGENTS.md)
> (ou pelo [llms.txt](llms.txt)).

| Coordenação: calendário da semana | Profissional: ficha de uma pessoa atendida |
|---|---|
| ![Calendário da coordenação](docs/img/escritorio/admin-calendario.png) | ![Ficha de uma pessoa](docs/img/escritorio/terapeuta-ficha.png) |

> Um projeto de código aberto da [Strivark](https://strivark.com), feito por
> [Azahid García](https://github.com/AzahidGarcia) (licença MIT). As capturas são reais e usam dados
> de exemplo com nomes inventados, no modo psicologia comunitária.

**Índice:** [Para quem é](#para-quem-é) · [O que inclui](#o-que-inclui) ·
[Galeria](#galeria) · [Aparência](#a-aparência-da-sua-marca) · [Assistente de IA](#assistente-de-ia-opcional) ·
[Com ajuda de uma IA](#como-adaptar-com-a-ajuda-de-uma-ia) ·
[Como funciona](#como-funciona-em-um-minuto) ·
[Tipos de atendimento](#tipos-de-atendimento-nichos) · [Instalar sem programar](#sem-programar-empreendedor-ou-organização) ·
[Para programadores](#para-programadores) · [Requisitos](#requisitos-e-dispositivos-compatíveis) ·
[Manuais](#manuais) · [Licença](#licença)

---

## Para quem é

| Se você é… | Serve para… |
|---|---|
| Organização ou associação com várias terapeutas | Ter uma agenda comum, valores por pessoa (inclusive sociais ou gratuitos) e a divisão de cada pagamento. |
| Consultório particular de psicologia, nutrição ou fisioterapia | Reunir prontuários, consultas, pagamentos e lembretes em um só lugar. |
| Escola de aulas particulares ou coaching | Organizar aulas ou sessões com professores, salas e cobrança por aluno. |
| Programador ou agência | Partir de uma base testada, com permissões por perfil, e acrescentar o que faltar. |

**O que o diferencia:** valores por pessoa e divisão automática de cada pagamento
entre a organização e quem atende; tudo o que mexe na agenda ou no dinheiro é
**solicitado** por uma profissional e **aprovado** pela coordenação.

---

## O que inclui

| Para o público | Para profissionais | Para a coordenação |
|---|---|---|
| Site com equipe, eventos e como marcar horário | Dashboard com as pendências do dia | Dashboard da semana |
| Formulário de solicitação de atendimento | Minha agenda e confirmação de presença | Calendário com conflitos de sala e de profissional |
| Link de pagamento online (opcional) | Fichas com anotações clínicas | Pessoas atendidas, profissionais e espaços |
| Bot de WhatsApp (opcional) | Solicitações de mudança à coordenação | Aprovações e novos ingressos |
| Aviso de privacidade com os seus dados | Meus pagamentos e estatísticas | Pagamentos, fechamento semanal, relatórios e exportação em CSV |
| | Documentos e assinatura de PDFs | Lembretes, parâmetros e contas do sistema |
| | | Editor de aparência: cores, fontes e seções da página inicial |
| | Assistente de IA do painel (opcional) | Assistente de IA do painel (opcional) |

E mais: verificação em duas etapas, quatro tipos de conta com permissões diferentes,
instalação guiada em `/instalar` e testes de ponta a ponta no Chromium, no Firefox e no
Safari, em celular, tablet e desktop ([testes](e2e/README.md)). Funciona em qualquer
sistema operacional com um navegador atual ([requisitos](#requisitos-e-dispositivos-compatíveis)).

---

## Galeria

**Coordenação**

| Dashboard | Aprovações (*Aprobaciones*) | Pagamentos (*Pagos*) |
|---|---|---|
| ![Dashboard da coordenação](docs/img/escritorio/admin-dashboard.png) | ![Aprovações](docs/img/escritorio/admin-aprobaciones.png) | ![Pagamentos](docs/img/escritorio/admin-pagos.png) |

**Profissionais**

| Dashboard | Confirmar hoje (*Confirmar hoy*) | Minhas solicitações (*Mis solicitudes*) |
|---|---|---|
| ![Dashboard da terapeuta](docs/img/escritorio/terapeuta-dashboard.png) | ![Confirmar presença](docs/img/escritorio/terapeuta-confirmar.png) | ![Minhas solicitações](docs/img/escritorio/terapeuta-mis-solicitudes.png) |

**Site público e celular**

| Página inicial | Solicitação de atendimento | Agenda no celular | Ficha no celular |
|---|---|---|---|
| <img src="docs/img/celular/publico-inicio.png" width="180" alt="Site público no celular"> | <img src="docs/img/celular/publico-solicitud.png" width="180" alt="Solicitação de atendimento no celular"> | <img src="docs/img/celular/terapeuta-mi-agenda.png" width="180" alt="Agenda no celular"> | <img src="docs/img/celular/terapeuta-ficha.png" width="180" alt="Ficha no celular"> |

Todas as telas, explicadas passo a passo, estão no [manual do usuário](docs/pt-BR/manual-usuario.md).

---

## A aparência da sua marca

O sistema não vem com a marca de ninguém: escolha um tema e ajuste à sua em
**Painel → Aparência** (*Panel → Apariencia*), sem programar. Você vê o resultado
antes de salvar, e o site se atualiza em alguns segundos.

| Sálvia (*Salvia*, padrão) | Bruma | Argila (*Arcilla*) | Noite (*Noche*) |
|---|---|---|---|
| ![Tema Sálvia](docs/img/escritorio/publico-inicio.png) | ![Tema Bruma](docs/img/escritorio/tema-bruma.png) | ![Tema Argila](docs/img/escritorio/tema-arcilla.png) | ![Tema Noite](docs/img/escritorio/tema-noche.png) |

![Editor de aparência com prévia](docs/img/escritorio/apariencia-1-tema.png)

| Quem | O que pode mudar | Onde |
|---|---|---|
| Sem programar | Tema, 6 cores, fonte dos títulos e do texto, maiúsculas, cantos, ordem e visibilidade das seções da página inicial | Painel → Aparência ([manual](docs/pt-BR/manual-usuario.md#714-aparência-cores-fontes-e-seções-da-página-inicial)) |
| Programando | Novos temas, novas fontes, novas seções da página inicial, tokens de design | `web/src/config/apariencia.ts`, `web/src/app/globals.css`, `web/src/lib/fuentes.ts` ([manual técnico](docs/pt-BR/manual-tecnico.md#18-aparência-temas-e-tokens-de-design)) |

O editor avisa quando uma cor fica difícil de ler (contraste menor que 4,5:1) e recusa
cores escritas de forma errada. Só a coordenação (superadmin) pode salvar mudanças.

---

## Assistente de IA (opcional)

Um chat no painel que explica como usar o sistema e ajuda a redigir avisos e
lembretes. Ele só responde com texto: não lê o banco de dados, não faz mudanças, e cada
perfil recebe apenas o guia das suas telas. Funciona com a OpenAI e APIs compatíveis,
Anthropic, Gemini ou um modelo próprio no seu servidor (Ollama, LM Studio, vLLM). Vem
desativado e é ligado pelas variáveis `ASISTENTE_*`: o passo a passo e as proteções estão no
[manual técnico](docs/pt-BR/manual-tecnico.md#assistente-de-ia).

![Assistente aberto no painel da coordenação, em modo de teste](docs/img/escritorio/asistente.png)

---

## Como adaptar com a ajuda de uma IA

Qualquer assistente de IA (ChatGPT, Claude, Gemini, Copilot ou outro) pode ajudar
você a mudar textos, cores, tipo de atendimento, campos ou fluxos. Funciona melhor com
contexto: o que é o seu negócio, o que você quer mudar e os arquivos indicados.

| Quero mudar… | Arquivos para compartilhar com a IA |
|---|---|
| Cores e fontes | `web/src/config/apariencia.ts`, `web/src/app/globals.css` |
| Textos do site ou o tipo de atendimento | `web/src/config/nichos.ts`, `web/src/config/site.ts` |
| Um campo do formulário ou da ficha | A tela (`web/src/app/...`), a rota de API dela e a migração da tabela |
| Um fluxo (aprovações, pagamentos) | `docs/MAPA.md`, `web/src/lib/domain/` e os testes dessa parte |

Antes de publicar o que a IA mudou: revise o diff, rode `npm test` e os
testes e2e, e experimente em uma branch. O guia completo, com exemplos de
instruções para copiar, está no
[manual do usuário](docs/pt-BR/manual-usuario.md#como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio)
(sem programar) e no [manual técnico](docs/pt-BR/manual-tecnico.md#19-como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio) (programando).

---

## Como funciona em um minuto

```mermaid
flowchart LR
  A[Pessoa preenche a solicitação] --> B[Coordenação aprova e designa um profissional]
  B --> C[As sessões são criadas no calendário]
  C --> D[Profissional confirma a presença e faz as anotações]
  D --> E{"Como paga?"}
  E -- "Dinheiro ou transferência" --> F[Pagamento registrado com a divisão]
  E -- "Link de pagamento online" --> G[Stripe ou Mercado Pago notifica e o registro é automático]
  G --> F
  F --> H[Fechamento semanal e relatórios]
```

---

## Manuais

| Manual | Para quem | O que traz |
|---|---|---|
| [Manual do usuário](docs/pt-BR/manual-usuario.md) | Público, profissionais e coordenação | Cada tela com capturas, fluxogramas, perfis e permissões, percursos completos, exemplos por tipo de atendimento, solução de problemas, perguntas frequentes e glossário. |
| [Manual técnico](docs/pt-BR/manual-tecnico.md) | Quem instala ou mantém | Arquitetura em diagramas, instalação com capturas, variáveis, e-mail, verificação em duas etapas, backups, pagamento online, bot, assistente de IA e glossário técnico. |
| [Operação](docs/pt-BR/OPERACION.md) | Quem mantém | Backups, monitoramento e recuperação. |
| [Decisões padrão](docs/pt-BR/DECISIONES.md) | Quem adapta | Por que ele vem configurado assim. |

---

## Instalar

| Caminho | Para quem | O que você precisa |
|---|---|---|
| [Sem programar](#sem-programar-empreendedor-ou-organização) | Organizações e profissionais: tudo pelo navegador, com botões | Contas no GitHub, no Supabase e em uma hospedagem |
| [Para programadores](#para-programadores) | Quem usa terminal e Git | Node.js 20.9+, Supabase CLI e Docker |

## Tipos de atendimento (nichos)

| `NEXT_PUBLIC_NICHO` | Pessoa atendida / profissional / atendimento / lugar |
|---|---|
| `generico` (padrão) | cliente / profissional / sessão / sala |
| `psicologia` | paciente / terapeuta / sessão / consultório |
| `psicologia-comunitaria` | usuárix / terapeutx / sessão / espaço (linguagem inclusiva, doações) |
| `nutricion` | paciente / especialista / consulta / consultório |
| `fisioterapia` | paciente / fisioterapeuta / sessão / sala |
| `tutorias` | estudante / professor / aula / sala de aula |
| `coaching` | cliente / coach / sessão / sala |

O nicho muda as palavras de todo o sistema (menus, formulários, ajuda, site
público e mensagens do bot) e sugere valores como a duração dos atendimentos. Como
acrescentar um novo: [manual técnico](docs/pt-BR/manual-tecnico.md#13-adicionar-um-nicho-tipo-de-atendimento).

---

## Sem programar (empreendedor ou organização)

Você precisa de uma conta no GitHub, uma no Supabase e uma na hospedagem (Vercel, Netlify
ou Render). Todas têm plano gratuito para começar; leia a observação sobre
[hospedagem](#onde-publicar-hospedagem) antes de cobrar.

1. **Faça sua cópia do projeto.** No GitHub, clique no botão **Fork**. Os botões de publicação
   abaixo funcionam quando este repositório é público; se preferir publicar a partir
   da sua cópia, troque `AzahidGarcia` no endereço dos botões pelo seu usuário.
2. **Crie um projeto no Supabase** (grátis) em [supabase.com](https://supabase.com).
   Guarde a senha do banco em um lugar seguro.
3. **Crie o banco de dados.** Abra [`supabase/instalacion-completa.sql`](supabase/instalacion-completa.sql),
   copie tudo, cole no Supabase > **SQL Editor** e clique em **Run**, uma única vez.
   Deve terminar sem erros.
4. **Ajuste o Supabase** (dois minutos): em *Authentication > Sign In / Providers*
   desative **Allow new users to sign up** (quem cria as contas é a coordenação) e
   em *URL Configuration* escreva o endereço do seu site. Detalhes no
   [manual técnico, 4.1](docs/pt-BR/manual-tecnico.md#41-supabase).
5. **Copie suas chaves do Supabase** em *Project Settings > API*: a URL do projeto,
   a chave `anon` e a chave `service_role` (esta é secreta).
6. **Publique o site** com um botão e preencha as variáveis que ele pedir
   (o que é cada uma: [variáveis](docs/pt-BR/manual-tecnico.md#5-variáveis-de-ambiente)):

   [![Publicar na Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1&root-directory=web&project-name=consultorio&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,NEXT_PUBLIC_SITE_URL,CLAVE_INSTALACION,NEXT_PUBLIC_NICHO,NEXT_PUBLIC_NOMBRE_ORGANIZACION&envDefaults=%7B%22NEXT_PUBLIC_NICHO%22%3A%22generico%22%7D&envDescription=Llaves%20de%20tu%20proyecto%20de%20Supabase%2C%20la%20direcci%C3%B3n%20del%20sitio%2C%20una%20clave%20para%20%2Finstalar%2C%20el%20tipo%20de%20pr%C3%A1ctica%20y%20el%20nombre.&envLink=https%3A%2F%2Fgithub.com%2FAzahidGarcia%2Fconsultorio-abierto-v1%2Fblob%2Fmain%2Fdocs%2Fmanual-tecnico.md%235-variables-de-entorno) [![Publicar no Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/AzahidGarcia/consultorio-abierto-v1)

   Na Netlify: *Add new site > Import an existing project*, escolha sua cópia e
   escreva `web` em *Base directory*. Invente uma **chave de instalação**
   (`CLAVE_INSTALACION`), por exemplo quatro palavras aleatórias.
7. **Abra `/instalar`** no seu site (por exemplo `https://tu-sitio.vercel.app/instalar`).
   Você verá uma lista com ✓, ✗ e avisos: variáveis, banco de dados, conta da
   coordenação, tipo de atendimento, pagamento online, e-mail, menores de idade e aviso
   de privacidade. Corrija o que estiver com ✗.
8. **Crie a conta da coordenação** na mesma página: a chave de instalação,
   seu nome, um nome de usuário, seu e-mail e uma senha de 12 caracteres ou mais. Depois
   apague `CLAVE_INSTALACION` da sua hospedagem.

   | 7. Verificação em `/instalar` | 8. Primeira conta |
   |---|---|
   | ![Verificação da instalação](docs/img/instalacion/instalar-1-revision.png) | ![Criar a conta da coordenação](docs/img/instalacion/instalar-2-formulario.png) |
9. **Configure o seu espaço** no painel: *Configurações > Parâmetros* (*Configuración >
   Parámetros*: duração, porcentagem da divisão, horário), salas, profissionais e contas da equipe.
10. **Configure o e-mail** para que "Esqueci minha senha" (*Olvidé mi contraseña*) funcione
    ([manual técnico, seção 6](docs/pt-BR/manual-tecnico.md#6-e-mail-recuperar-a-senha)).
11. **(Opcional) Ative o pagamento online**: [Pagamento online](#pagamento-online-opcional).

Antes de abrir ao público, preencha os dados do aviso de privacidade
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
e **peça a um advogado que revise o texto**: `/aviso-de-privacidad` é um modelo e o
sistema guarda dados sensíveis (de saúde).

### Onde publicar (hospedagem)

Você decide onde publicar; o projeto funciona em qualquer hospedagem de Node.js.
O que dizem hoje os planos gratuitos (consulta feita em 18 de dezembro de 2026):

| Hospedagem | O que diz a página deles | Fonte |
|---|---|---|
| Vercel Hobby (grátis) | Os termos dizem que o plano Hobby é só para uso pessoal ou não comercial. Se você cobra pelos atendimentos, use o Vercel Pro ou outra hospedagem. | [Termos da Vercel, seção 4](https://vercel.com/terms) |
| Render Free | Entra em repouso depois de 15 minutos sem visitas e leva cerca de um minuto para voltar; 750 horas grátis por mês. O Render diz: "Do not use them for production applications" (não use para aplicações em produção). | [render.com/docs/free](https://render.com/docs/free) |
| Netlify Free | 300 créditos por mês com limite fixo, sem recarga automática; é descrito como ideal para experimentos pequenos. A página de preços não menciona uso comercial. | [Preços](https://netlify.com/pricing) e [planos por créditos](https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) |

O Supabase Free também tem limites (por exemplo, pausa o projeto depois de uma semana
sem atividade e não faz backups): veja o [manual técnico, seção 2](docs/pt-BR/manual-tecnico.md#2-stack-gratuita-e-seus-limites).

### Pagamento online (opcional)

Vem **desativado**: os pagamentos são registrados à mão (dinheiro ou transferência), como
sempre. Para ligar:

1. Abra uma conta no provedor que preferir (Stripe ou Mercado Pago). As
   taxas e condições são definidas por cada provedor.
2. Na sua hospedagem, defina `PAGOS_EN_LINEA=stripe` (ou `mercadopago`), as chaves dele e
   `NEXT_PUBLIC_SITE_URL`, e publique de novo.
3. No painel do provedor, cadastre a URL de notificações (webhook):
   `https://tu-sitio/api/pagos-en-linea/aviso`.
4. Confira em `/instalar`: o item "Pagamento online" (*Pago en línea*) deve ficar com ✓.

A partir daí, a ficha de cada pessoa atendida mostra **Criar link de pagamento** (*Crear liga
de pago*). Você manda o link pelo WhatsApp ou por e-mail e, quando o provedor confirma o
pagamento, ele é registrado com a mesma divisão de uma transferência. Passo a passo, com modo
de teste: [manual técnico, Pagamento online](docs/pt-BR/manual-tecnico.md#14-pagamento-online-opcional).

---

## Requisitos e dispositivos compatíveis

**Para usar (pessoas atendidas, profissionais e coordenação).** Funciona no
navegador; não é preciso instalar nada. Serve em qualquer sistema operacional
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

**Telas.** O layout se adapta desde celulares de 360 px de largura até monitores
grandes: no celular, o menu do painel abre com o botão ☰, os formulários passam
para uma coluna e as tabelas deslizam para o lado. Para o trabalho diário da
coordenação (calendário, aprovações, relatórios), o melhor é um tablet na horizontal
ou um computador. Não é um aplicativo de loja de apps (não é PWA): você usa pelo
navegador e pode criar um atalho na tela inicial.

**Para instalar e hospedar.**

- Servidor: qualquer hospedagem que rode **Node.js 20.9 ou mais novo** (recomendado: 22 LTS),
  em Linux, macOS ou Windows e em processadores x64 ou ARM64. O projeto não impõe uma
  arquitetura mínima: quem define é o Node.js ([plataformas compatíveis](https://github.com/nodejs/node/blob/main/BUILDING.md#platform-list)).
- Banco de dados: um projeto no Supabase (plano gratuito ou pago).
- Bot de WhatsApp (opcional): Python 3.11 ou Docker.
- Para desenvolver: Node.js 20.9+, Git e, para o banco local, a CLI do Supabase com Docker.

---

## Para programadores

### O que vem no repositório

| Pasta | O que é |
|---|---|
| `web/` | Next.js 16 (App Router): site público, painel de administração (`/admin/*`), portal de terapeutas (`/terapeuta/*`), perfil de calendário (`/calendario`) e a API (`/api/*`). |
| `bot/` | Bot de WhatsApp em Python 3.11 + FastAPI (via Evolution API): confirmações, lembrete de cada sessão cerca de 48 h antes e aviso de pagamentos às segundas-feiras. Opcional. |
| `supabase/migrations/` | Esquema do Postgres, RLS, funções e buckets do Storage (001 → 051). |
| `supabase/seed.sql` | Dados de exemplo fictícios para desenvolvimento local. |
| `supabase/instalacion-completa.sql` | Todas as migrações em um arquivo (gerado com `npm run sql:instalacion`) para instalar sem a CLI. |
| `render.yaml`, `web/netlify.toml` | Publicação no Render ou na Netlify. |
| `scripts/tests/` | Testes de fumaça, permissões por perfil, regras de dinheiro, disponibilidade e integridade (rodam em um ambiente de teste). |

### Funções principais

- **Perfis:** superadmin (coordenação), admin (terapeuta com permissões ampliadas que passam por Aprovações), leitura (só relatórios) e calendário (só eventos).
- **Agenda:** sessões avulsas e séries semanais, detector de conflitos de sala e de terapeuta, salas virtuais com capacidade ilimitada, horário configurável.
- **Pagamentos:** divisão organização/terapeuta configurável por valor da sessão e forma de pagamento (transferência/dinheiro), fechamento semanal, saldo em dinheiro que pode ser transportado ou quitado.
- **Aprovações:** o que um terapeuta solicita (nova sessão, série, pagamento, cadastro, mudança de valor, reatribuição) é autorizado pela coordenação.
- **Documentos:** upload para buckets privados com URLs assinadas de curta duração e assinatura de PDFs no navegador.
- **Verificação em duas etapas** opcional com aplicativo autenticador (TOTP, grátis no Supabase), exigida também pelo banco de dados.
- **Nicho e marca sem código:** `NEXT_PUBLIC_NICHO` muda as palavras de todo o sistema e as variáveis `NEXT_PUBLIC_*`, a marca (`web/src/config/nichos.ts` e `site.ts`).
- **Pagamento online opcional:** links de pagamento do Stripe ou do Mercado Pago (`web/src/lib/pagos-en-linea/`), registrados com a regra central de pagamentos.
- **Instalação guiada:** `/instalar` confere a configuração e cria a primeira conta da coordenação.
- **Assistente de IA opcional:** chat do painel que só responde com texto, com o guia das telas de cada perfil, sem ferramentas nem acesso ao banco (`web/src/lib/asistente/`). O provedor é definido pelas variáveis `ASISTENTE_*`.

### Como rodar (local)

Requisitos: Node.js ≥ 20.9, [Supabase CLI](https://supabase.com/docs/guides/cli) e Docker.

```bash
git clone <este-repo> && cd consultorio-abierto-v1

# 1) Banco de dados local: aplica as migrações e o seed de exemplo
supabase init        # só na primeira vez, se não existir supabase/config.toml
supabase start
supabase db reset    # roda supabase/migrations/* e depois supabase/seed.sql

# 2) Web
cd web
cp .env.example .env.local   # cole a URL e as chaves que `supabase start` mostra
npm install
npm run dev                  # http://localhost:3000
```

Os dados de exemplo são de uma organização de psicologia comunitária: no ambiente local, use
`NEXT_PUBLIC_NICHO=psicologia-comunitaria` em `web/.env.local` para que os textos combinem.

Usuários de exemplo (o login é com o **nome de usuário**; todos usam a senha
`cambia-esta-clave-123`, **só para desenvolvimento local**, e o sistema pede para trocá-la ao entrar):
`admin` (superadmin), `terapeuta1` … `terapeuta4`, `lectura` e `calendario` (veja `supabase/seed.sql`).

No Supabase Auth, adicione `http://localhost:3000/**` às *Redirect URLs*
(para recuperar a senha) e ative *Secure password change*. Em produção,
o e-mail de recuperação precisa de um SMTP próprio: veja o
[manual técnico](docs/pt-BR/manual-tecnico.md#6-e-mail-recuperar-a-senha).

### Bot de WhatsApp (opcional)

```bash
cd bot
cp .env.example .env      # WEBHOOK_SECRET e DEMO_TOKEN são obrigatórios (≥ 16 caracteres)
pip install -r requirements.txt
uvicorn main:app --port 8080
```

`DEMO_MODE=true` habilita `POST /demo/simulate`, usado pelo simulador do painel. Deixe em `false` em produção.

### Testes

```bash
cd web && npm test                                  # regras puras: pagamentos, horário, CSV
psql "$DB_URL" -f supabase/tests/rls_test.sql      # permissões (RLS) no banco local
```

Testes de ponta a ponta (precisam do aplicativo e de um Supabase de teste):

```bash
cd scripts/tests
cp .env.example .env      # aponte para um ambiente de TESTE, nunca para produção
npm install && node run-all.js
```

### Publicação

- **Web:** qualquer hospedagem de Node.js com diretório raiz `web/` (Vercel, Netlify, Render, um VPS).
  Configure as variáveis de `web/.env.example`. `SUPABASE_SERVICE_ROLE_KEY` só existe no servidor.
- **Banco de dados:** um projeto do Supabase **separado** para testes e outro para produção.
  Aplique as migrações com `supabase db push` (ou cole `supabase/instalacion-completa.sql` em um
  projeto novo). Não rode `seed.sql` em produção. Se acrescentar uma migração, rode
  `npm run sql:instalacion` e suba o arquivo gerado (o CI confere).
- **Bot:** qualquer serviço que rode contêineres (há um `bot/Dockerfile`).

### Regras de negócio e rastreabilidade

Cada regra de negócio vive em **um único lugar** e todo o resto a chama (como os comandos centrais de um WMS):
- `web/src/lib/domain/pagos.ts`: registrar um pagamento (divisão, semana do fechamento).
- `web/src/lib/domain/reglas-pago.ts`: fórmula da divisão organização/terapeuta (a tela também usa).
- `web/src/lib/domain/tiempo.ts`: dias e semanas no fuso horário do negócio.
- `web/src/lib/conflict-checker.ts`, `web/src/lib/availability.ts`, `web/src/lib/auth.ts`: conflitos de agenda, disponibilidade e permissões.
- Funções SQL em `supabase/migrations/` (vale a última definição).

Antes de mudar uma dessas funções:

```bash
npm run impacto -- <nombreDeLaFuncion>   # cadeia completa de quem a chama e quais telas/APIs testar de novo
npm run mapa                              # gera docs/MAPA.md de novo (também lista funções SQL, triggers, políticas e .rpc())
```

[docs/MAPA.md](docs/MAPA.md) é gerado automaticamente e o CI falha se ele ficar desatualizado; assim, cada mudança em uma regra deixa registrado, no mesmo commit, quem ela afeta.

### Operação

Backups, monitoramento, recuperação e retenção de dados: [docs/OPERACION.md](docs/pt-BR/OPERACION.md).
Há um backup diário criptografado com GitHub Actions que vem desativado (`.github/workflows/respaldo.yml`).
Antes de abrir o sistema ao público, preencha os dados do aviso de privacidade (`NEXT_PUBLIC_RAZON_SOCIAL`,
`NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`) e **peça a um advogado que revise o texto**:
a página `/aviso-de-privacidad` é um modelo.

### Segurança

A autorização vive em duas camadas: verificações de perfil e de vínculo em cada rota de `/api`
e políticas RLS no Postgres (as consultas com sessão usam o JWT do usuário).
A migração `045_oss_security_hardening.sql` documenta os reforços de segurança aplicados.
Para relatar vulnerabilidades, veja [SECURITY.md](SECURITY.md).

### Licença

[MIT](LICENSE)

### Apoie o projeto

Se ele for útil para você, dá para apoiar pelo botão **Sponsor** deste repositório
([GitHub Sponsors](https://github.com/sponsors/AzahidGarcia)). Para
implementações sob medida ou suporte, visite [strivark.com](https://strivark.com).
