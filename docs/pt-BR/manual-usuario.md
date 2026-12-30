<!-- fuente: docs/manual-usuario.md f97786f2b13a -->
# Manual do usuário · Consultorio Abierto

[Español](../manual-usuario.md) · [English](../en/manual-usuario.md) · [简体中文](../zh-CN/manual-usuario.md) · [日本語](../ja/manual-usuario.md) · **Português** · [Deutsch](../de/manual-usuario.md)

> As capturas de tela mostram o aplicativo em espanhol. Se alguma frase soar estranha, abra uma issue com a correção.

Guia para usar o sistema no dia a dia, escrito para quem **não programa**.
Cada tarefa vem passo a passo, com capturas de tela reais do sistema funcionando no
computador e no celular.

> [!NOTE]
> As capturas usam dados de exemplo com nomes inventados (Lucía, Mateo, Ana…)
> e o modo **psicologia comunitária**. No seu sistema podem mudar as palavras
> (paciente, estudante, cliente…), as cores, as fontes e o nome da
> organização (veja [Aparência](#714-aparência-cores-fontes-e-seções-da-página-inicial)).
> As funções são as mesmas. Veja [Adaptar ao seu tipo de atendimento](#10-adaptar-ao-seu-tipo-de-atendimento-exemplos-por-nicho).

---

## Índice

1. [Antes de começar: como ler este manual](#1-antes-de-começar-como-ler-este-manual)
2. [O sistema em uma imagem](#2-o-sistema-em-uma-imagem)
3. [Perfis e permissões](#3-perfis-e-permissões)
4. [Entrar, senha e verificação em duas etapas](#4-entrar-senha-e-verificação-em-duas-etapas)
5. [Site público: quem procura atendimento](#5-site-público-quem-procura-atendimento)
6. [Portal de terapeutas](#6-portal-de-terapeutas)
7. [Painel da coordenação](#7-painel-da-coordenação) (inclui [Aparência](#714-aparência-cores-fontes-e-seções-da-página-inicial))
8. [Perfis de leitura e de calendário](#8-perfis-de-leitura-e-de-calendário)
9. [Percursos completos (exemplos de uso)](#9-percursos-completos-exemplos-de-uso)
10. [Adaptar ao seu tipo de atendimento: exemplos por nicho](#10-adaptar-ao-seu-tipo-de-atendimento-exemplos-por-nicho) (inclui [como pedir ajuda a uma IA](#como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio))
11. [Usar no celular](#11-usar-no-celular)
12. [Assistente de IA](#12-assistente-de-ia)
13. [Solução de problemas](#13-solução-de-problemas)
14. [Perguntas frequentes](#14-perguntas-frequentes)
15. [Idioma: como trocar e corrigir uma tradução](#15-idioma-como-trocar-e-corrigir-uma-tradução)
16. [Glossário](#16-glossário)

---

## 1. Antes de começar: como ler este manual

| Se você é… | Leia primeiro | Depois |
|---|---|---|
| Alguém que procura atendimento | [5. Site público](#5-site-público-quem-procura-atendimento) | [14. Perguntas frequentes](#14-perguntas-frequentes) |
| Terapeuta | [4. Entrar](#4-entrar-senha-e-verificação-em-duas-etapas) e [6. Portal de terapeutas](#6-portal-de-terapeutas) | [9. Percursos](#9-percursos-completos-exemplos-de-uso) |
| Coordenação | [3. Perfis](#3-perfis-e-permissões) e [7. Painel da coordenação](#7-painel-da-coordenação) | Todo o resto |
| Tesouraria ou conselho | [8. Perfil de leitura](#8-perfis-de-leitura-e-de-calendário) | [7.10 Relatórios](#710-relatórios-e-exportação) |

Os avisos em destaque significam:

> [!TIP]
> Um atalho ou uma boa prática.

> [!IMPORTANT]
> Algo que é bom não deixar passar.

> [!WARNING]
> Algo que pode causar um problema (dados, dinheiro ou privacidade) se for feito errado.

O próprio sistema também tem ajuda: o botão **?** de cada tela explica aquela
tela, e **Ajuda**, no menu, abre uma central de ajuda com glossário.

---

## 2. O sistema em uma imagem

O Consultorio Abierto tem três partes: o **site público** (qualquer pessoa vê),
o **portal de terapeutas** e o **painel da coordenação**. Tudo o que mexe na
agenda ou no dinheiro é **solicitado** por uma terapeuta e **aprovado** pela coordenação.

```mermaid
flowchart LR
  subgraph Publico["Site público (sem conta)"]
    P1[Início] --> P2[Como agendar]
    P1 --> P3[Terapeutas]
    P1 --> P4[Solicitação de atendimento]
    P1 --> P5[Eventos]
  end
  subgraph Terapeuta["Portal de terapeutas"]
    T1[Minha agenda] --> T2[Confirmar hoje]
    T3[Meus usuárixs] --> T4[Ficha]
    T5[Minhas solicitações]
    T6[Meus pagamentos]
  end
  subgraph Coordinacion["Painel da coordenação"]
    C1[Aprovações]
    C2[Calendário]
    C3[Usuárixs]
    C4[Pagamentos]
    C5[Relatórios]
  end
  P4 -- "chega como admissão" --> C1
  T5 -- "pede mudanças" --> C1
  C1 -- "aprova: cria sessões, pagamentos, cadastros" --> C2
  C1 --> C4
```

### Mapa de telas

| Site público | Portal de terapeutas (`/terapeuta`) | Painel da coordenação (`/admin`) |
|---|---|---|
| Início | Dashboard | Dashboard |
| Como agendar | Minha agenda | Calendário |
| Terapeutas | Confirmar hoje | Usuárixs e ficha |
| Eventos | Meus usuárixs e ficha | Terapeutas |
| Solicitação de atendimento | Minhas solicitações | Aprovações |
| Contato | Meus pagamentos | Pagamentos |
| Aviso de privacidade | Espaços e eventos | Espaços, eventos e lembretes |
| Entrar / Recuperar senha | Documentos | Relatórios |
| | Minhas estatísticas | Simulador do bot |
| | Minha conta | Parâmetros do sistema |
| | Ajuda | Contas do sistema · Ajuda · Aparência |

---

## 3. Perfis e permissões

Ninguém se cadastra por conta própria: quem cria as contas é a coordenação (a
primeira é criada na instalação).

| Perfil | Quem é | Entra em | O que faz |
|---|---|---|---|
| Pessoa atendida (paciente) | Quem recebe o atendimento | Site público e WhatsApp | Não tem conta. Pede atendimento, paga e recebe lembretes. |
| Terapeuta | Quem conduz as sessões | `/terapeuta` | Vê **só** as pessoas atribuídas a ela, confirma sessões, escreve anotações e **solicita** mudanças. |
| Coordenação | Quem administra | `/admin` | Tudo: agenda, pessoas, terapeutas, pagamentos, aprovações, configuração e contas. |
| Leitura | Tesouraria, conselho, auditoria | `/admin/reportes` | Só vê relatórios. Não exporta nem altera nada. |
| Calendário | Quem organiza espaços ou eventos | `/calendario` | Vê o calendário e solicita eventos. |

### Quem pode fazer o quê?

| Ação | Terapeuta | Coordenação | Leitura | Calendário |
|---|:---:|:---:|:---:|:---:|
| Ver as próprias sessões | ✅ | ✅ (todas) | — | ✅ (calendário) |
| Marcar presença e escrever a anotação | ✅ | ✅ | — | — |
| Criar uma sessão ou uma série | Solicita | ✅ | — | — |
| Registrar um pagamento | Solicita | ✅ | — | — |
| Criar link de pagamento online¹ | ✅ | ✅ | — | — |
| Mudar o valor da sessão, dar alta, reatribuir | Solicita | ✅ | — | — |
| Aprovar ou recusar solicitações | — | ✅ | — | — |
| Ver relatórios | Os seus | ✅ | ✅ | — |
| Exportar CSV | — | ✅ | — | — |
| Criar contas e mudar parâmetros | — | ✅ | — | — |
| Mudar a aparência (cores, fontes, página inicial) | — | ✅ | — | — |
| Usar o assistente de IA² | ✅ | ✅ | ✅ | ✅ |

¹ Só se a organização tiver ativado o pagamento online.

² Só se a organização tiver ativado. Ele explica as telas de cada perfil e não faz alterações ([12](#12-assistente-de-ia)).

> [!IMPORTANT]
> "Solicita" quer dizer que a terapeuta preenche o formulário e a mudança fica
> **pendente** até a coordenação aprovar em *Aprovações*. Assim, ninguém
> mexe na agenda nem no dinheiro sem uma segunda revisão.

---

## 4. Entrar, senha e verificação em duas etapas

### 4.1 Entrar no sistema

| Computador | Celular |
|---|---|
| ![Tela de login no computador](../img/escritorio/login.png) | <img src="../img/celular/login.png" alt="Login no celular" width="260"> |

1. Abra o endereço do sistema e escolha **Entrar**.
2. Digite seu **nome de usuário** (por exemplo `ana.morales`), não o seu e-mail.
3. Digite sua senha e clique em **Entrar**.
4. **Manter conectado**: marque só no seu próprio aparelho.

> [!TIP]
> Sem "Manter conectado", a sessão termina quando você fecha o navegador. Por
> segurança, ela também termina se você ficar um tempo sem usar.

### 4.2 Primeiro acesso: trocar a senha temporária

![Tela para trocar a senha temporária](../img/escritorio/cambiar-contrasena.png)

Na primeira vez, você entra com a senha temporária que a coordenação passou. O
sistema abre esta tela sozinho:

1. Digite uma senha nova (mínimo de 8 caracteres; melhor ainda, uma frase longa).
2. Repita a senha e confirme. Dali em diante, você entra com a sua senha.

### 4.3 Esqueci minha senha

| Computador | Celular |
|---|---|
| ![Recuperar a senha](../img/escritorio/recuperar.png) | <img src="../img/celular/recuperar.png" alt="Recuperar a senha no celular" width="260"> |

```mermaid
flowchart TD
  A[Esqueceu a senha?] --> B{Você tem acesso ao seu e-mail?}
  B -- Sim --> C[Escolha 'Esqueci minha senha' e digite seu e-mail]
  C --> D[Abra o link do e-mail e defina uma senha nova]
  D --> E{O e-mail chegou?}
  E -- Não --> F[Olhe o spam; se não estiver lá, peça ajuda à coordenação]
  B -- Não --> F
  F --> G[A coordenação passa uma senha temporária]
  G --> H[Quando você entra, o sistema pede para trocá-la]
```

> [!WARNING]
> O link do e-mail funciona **uma única vez** e vence rápido. Se expirou, peça outro.
> Se o e-mail nunca chega, pode ser que a organização ainda não tenha configurado o
> servidor de e-mail (manual técnico, seção *E-mail*).

### 4.4 Verificação em duas etapas (recomendada)

Além da senha, o sistema pede um código de 6 dígitos que muda a cada
30 segundos em um aplicativo do seu celular. Mesmo que alguém descubra sua senha,
não consegue entrar nem ver prontuários.

| Passo 1: ativar | Passo 2: escanear o código |
|---|---|
| ![Tela da verificação em duas etapas](../img/escritorio/seguridad-1.png) | ![Código QR para o aplicativo autenticador](../img/escritorio/seguridad-2-qr.png) |

1. Instale um aplicativo autenticador: Google Authenticator, Microsoft Authenticator, 1Password ou outro.
2. No sistema, toque no **cadeado** ao lado do seu nome (na parte de baixo do menu) ou acesse `/seguridad`.
3. Escolha **Ativar verificação em duas etapas**.
4. No aplicativo, adicione uma conta e **escaneie o código QR**. Se não der, digite a chave que aparece logo abaixo.
5. Digite o código de 6 dígitos que o aplicativo mostra e clique em **Confirmar e ativar**.

A partir daí, o sistema pede o código depois da senha.

> [!IMPORTANT]
> **Se você perdeu o celular**, peça à coordenação que remova a verificação da sua
> conta (fica registrado no histórico de ações). Entre com sua senha e ative de novo.

> [!NOTE]
> A chave e o código da captura são de um banco de dados de teste que não existe mais.

---

## 5. Site público: quem procura atendimento

As pessoas atendidas **não têm conta**. Tudo passa pelo site público e,
se a organização usar, pelo WhatsApp.

### 5.1 Início

| Computador | Celular | Menu no celular |
|---|---|---|
| ![Página inicial](../img/escritorio/publico-inicio.png) | <img src="../img/celular/publico-inicio.png" alt="Página inicial no celular" width="230"> | <img src="../img/celular/publico-menu.png" alt="Menu aberto no celular" width="230"> |

A página inicial apresenta a organização, os serviços e o botão para
agendar. No celular, o menu fica no ícone ☰, no canto superior direito.

### 5.2 Como agendar

![Como agendar](../img/escritorio/publico-como-agendar.png)

Explica o processo completo: você escreve pelo WhatsApp, combina um valor de acordo com
a sua situação, recebe a indicação de uma terapeuta e começa.

### 5.3 Conhecer a equipe

![Lista de terapeutas](../img/escritorio/publico-terapeutas.png)

A lista mostra as terapeutas que a coordenação marcou como públicas, com
a abordagem e as especialidades de cada uma.

### 5.4 Pedir atendimento pelo formulário

| Computador | Celular |
|---|---|
| ![Formulário de solicitação de atendimento](../img/escritorio/publico-solicitud.png) | <img src="../img/celular/publico-solicitud.png" alt="Formulário no celular" width="260"> |

1. Escreva seu nome, como prefere ser chamado e sua faixa etária.
2. Deixe um telefone (de preferência com WhatsApp) e, se quiser, um e-mail.
3. Conte em poucas palavras o motivo da consulta.
4. Informe um contato de emergência.
5. Se tiver preferência, escolha terapeuta e dias.
6. Aceite o aviso de privacidade e clique em **Enviar solicitação**.

Sua solicitação chega à coordenação como **admissão** (veja [7.5](#75-aprovações-e-novas-admissões)), e a equipe entra em contato.

> [!IMPORTANT]
> **Menores de 18 anos.** Por padrão, o formulário não aceita menores e pede
> que se escreva para a organização. Se a organização permitir, aparece a opção
> "< 18", e são pedidos os dados e o consentimento da mãe, do pai ou do responsável legal.

### 5.5 Eventos

![Eventos públicos](../img/escritorio/publico-eventos.png)

Oficinas e atividades abertas. A coordenação decide quais eventos são públicos.

### 5.6 Pagar online (se a organização ativou)

1. Você recebe um **link de pagamento** pelo WhatsApp ou por e-mail.
2. Abra o link: ele leva à página segura do Stripe ou do Mercado Pago.
3. Pague com cartão ou outro meio que o provedor ofereça.
4. Pronto: não é preciso mandar comprovante. O pagamento aparece sozinho no sistema.

### 5.7 WhatsApp (se a organização usa)

Quando a coordenação faz o seu cadastro, o assistente do WhatsApp reconhece você pelo
número e oferece:

| Opção | O que acontece |
|---|---|
| Enviar comprovante de pagamento | Você manda a foto, e ela fica para a coordenação revisar. |
| Pedir mudança de horário | Só uma vez ou permanente; a coordenação aprova. |
| Cancelar um agendamento | O cancelamento fica registrado. |

Você também recebe lembretes: um cerca de 48 horas antes de cada sessão e, às
segundas-feiras, o aviso dos pagamentos da semana, se o valor da sua sessão for maior que zero.

### 5.8 Seus dados

O **aviso de privacidade** (`/aviso-de-privacidad`) explica quais dados são guardados,
para quê e como pedir a correção ou a exclusão deles (os direitos ARCO, que a lei mexicana
garante: acesso, retificação, cancelamento e oposição).

---

## 6. Portal de terapeutas

Seu portal fica em `/terapeuta`. Você vê **só** as pessoas atribuídas a você.

| Computador | Celular | Menu no celular |
|---|---|---|
| ![Dashboard da terapeuta](../img/escritorio/terapeuta-dashboard.png) | <img src="../img/celular/terapeuta-dashboard.png" alt="Dashboard no celular" width="230"> | <img src="../img/celular/terapeuta-menu.png" alt="Menu do portal no celular" width="230"> |

### 6.1 Dashboard

Resumo das pessoas que você atende, sessões de hoje, receita do mês e alertas.

> [!WARNING]
> Se aparecer um aviso laranja de **sessões sem anotação**, o pagamento do seu fechamento
> semanal fica congelado até você completar essas anotações.

### 6.2 Minha agenda

| Computador | Celular |
|---|---|
| ![Minha agenda da semana](../img/escritorio/terapeuta-mi-agenda.png) | <img src="../img/celular/terapeuta-mi-agenda.png" alt="Minha agenda no celular" width="260"> |

Sua semana de segunda a sábado, por faixas de horário, no fuso da Cidade do
México. Use **Anterior** e **Próxima** para mudar de semana. Toque em uma sessão
para ver os detalhes e o espaço. No celular, os dias aparecem um embaixo do outro.

### 6.3 Confirmar hoje: presença e anotações

| Computador | Celular |
|---|---|
| ![Confirmar as sessões do dia](../img/escritorio/terapeuta-confirmar.png) | <img src="../img/celular/terapeuta-confirmar.png" alt="Confirmar no celular" width="260"> |

1. Ao terminar cada sessão, entre em **Confirmar hoje**.
2. Marque **Compareceu** ou **Não compareceu**.
3. Escreva a anotação (mínimo de 100 caracteres por padrão; a coordenação pode mudar isso).
4. Se você recebeu em dinheiro, registre aqui mesmo.

No alto ficam as sessões de hoje já registradas; embaixo, as de amanhã. Você pode
confirmar com até 24 horas de antecedência.

### 6.4 Meus usuárixs e a ficha

| Lista | Ficha |
|---|---|
| ![Lista de pessoas atribuídas](../img/escritorio/terapeuta-mis-pacientes.png) | ![Ficha de uma pessoa](../img/escritorio/terapeuta-ficha.png) |

Cada cartão abre a **ficha** da pessoa. Na ficha:

- **Série semanal ativa** (faixa verde): dia e hora fixos da pessoa.
- **Dados pessoais** → *Propor mudança*: você pede a correção de um dado.
- **Processo** → *Valor*, *Alta*, *Reatribuir*, *Editar*: cada botão cria uma solicitação.
- **Documentos** → *Enviar*: anexa arquivos ao prontuário.
- **Sessões recentes** e **Pagamentos recentes**.
- **Nova sessão** e **Nova série** (no canto superior direito): solicitam sessões à coordenação.

### 6.5 Criar um link de pagamento online

![Pagamentos recentes com o botão Criar link de pagamento](../img/escritorio/terapeuta-ficha-pagos.png)

Só aparece se a organização tiver ativado o pagamento online.

1. Na ficha, vá até **Pagamentos recentes**.
2. Confira o valor (já vem o valor da sessão daquela pessoa) e clique em **Criar link de pagamento**.
3. O link é copiado sozinho: cole no WhatsApp ou em um e-mail.
4. Quando a pessoa paga, o pagamento aparece como **verificado** e com a mesma divisão de uma transferência.

| Situação do link | Significa |
|---|---|
| Pagamento pendente | A pessoa ainda não pagou. |
| Pago | O provedor confirmou o pagamento e ele já está registrado. |
| Cobrança não concluída | O cartão foi recusado ou a cobrança foi cancelada. |

### 6.6 Minhas solicitações

![Minhas solicitações](../img/escritorio/terapeuta-mis-solicitudes.png)

Tudo o que mexe na agenda ou no dinheiro: nova sessão, série semanal, mudança de
horário, alta, pagamento, mudança de valor ou reatribuição. Aqui você vê se cada solicitação
está **pendente**, **aprovada** ou **recusada** (com o motivo).

```mermaid
stateDiagram-v2
  [*] --> Pendente: a terapeuta envia
  Pendente --> Aprovada: a coordenação aprova
  Pendente --> Recusada: a coordenação recusa (com motivo)
  Pendente --> Cancelada: é cancelada antes da revisão
  Pendente --> Vencida: passam 7 dias sem resposta
  Aprovada --> [*]: o sistema aplica a mudança
```

### 6.7 Meus pagamentos

![Meus pagamentos](../img/escritorio/terapeuta-pagos.png)

Sua parte de cada pagamento e seus fechamentos semanais. A **política de saldo** define o
que acontece com o dinheiro em espécie que você recebeu:

| Política | O que acontece com o dinheiro em espécie |
|---|---|
| Acumular | Vai se somando e é descontado no próximo fechamento. |
| Quitar | É depositado para a organização toda semana. |

### 6.8 Espaços, eventos, documentos e estatísticas

| Espaços | Eventos |
|---|---|
| ![Disponibilidade dos espaços](../img/escritorio/terapeuta-consultorios.png) | ![Eventos do centro](../img/escritorio/terapeuta-eventos.png) |

| Documentos | Minhas estatísticas |
|---|---|
| ![Documentos compartilhados](../img/escritorio/terapeuta-documentos.png) | ![Estatísticas pessoais](../img/escritorio/terapeuta-mi-estadistica.png) |

- **Espaços**: confira a disponibilidade antes de solicitar uma sessão.
- **Eventos**: dias sem atendimento, oficinas e reuniões do centro.
- **Documentos**: o que a coordenação compartilha com você; se algum pedir assinatura, assine na tela.
- **Minhas estatísticas**: sessões por mês, receita acumulada e presença.

### 6.9 Minha conta

![Minha conta](../img/escritorio/terapeuta-cuenta.png)

Troque sua senha (o sistema pede a atual). A verificação em duas etapas fica
no **cadeado** do menu ([4.4](#44-verificação-em-duas-etapas-recomendada)).

---

## 7. Painel da coordenação

Seu painel fica em `/admin`.

### 7.1 Dashboard

| Computador | Celular | Menu no celular |
|---|---|---|
| ![Dashboard da coordenação](../img/escritorio/admin-dashboard.png) | <img src="../img/celular/admin-dashboard.png" alt="Dashboard no celular" width="230"> | <img src="../img/celular/admin-menu.png" alt="Menu do painel no celular" width="230"> |

| Cartão | O que conta |
|---|---|
| Usuárixs em atendimento | Pessoas ativas hoje. |
| Novos este mês | Cadastros do mês. |
| Sessões esta semana | Sessões agendadas de segunda a sábado. |
| Receita semanal | Pagamentos registrados na semana. |
| Comprovantes pendentes | Transferências ainda não verificadas. |
| Aprovações pendentes | Solicitações esperando a sua revisão. |

Abaixo ficam a agenda da semana, as aprovações pendentes e os
*onboardings* incompletos (pessoas com dados faltando).

### 7.2 Calendário

| Semana | Nova sessão |
|---|---|
| ![Calendário semanal](../img/escritorio/admin-calendario.png) | ![Janela para criar uma sessão](../img/escritorio/admin-calendario-nueva-sesion.png) |

Mostra a semana passada, a atual e as duas seguintes. Cada sessão leva a cor
da sua terapeuta.

**Criar uma sessão**

1. Clique em **Nova sessão**.
2. Escolha pessoa, terapeuta, data, duração e espaço.
3. O sistema só oferece horários em que o espaço está livre.
4. Clique em **Criar sessão**.

**Criar uma série** (por exemplo, toda segunda às 10:00): clique em
**Agendar recorrente** e escolha de quantas em quantas semanas e quantas sessões; antes de
criar, você vê quantas serão geradas.

> [!TIP]
> Se a terapeuta já tiver outra sessão nesse horário, o sistema mostra um ⚠.
> Você pode agendar assim mesmo, confirmando. As salas virtuais **ilimitadas** não
> geram conflito de espaço.

### 7.3 Usuárixs e ficha

| Lista | Ficha |
|---|---|
| ![Lista de usuárixs](../img/escritorio/admin-pacientes.png) | ![Ficha completa na coordenação](../img/escritorio/admin-ficha.png) |

Cadastro, edição e alta. O **nome preferido** é o que aparece no calendário e no
WhatsApp. O estado **Com alta** arquiva sem apagar. A ficha da coordenação
mostra também o histórico de anotações, a origem (formulário, WhatsApp) e os
documentos que faltam (por exemplo, o INE, documento de identidade mexicano, ou o termo de compromisso).

![Pagamentos da ficha com link de pagamento](../img/escritorio/admin-ficha-pagos.png)

### 7.4 Terapeutas

![Equipe de terapeutas](../img/escritorio/admin-terapeutas.png)

Dados, tarifa, cor no calendário, se aparece no site público e a
política de saldo.

### 7.5 Aprovações e novas admissões

| Pendentes | Admissões pelo formulário |
|---|---|
| ![Solicitações pendentes](../img/escritorio/admin-aprobaciones.png) | ![Novas admissões](../img/escritorio/admin-aprobaciones-ingresos.png) |

Cada cartão mostra **Antes** e **Solicitado**, quem pediu e quando vence.

| Ao aprovar… | O sistema… |
|---|---|
| Um pagamento | Cria o registro com a divisão organização/terapeuta correta. |
| Uma série | Cria todas as sessões dela. |
| Uma sessão | Descarta sozinho as reservas de espaço que entravam em conflito. |
| Uma mudança de valor | Salva o novo valor na ficha. |
| Uma alta (saída) | Muda a pessoa para o estado **Com alta**; o histórico dela é mantido. |
| Uma admissão | Cria o cadastro da pessoa; depois você define terapeuta e valor da sessão. |

O que foi recusado fica no **Histórico** com o motivo. **Pré-autorizar** registra
com antecedência o telefone de alguém que vai escrever pelo WhatsApp, com a
terapeuta e o valor da sessão, para que o assistente reconheça e cadastre a pessoa sozinho.

### 7.6 Pagamentos

| Computador | Celular |
|---|---|
| ![Pagamentos](../img/escritorio/admin-pagos.png) | <img src="../img/celular/admin-pagos.png" alt="Pagamentos no celular" width="260"> |

Todos os pagamentos. Verifique transferências (selo laranja = não verificada),
confira a divisão e baixe comprovantes. O que foi pago em dinheiro fica como valor devido pela
terapeuta até o fechamento semanal dela. Os pagamentos online já chegam verificados, com a
observação "Pagamento online" e o provedor.

```mermaid
flowchart LR
  A[Sessão realizada] --> B{Como pagou?}
  B -- Transferência --> C[Comprovante] --> D[Coordenação verifica]
  B -- Dinheiro --> E[A terapeuta registra] --> F[Valor devido até o fechamento]
  B -- Link online --> G[O provedor confirma] --> H[Pagamento verificado automaticamente]
  D --> I[Divisão organização / terapeuta]
  F --> I
  H --> I
  I --> J[Fechamento semanal]
```

### 7.7 Espaços e eventos

| Espaços | Eventos |
|---|---|
| ![Espaços](../img/escritorio/admin-consultorios.png) | ![Eventos](../img/escritorio/admin-eventos.png) |

- **Espaços**: cadastro de consultórios, salas e salas virtuais. Desative um para que não apareça na hora de agendar.
- **Eventos**: dias sem atendimento, oficinas e reuniões; você decide se são públicos.

### 7.8 Lembretes

![Lembretes](../img/escritorio/admin-recordatorios.png)

O que o assistente do WhatsApp envia sozinho (segunda às 9:00, pagamentos da semana; a cada
hora, sessões dentro das próximas 48 horas) e os seus lembretes internos.

### 7.9 Simulador do bot

![Simulador do assistente do WhatsApp](../img/escritorio/admin-simulador.png)

Teste conversas com o assistente do WhatsApp sem mexer em dados reais.

### 7.10 Relatórios e exportação

![Relatórios](../img/escritorio/admin-reportes.png)

Números do mês atual, do trimestre e do ano: receita e sessões realizadas em cada
período, além de quantas usuárixs estão em atendimento e quantas têm vaga gratuita.
Abaixo há três gráficos: sessões realizadas por terapeuta no ano, usuárixs com valor e
com vaga gratuita, e receita dos últimos 6 meses.

Os períodos são fixos: não há visão por semana nem filtro por datas ou por terapeuta.
O fechamento (parte bruta, valor devido em dinheiro e líquido a depositar) fica em
*Pagamentos*, onde você escolhe o período e a terapeuta. Esta tela não tem botão de exportar.

Só a coordenação pode exportar para CSV. Os botões ficam em cada tela:
**Exportar sessões** em *Calendário*, **Exportar eventos** em *Eventos*,
**Exportar CSV** em *Terapeutas* e em *Usuárixs*, e **Exportar** em *Pagamentos*.

> [!WARNING]
> Os arquivos CSV contêm dados pessoais. Cada exportação fica no histórico de ações,
> inclusive a de *Pagamentos*, mesmo que o arquivo seja gerado no seu navegador.
> Guarde-os criptografados e apague quando não precisar mais. Por padrão, eles não incluem
> motivo, anotações nem contato de emergência.

### 7.11 Parâmetros do sistema

![Parâmetros do sistema](../img/escritorio/admin-configuracion.png)

Valor base da sessão, limite de tarifa, porcentagens da divisão, mínimo de caracteres das
anotações e políticas de fechamento. No alto fica o **idioma geral da plataforma**: o de
quem ainda não escolheu um e o das mensagens para outras pessoas (seção 15).

> [!IMPORTANT]
> As mudanças valem a partir do **próximo fechamento**, nunca para trás.

### 7.12 Contas do sistema

![Contas do sistema](../img/escritorio/admin-usuarios.png)

1. **Criar conta**: nome, usuário, e-mail, telefone, perfil, idioma (opcional) e uma senha temporária. Uma terapeuta precisa ficar vinculada ao cadastro dela como terapeuta.
2. A pessoa entra e o sistema pede para trocar a senha ([4.2](#42-primeiro-acesso-trocar-a-senha-temporária)).
3. **Desativar** em vez de apagar: mantém o histórico e corta o acesso na hora.
4. **Trocar senha**: define uma senha temporária para quem não recebe o e-mail.
5. **Remover verificação em duas etapas**: para quem perdeu o celular. Fica no histórico de ações.

### 7.13 Ajuda

![Central de ajuda](../img/escritorio/admin-ayuda.png)

Glossário e explicação de cada tela, com as palavras do seu nicho.

### 7.14 Aparência: cores, fontes e seções da página inicial

Aqui você decide como o sistema fica, sem programar: o site público, o portal de
terapeutas e o painel mudam juntos. Só a coordenação (superadmin) tem acesso.

![Editor de aparência com um tema escolhido e a prévia](../img/escritorio/apariencia-1-tema.png)

A tela tem duas partes: à esquerda você escolhe, à direita vê uma
**prévia** do site com as suas mudanças. Nada muda para o público até você
salvar.

```mermaid
flowchart LR
  A[Escolha um tema] --> B[Ajuste cores e fontes]
  B --> C[Ordene as seções da página inicial]
  C --> D{Gostou da prévia?}
  D -- Não --> E[Desfazer mudanças]
  E --> A
  D -- Sim --> F[Salvar mudanças]
  F --> G[O site se atualiza em alguns segundos]
```

**Passo a passo**

1. Entre em **Aparência** (no menu, seção *Configurações*).
2. **Tema**: toque em um para usar como ponto de partida. Cada tema traz cores,
   fontes e formato dos cantos.
3. **Cores**: toque no quadrado de cor para escolher ou digite o código (por
   exemplo `#3F6B57`). São seis: destaque (botões e links), texto, fundo,
   cartões, bordas e texto secundário.
4. **Tipografia**: escolha a fonte dos títulos e a do texto. Embaixo de cada
   lista há uma amostra. Você pode colocar os títulos em maiúsculas.
5. **Formato**: cantos retos, suaves ou redondos nos botões e cartões.
6. **Seções da página inicial**: suba ou desça cada seção com as setas e desmarque
   as que não quiser mostrar.
7. Confira a prévia e toque em **Salvar mudanças**. Abra **Ver site** para
   conferir o resultado.

![Seções da página inicial: Serviços subiu e Missão e preços ficou oculta](../img/escritorio/apariencia-2-inicio.png)

**Os temas incluídos**

| Tema | Como é | Para quem |
|---|---|---|
| **Sálvia** (padrão) | Verde-sálvia, branco-osso e títulos com serifa | Consultórios e organizações que querem transmitir calma |
| **Bruma** | Azul e cinza, letra moderna | Clínicas com imagem sóbria e profissional |
| **Argila** | Terracota e creme, cantos redondos | Quem quer transmitir proximidade e acolhimento |
| **Lavanda** | Lilás profundo sobre branco | Espaços de bem-estar |
| **Noite** | Fundo azul-noite com destaque dourado | Quem prefere telas escuras |

| Bruma | Argila | Lavanda | Noite |
|---|---|---|---|
| ![Página inicial com o tema Bruma](../img/escritorio/tema-bruma.png) | ![Página inicial com o tema Argila](../img/escritorio/tema-arcilla.png) | ![Página inicial com o tema Lavanda](../img/escritorio/tema-lavanda.png) | ![Página inicial com o tema Noite](../img/escritorio/tema-noche.png) |

**Exemplos de uso**

- *Usar as cores do seu logotipo*: escolha o tema mais parecido e mude só a cor de
  **destaque** para a cor principal do seu logotipo.
- *Uma página inicial mais curta*: oculte *Missão e preços* e suba *Serviços*.
- *Sem doações*: a seção *Doações* só aparece se elas estiverem ativadas; aqui
  você ainda pode ocultá-la.

> [!TIP]
> Se aparecer um aviso amarelo ("difícil de ler"), essa cor tem pouco contraste e
> algumas pessoas terão dificuldade para ler. Ajuste antes de salvar.

> [!NOTE]
> **Desfazer mudanças** volta para o que você salvou por último. **Voltar ao tema
> original** aplica o tema Sálvia (você ainda pode não salvar). Uma cor escrita errada
> não é salva: o sistema avisa.

---

## 8. Perfis de leitura e de calendário

| Perfil | Entra em | Pode | Não pode |
|---|---|---|---|
| Leitura | Relatórios | Ver os números do mês, do trimestre e do ano | Exportar ou alterar qualquer dado |
| Calendário | `/calendario` | Ver o calendário e solicitar eventos | Ver prontuários ou pagamentos |

Os dois podem ativar a verificação em duas etapas em `/seguridad`.

---

## 9. Percursos completos (exemplos de uso)

### 9.1 Da solicitação à primeira sessão

```mermaid
sequenceDiagram
  actor Paula as Paula (procura atendimento)
  participant Sitio as Site público
  actor Coord as Coordenação
  actor Ana as Ana (terapeuta)
  Paula->>Sitio: Preenche a solicitação de atendimento
  Sitio->>Coord: Chega em Aprovações › Admissões
  Coord->>Coord: Aprova e atribui a Ana com valor de $200
  Coord->>Coord: Agenda uma série: segunda 10:00
  Ana->>Ana: Vê Paula em Meus usuárixs e em Minha agenda
  Note over Paula,Ana: Segunda: primeira sessão
  Ana->>Ana: Confirmar hoje › Compareceu + anotação
```

1. **Paula** preenche o formulário ([5.4](#54-pedir-atendimento-pelo-formulário)).
2. **A coordenação** vê a solicitação em *Aprovações › Admissões*, aprova e atribui Paula a Ana, com sessões de $200 ([7.5](#75-aprovações-e-novas-admissões)).
3. **A coordenação** agenda uma série semanal às segundas, às 10:00 ([7.2](#72-calendário)).
4. **Ana** vê Paula em *Meus usuárixs* e a sessão em *Minha agenda*.
5. Na segunda, Ana marca **Compareceu** e escreve a anotação ([6.3](#63-confirmar-hoje-presença-e-anotações)).

### 9.2 Cobrar uma sessão com link de pagamento

1. Ana abre a ficha de Lucía › *Pagamentos recentes* › **Criar link de pagamento** ($200).
2. Cola o link no WhatsApp.
3. Lucía paga pelo celular.
4. O pagamento aparece como **verificado** na ficha e em *Pagamentos*, na coordenação.

### 9.3 Mudar o valor da sessão de uma pessoa

1. Ana abre a ficha de Sofía › *Processo* › **Valor** e propõe $200 com um motivo.
2. A coordenação vê em *Aprovações* "Antes: $150 · Solicitado: $200" e aprova.
3. A ficha de Sofía fica com o novo valor.

### 9.4 Encerrar a semana (fechamento)

1. A coordenação confere em *Pagamentos* se não restam transferências sem verificar.
2. Ana confere no *Dashboard* se não tem sessões **sem anotação**.
3. A coordenação abre *Pagamentos*, escolhe a semana e clica em **Exportar**: o CSV traz a parte de cada terapeuta em cada pagamento.
4. Cada terapeuta vê o seu líquido em *Meus pagamentos*.

---

## 10. Adaptar ao seu tipo de atendimento: exemplos por nicho

O sistema serve para qualquer atividade com horário marcado e valores por pessoa. Quem
instala escolhe o nicho com uma única opção (`NEXT_PUBLIC_NICHO`, veja o manual
técnico). Mudam as palavras, os estados, a ajuda e a página inicial; as
funções são as mesmas.

| Nicho | Pessoa atendida | Profissional | Atendimento | Lugar | Anotação |
|---|---|---|---|---|---|
| `psicologia-comunitaria` | usuárix | terapeutx | sessão | espaço | anotação clínica |
| `psicologia` | paciente | terapeuta | sessão | consultório | anotação clínica |
| `nutricion` | paciente | especialista | consulta | consultório | anotação de acompanhamento |
| `fisioterapia` | paciente | fisioterapeuta | sessão | sala | anotação de evolução |
| `tutorias` | estudante | professor | aula | sala de aula | anotação de progresso |
| `coaching` | cliente | coach | sessão | sala | anotação de acompanhamento |
| `generico` (padrão) | cliente | profissional | sessão | sala | anotação de acompanhamento |

### Exemplos de uso

| Tipo de atendimento | Como usa |
|---|---|
| **Centro comunitário de psicologia** | Valores diferentes por pessoa conforme a situação de cada uma, divisão 80/20 com a associação, doações ativadas e bot de WhatsApp para os comprovantes. |
| **Consultório de nutrição** | Uma especialista agenda consultas quinzenais com uma série a cada 2 semanas; a anotação de acompanhamento guarda peso e metas; ela cobra com link de pagamento antes de cada consulta. |
| **Clínica de fisioterapia** | Três salas e cinco fisioterapeutas; o calendário evita marcar duas pessoas na mesma sala; cada sessão leva uma anotação de evolução; a coordenação vê a presença por fisioterapeuta em Relatórios. |
| **Centro de aulas particulares** | Estudantes com aulas semanais em salas de aula ou em sala virtual ilimitada; as professoras confirmam a presença e escrevem uma anotação de progresso para as famílias. |
| **Coaching profissional** | Clientes com sessões semanais; cada coach cria o próprio link de pagamento; sem doações. |

> [!TIP]
> Neste manual você verá as palavras da psicologia comunitária. No seu sistema
> aparecerão as do seu nicho, inclusive no bot de WhatsApp.

### Como pedir a uma IA que ajude a editar ou adaptar o sistema ao seu negócio

Um assistente de IA (ChatGPT, Claude, Gemini, Copilot ou o que você usar) pode ajudar a
escolher cores, redigir os textos do site ou preparar as mudanças para quem
programa. Você não precisa saber programar: precisa dar **um bom contexto**.

```mermaid
flowchart LR
  A[1. Explique o seu negócio] --> B[2. Diga o que quer mudar]
  B --> C[3. Compartilhe capturas ou arquivos]
  C --> D[4. Peça o resultado em um formato claro]
  D --> E[5. Revise e teste antes de publicar]
```

**1. O que contar**

- O que você faz, quem atende e em que cidade.
- Que você usa o **Consultorio Abierto**, um sistema de código aberto para atendimento com horário marcado.
- O que quer conseguir ("que fique mais acolhedor", "que diga *paciente* e não *usuárix*").
- O que não deve mudar (por exemplo, a divisão dos pagamentos).

**2. O que compartilhar**

| Para… | Compartilhe |
|---|---|
| Cores e fontes | Uma captura do seu site e do seu logotipo |
| Textos do site | A captura da página inicial e os textos atuais |
| Ajustes que quem programa vai fazer | Os arquivos indicados no [manual técnico](manual-tecnico.md#19-como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio) |

> [!WARNING]
> Nunca compartilhe senhas, chaves (`SUPABASE_SERVICE_ROLE_KEY`, chaves do
> Stripe ou do Mercado Pago), o arquivo `.env` nem dados de pessoas atendidas.

**3. Exemplos de instruções para copiar**

- *Cores*: "Tenho um consultório de nutrição em Puebla. Meu logotipo é verde-oliva
  (#6B7A2E). Uso o Consultorio Abierto, que tem um editor com 6 cores:
  destaque, texto, fundo, cartões, bordas e texto secundário. Proponha os 6 códigos
  #RRGGBB para que o texto fique fácil de ler (contraste de 4,5 para 1 ou mais) e explique cada um."
- *Textos*: "Escreva o título, o texto principal, a missão e seis serviços para
  a página inicial de um centro de aulas particulares para alunos do ensino fundamental II. Tom próximo, sem
  exageros. Cada serviço com um título curto e uma frase."
- *Tipo de atendimento*: "Quero usar o Consultorio Abierto em uma escola de música.
  Que palavras você usaria para pessoa atendida, profissional, atendimento, lugar e anotação?"

**4. Antes de publicar**

1. Cole as cores em **Aparência** e confira a prévia: se aparecer um aviso de
   contraste, peça outra opção à IA.
2. Leia os textos em voz alta: eles precisam dizer o que você realmente oferece.
3. Passe as mudanças de código para quem programa, com a lista de revisão do
   manual técnico: nada é publicado sem teste.

---

## 11. Usar no celular

O sistema inteiro funciona no celular, no tablet e no computador, em qualquer sistema
operacional, com um navegador atualizado (Chrome, Edge, Firefox ou Safari de 2023
em diante).

| Portal de terapeutas | Painel da coordenação | Calendário |
|---|---|---|
| <img src="../img/celular/terapeuta-mis-pacientes.png" alt="Meus usuárixs no celular" width="230"> | <img src="../img/celular/admin-aprobaciones.png" alt="Aprovações no celular" width="230"> | <img src="../img/celular/admin-calendario.png" alt="Calendário no celular" width="230"> |

- **Terapeutas**: embaixo há uma barra com Agenda, Usuárixs, Confirmar e Solicitações; o resto está em ☰.
- **Coordenação**: o menu completo está em ☰.
- As tabelas largas deslizam para o lado com o dedo.

> [!TIP]
> No celular, você pode adicionar o sistema à tela inicial pelo menu
> do navegador ("Adicionar à tela inicial") e abri-lo com um toque.

---

## 12. Assistente de IA

Se a sua organização ativou o recurso, o botão **Assistente** aparece no canto inferior
direito do painel. É um chat que explica como usar o sistema e ajuda a redigir
textos (avisos, lembretes, mensagens). Ele não vê os dados do sistema nem faz
mudanças por você: diz os passos para que você mesmo faça.

| Coordenação no computador | Coordenação no celular |
|---|---|
| ![Assistente aberto no painel da coordenação](../img/escritorio/asistente.png) | <img src="../img/celular/asistente.png" alt="Assistente no celular" width="260"> |

| Terapeuta no computador | Terapeuta no celular |
|---|---|
| ![Assistente aberto no portal de terapeutas](../img/escritorio/asistente-profesional.png) | <img src="../img/celular/asistente-profesional.png" alt="Assistente do portal no celular" width="260"> |

*As capturas mostram o modo de teste: a resposta é um texto fixo, não a de um
modelo de IA. Com o assistente ativado de verdade, a resposta explica os passos.*

### 12.1 Como usar

1. Entre no seu painel e toque em **Assistente** (no celular, fica logo acima da barra inferior).
2. Escreva sua pergunta e toque em **Enviar** (ou use a tecla Enter; Shift + Enter
   quebra a linha). Com o chat vazio, você também pode tocar em uma das perguntas de
   exemplo.
3. Leia a resposta e siga os passos na sua tela.
4. Para começar do zero, toque em **Nova conversa** (a seta circular, no alto; aparece quando já há mensagens). Para
   fechar, toque no **X** ou use a tecla Esc.

A conversa não é salva: ela some quando você recarrega a página ou fecha a aba.

### 12.2 O que perguntar

| Se você é… | Exemplos |
|---|---|
| Coordenação | "Como registro um pagamento?", "O que significa Em pausa?", "Como agendo uma série semanal de sessões?", "Escreva um aviso de recesso de 24 a 26 de dezembro." |
| Terapeuta | "Como confirmo um agendamento?", "O que acontece se eu não escrever a anotação clínica?", "Me ajude a escrever um lembrete da sessão de amanhã às 17h." |
| Leitura | "O que são as vagas gratuitas do relatório?", "O que mostra o fechamento semanal?" |
| Calendário | "Como solicito um evento?", "Quem aprova minhas solicitações de evento?" |

Em outros tipos de atendimento, o assistente usa as palavras de cada um: em nutrição, "Como
mudo o valor da consulta de um paciente?"; em aulas particulares, "Escreva um aviso para os estudantes
sobre a troca de sala na quinta-feira".

### 12.3 O que ele não faz

- **Não vê os seus dados.** Não sabe quais agendamentos, pagamentos ou pessoas existem. Se você perguntar algo
  específico ("quando é a próxima sessão da Ana?"), ele diz em que tela ver isso.
- **Não faz mudanças.** Não agenda, não registra pagamentos, não aprova nem apaga nada.
- **Não dá orientação clínica** nem diagnósticos: só ajuda com o uso do sistema e
  a parte administrativa.
- **Pode errar.** Se algo não bater com o que você vê, confira o botão **?** da
  tela ou pergunte à coordenação.

> [!WARNING]
> **Não escreva dados pessoais** das pessoas atendidas (nomes, telefones,
> motivos de consulta, anotações). Dependendo de como a sua organização configurou, o que
> você escreve é enviado a um provedor de IA ou processado no servidor da
> organização; o aviso no alto do chat diz qual é o caso. Para pedir um texto, use
> espaços para preencher: "Escreva um lembrete para [nome] no dia [data]".

### 12.4 O que cada perfil vê

O assistente só explica as telas que a sua conta pode abrir, e sabe em que
tela você está.

| Perfil | O que ele explica | Se você perguntar sobre outra coisa |
|---|---|---|
| Coordenação | Todo o painel da coordenação | Pode perguntar sobre qualquer tela do painel |
| Terapeuta | Só o seu portal (agenda, confirmar, usuárixs, solicitações, pagamentos…) | Responde que isso não está disponível para a sua conta e que você deve pedir à coordenação |
| Leitura | Só relatórios | Igual |
| Calendário | Só o calendário e as solicitações de evento | Igual |

### 12.5 Se não estiver ativado ou não responder

- **Não está ativado:** só a coordenação vê o botão; ao abrir, ele explica que falta
  ativar e o que conferir. Quem ativa é quem instalou o sistema (manual técnico,
  *Assistente de IA*). O resto da equipe não vê o botão.
- **"Muitas perguntas em pouco tempo":** cada pessoa pode fazer 20 perguntas por minuto. Espere um
  minuto.
- **"O assistente não conseguiu responder":** avise quem administra o sistema; a causa
  está na configuração do provedor.

---

## 13. Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "Usuário ou senha incorretos" | Você digitou o e-mail em vez do usuário, ou há um erro de maiúsculas | Use seu **nome de usuário**; se não lembrar, pergunte à coordenação. |
| "Muitas tentativas" | Várias tentativas erradas seguidas | Espere 15 minutos ou peça uma senha temporária. |
| O e-mail de recuperação não chega | Spam ou e-mail não configurado | Olhe o spam; se não chegar, peça uma senha temporária à coordenação. |
| "O código não está correto" (duas etapas) | O código já mudou ou a hora do celular está errada | Use o código do momento e deixe a hora do celular no automático. Depois de 5 tentativas, espere 5 minutos. |
| "Sua conta está inativa" | A coordenação desativou a conta | Peça para reativar. |
| O horário que eu queria não aparece | O espaço já está ocupado | Escolha outro espaço ou a sala virtual. |
| Registrei um pagamento e ele não aparece | Está esperando aprovação | Confira *Minhas solicitações*. |
| Meu fechamento está congelado | Há sessões sem anotação | Complete as anotações em *Confirmar hoje*. |
| Não vejo o botão "Criar link de pagamento" | O pagamento online não está ativado | Quem instalou o sistema é quem ativa (manual técnico, *Pagamento online*). |
| O link diz "Cobrança não concluída" | Cartão recusado ou pagamento cancelado | Crie um link novo ou use outro meio. |
| Não vejo o botão "Assistente" | O assistente de IA não está ativado | Peça à coordenação; quem ativa é quem instalou o sistema (manual técnico, *Assistente de IA*). |

---

## 14. Perguntas frequentes

**Posso usar no celular?** Sim, veja [11](#11-usar-no-celular).

**As pessoas atendidas precisam de conta?** Não. Elas usam o site público e o WhatsApp.

**Uma terapeuta pode ver as pessoas de outras terapeutas?** Não. Ela só vê as suas.

**E se eu errar ao confirmar uma sessão?** Peça à coordenação que corrija; a mudança fica no histórico de ações.

**Os dados são apagados quando uma pessoa recebe alta?** Não. Ela fica arquivada (estado **Com alta**), com o histórico completo.

**Por que uma terapeuta não pode agendar direto?** Para que a agenda e o dinheiro passem por uma segunda revisão da coordenação.

**O pagamento online é obrigatório?** Não. É opcional, e quem decide é a organização.

**Onde vejo quanto me cabe de cada pagamento?** Em *Meus pagamentos*.

**Como mudo as palavras (paciente, sessão…)?** Escolhendo o nicho na instalação ([10](#10-adaptar-ao-seu-tipo-de-atendimento-exemplos-por-nicho)).

**Posso mudar as cores e as fontes sem programar?** Sim, em *Aparência* ([7.14](#714-aparência-cores-fontes-e-seções-da-página-inicial)).

**Posso colocar meu logotipo?** O sistema mostra a inicial do nome na cor de destaque. Para usar um logotipo em imagem, quem programa muda um arquivo (manual técnico, *Aparência*).

**O assistente de IA vê os prontuários ou pode fazer mudanças?** Não. Ele só explica como usar o sistema e ajuda a redigir textos ([12](#12-assistente-de-ia)).

**Uma IA pode me ajudar a adaptar o sistema?** Sim, com um bom contexto e revisando tudo antes de publicar ([guia](#como-pedir-a-uma-ia-que-ajude-a-editar-ou-adaptar-o-sistema-ao-seu-negócio)).

---

## 15. Idioma: como trocar e corrigir uma tradução

O aplicativo está em espanhol, inglês, chinês simplificado, japonês, português e alemão,
com variantes para a América Latina, o Reino Unido e Portugal.

**Trocar o idioma.** Use o seletor de idioma (ícone de tradução). No sistema, ele fica
na parte de baixo do menu, acima do seu nome; também aparece abaixo do formulário de
login e no rodapé do site público. Com a sessão iniciada, a escolha fica salva na sua
conta e acompanha você em qualquer aparelho ou navegador. Sem sessão, fica salva só
nesse navegador.

- Quem ainda não escolheu vê o idioma geral da plataforma, que a coordenação escolhe em
  *Configurações*. Se a coordenação não escolheu um, vale o da instalação
  ([manual técnico, *Idiomas*](manual-tecnico.md#idiomas)); se também não foi definido, é o espanhol do México.
- A coordenação pode definir o idioma de uma conta ao criá-la ou editá-la em *Usuários*
  (campo *Idioma*), para que a pessoa use o sistema no idioma dela desde o primeiro dia.
  Depois, cada pessoa troca o seu pelo seletor. Se a pessoa estiver conectada, a mudança
  chega em até 10 minutos.
- Datas e números seguem o idioma escolhido; a moeda (MXN) e o fuso horário não mudam.
- O que o sistema salva ou prepara para outra pessoa (por exemplo, o resumo de uma
  solicitação em *Aprovações*) sai no idioma geral da plataforma, não no seu.
- O bot de WhatsApp continua só em espanhol. O e-mail de recuperação de senha é o mesmo
  para toda a instalação: sai no idioma em que o modelo dele foi instalado.

**Corrigir uma tradução.** As traduções foram feitas com ajuda de IA e ainda falta uma
pessoa nativa revisá-las. Se um texto soar estranho ou estiver errado, abra uma issue no
GitHub com a tela, o texto que você vê e como deveria ficar. Quem programa corrige no
catálogo desse idioma, `web/src/idiomas/<idioma>.json` ([manual técnico, *Idiomas*](manual-tecnico.md#idiomas)).

---

## 16. Glossário

| Termo | Significado |
|---|---|
| Destaque | Cor principal de botões, links e detalhes. Muda em *Aparência*. |
| Alta / saída | Encerramento formal do processo de uma pessoa. O histórico dela é mantido. |
| Aprovação | Revisão que a coordenação faz de uma solicitação de terapeuta. |
| Assistente de IA | Chat do painel que explica como usar o sistema e ajuda a redigir textos. Não vê dados nem faz mudanças. |
| Histórico de ações | Registro de quem fez o quê e quando (mudanças, exportações, acessos). |
| Fechamento semanal | Cálculo do que cabe a cada terapeuta na semana. |
| Contraste | O quanto uma cor se distingue de outra. Com pouco contraste, o texto fica difícil de ler. |
| Valor da sessão | O que uma pessoa paga por sessão. Pode ser $0 (vaga gratuita). |
| Ficha | Prontuário de uma pessoa: dados, processo, anotações, sessões, pagamentos e documentos. |
| Admissão | Solicitação de atendimento que chega pelo formulário público. |
| Link de pagamento | Link para pagar online com Stripe ou Mercado Pago. |
| Nicho | Tipo de atendimento (psicologia, nutrição, aulas particulares…). Muda as palavras do sistema. |
| Anotação | Registro escrito depois de cada sessão (clínica, de acompanhamento, de progresso…). |
| Onboarding | Dados iniciais que faltam de uma pessoa recém-cadastrada. |
| Política de saldo | O que acontece com o dinheiro em espécie que uma terapeuta recebe (acumular ou quitar). |
| Pré-autorizar | Registrar com antecedência alguém que vai escrever pelo WhatsApp, para que o assistente faça o cadastro. |
| Divisão | Repartição de cada pagamento entre a organização e a terapeuta. |
| Série | Sessões que se repetem a cada certo número de semanas, no mesmo dia e hora. |
| Tema | Conjunto de cores, fontes e cantos que se escolhe em *Aparência*. |
| Verificação em duas etapas | Código do celular pedido além da senha. |
