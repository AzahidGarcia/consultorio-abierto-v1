<!-- fuente: docs/DECISIONES.md 876cbe0ecc0a -->
# Decisões padrão

[Español](../DECISIONES.md) · [English](../en/DECISIONES.md) · [简体中文](../zh-CN/DECISIONES.md) · [日本語](../ja/DECISIONES.md) · **Português** · [Deutsch](../de/DECISIONES.md)

> Se alguma frase soar estranha, abra uma issue com a correção.

Como o Consultorio Abierto vem configurado ao ser instalado e por quê. Cada decisão
pode ser mudada sem mexer no código (salvo quando indicado); aqui se explica onde.
Regra geral: **o valor padrão é o mais seguro**, e quem instala decide se
quer abri-lo.

| # | Decisão | Valor padrão | Onde se muda |
|---|---|---|---|
| 1 | Tipo de atendimento | `generico` | `NEXT_PUBLIC_NICHO` (e `NICHO` do bot) |
| 2 | Pagamento online | Desativado | `PAGOS_EN_LINEA` e chaves do provedor |
| 3 | Menores de 18 anos no formulário público | Não são aceitos online | `NEXT_PUBLIC_ACEPTA_MENORES=true` |
| 4 | CSV de pessoas atendidas | Sem motivo, anotações nem contato de emergência | `EXPORTAR_DATOS_SENSIBLES=true` |
| 5 | Primeira conta da coordenação | Só com `CLAVE_INSTALACION` em `/instalar` | Variável da hospedagem |
| 6 | Instalação do banco | Um arquivo SQL para colar | `supabase/instalacion-completa.sql` |
| 7 | Hospedagem e provedores | Quem escolhe é quem instala | README, "Onde publicar" |
| 8 | Backups automáticos | Desativados | Secrets `RESPALDO_DB_URL` e `RESPALDO_CLAVE` no GitHub |
| 9 | Bibliotecas do bot | Atualizadas para versões com correções | `bot/requirements.txt` |
| 10 | Aviso de privacidade | Modelo | Variáveis de dados legais e revisão de um advogado |
| 11 | Ordem das branches | `refactor/logica-central` → `auditoria-calidad-2026-12` → `docs-manuales-cuentas` | (já integradas à `main`) |

---

## 1. Nicho genérico por padrão

**Por quê:** o sistema nasceu para uma organização de psicologia comunitária,
mas a maioria de quem instala não é uma. Com `generico`, ele fala em "clientes",
"profissionais", "sessões" e "salas", que servem para quase qualquer atividade
com horário marcado. A linguagem original foi mantida como `psicologia-comunitaria`.

- Não muda o banco de dados: as tabelas continuam se chamando `patients`,
  `therapists` etc. O nicho só muda o que se lê na tela.
- O que distingue o sistema se mantém em todos os nichos: valor por pessoa
  (inclusive gratuito) e divisão entre organização e profissional. Para quem
  atende por conta própria, basta colocar a porcentagem do profissional em 100.
- As doações só aparecem em `psicologia-comunitaria` (ou com
  `NEXT_PUBLIC_DONATIVOS_ACTIVOS=true`).

## 2. O pagamento online vem desativado

**Por quê:** cobrar online implica abrir conta em um provedor, aceitar as
taxas e os termos dele e lidar com reembolsos. Essa decisão é de quem opera, não do
software. Desativado, o sistema funciona por completo com dinheiro e transferência.

Como foi projetado para que ativá-lo seja seguro:
- Se faltar uma chave, o sistema não cai: fica sem pagamento online e registra isso
  no log (só nomes de variáveis).
- O pagamento é registrado **só** quando o provedor confirma, com assinatura
  verificada e o valor exato; nunca pelo que o navegador disser.
- É registrado com a regra central de pagamentos (`registrarPago`), com a mesma
  divisão de uma transferência, e não se duplica se a notificação se repetir.
- As pessoas atendidas não precisam de conta: recebem um link.
- Sem SDKs (só `fetch` e `node:crypto`): menos dependências para manter.

## 3. Menores de idade: não são aceitos online por padrão

**Por quê:** no México, tratar dados de saúde de uma pessoa menor de idade
exige o consentimento de quem exerce o poder familiar ou a tutela, e o
formulário público não consegue comprovar a idade nem o vínculo. Por padrão, a
opção "< 18" não aparece e o formulário pede que se entre em contato com a organização, que
pode cadastrar a pessoa no painel depois de falar com o responsável.

Com `NEXT_PUBLIC_ACEPTA_MENORES=true`, o formulário aceita menores e **exige**
nome e telefone da mãe, do pai ou do responsável legal e a caixa de consentimento marcada; o
servidor valida isso mesmo que alguém contorne o formulário, e a data do
consentimento fica salva (`guardian_consent_at`). Consulte um advogado antes de ativar.

## 4. CSV sem dados sensíveis por padrão

**Por quê:** um arquivo baixado sai do alcance das permissões e do log de auditoria do
sistema: pode ser reenviado, ficar em um notebook ou em uma pasta compartilhada.
O CSV de pessoas atendidas traz o necessário para operar (nome, contato,
estado, valor da sessão, profissional) e deixa de fora o motivo da consulta, as notas da
coordenação e o contato de emergência. Com `EXPORTAR_DATOS_SENSIBLES=true`, eles são
incluídos. Só a coordenação pode exportar, e cada exportação fica registrada.

## 5. Primeira conta com chave de instalação

**Por quê:** um sistema recém-publicado não tem contas. Se `/instalar`
deixasse criar a primeira sem mais nada, qualquer pessoa que achasse a URL antes de você
ficaria com o controle. Por isso ele pede `CLAVE_INSTALACION` (que só quem
configurou a hospedagem conhece), limita as tentativas e desaparece assim que existe
uma conta da coordenação.

## 6. Instalação do banco em um único arquivo

**Por quê:** a CLI do Supabase exige terminal e Docker. Colar um arquivo no
SQL Editor, não. O arquivo é gerado a partir de `supabase/migrations/` e o CI confere se
está em dia. Ele traz um `COMMIT` entre as migrações porque o SQL Editor manda tudo
como uma única consulta e alguns valores novos de enums precisam ser confirmados antes
do uso. Foi testado no Postgres 16 das duas formas (de uma vez e instrução por instrução).

## 7. Hospedagem e provedores: quem escolhe é quem instala

O projeto funciona em qualquer hospedagem de Node.js. O README resume o que
dizem hoje os planos gratuitos, com a fonte. Atenção: o plano gratuito da Vercel é
só para uso pessoal ou não comercial, segundo os termos dela.

## 8. Backups automáticos desativados

**Por quê:** eles guardam dados de saúde. O fluxo `respaldo.yml` não faz nada até
que os secrets dele sejam adicionados; quando ativado, criptografa cada backup com uma
senha que só você conhece e o mantém por 7 dias. Use só em um repositório
privado. O Supabase Free não faz backups: veja `docs/OPERACION.md`.

## 9. Bibliotecas do bot

`Pillow` e `python-multipart` foram removidos (o bot não os usa: menos superfície de
ataque), e `fastapi` foi atualizado para a 0.125, `starlette` para a 0.50 e
`python-dotenv` para a 1.2.4, para receber as correções de segurança. O CI instala as
dependências e importa o bot para comprovar que ele inicia. Antes de colocá-lo em
produção, teste um fluxo real com o WhatsApp no seu ambiente de testes: o bot
ainda não tem testes de fluxo.

## 10. Aviso de privacidade: modelo

`/aviso-de-privacidad` é um modelo para a Ley Federal de Protección de
Datos Personales en Posesión de los Particulares (LFPDPPP, a lei mexicana de proteção de dados no setor privado).
É preenchido com variáveis
(`NEXT_PUBLIC_RAZON_SOCIAL`, `NEXT_PUBLIC_DOMICILIO`, `NEXT_PUBLIC_CORREO_PRIVACIDAD`)
e **deve ser revisado por um advogado** antes de abrir ao público. `/instalar` avisa
enquanto ele continuar com os valores de exemplo.

## 11. Ordem das branches

As três branches de trabalho anterior eram lineares (cada uma saía da anterior),
então foram integradas nessa ordem, sem conflitos: lógica central, auditoria de
qualidade e manuais com contas. O trabalho de nichos, pagamento online e instalação
foi feito por cima e entrou na `main` com o CI verde.

## 12. Identidade visual própria e editor de aparência

O projeto nasceu de um sistema real com marca própria. Para que a versão
aberta não copie essa identidade, ela foi trocada por uma neutra: tema claro "Sálvia",
fontes livres do Google, marca com a inicial do nome e textos de exemplo
novos. Além disso, cada instalação pode mudar sua aparência sem programar em
**Painel → Aparência** (5 temas, 6 cores, 2 fontes, cantos e ordem das
seções da página inicial).

- Fica salva em `system_config` (chave `apariencia`) para não criar outra tabela; a
  migração 049 deixa o público ler só essa chave.
- Os valores passam sempre por `normalizarApariencia`: só cores `#RRGGBB` e
  opções fixas chegam ao CSS.
- Os nomes de classes `brand-teal`, `brand-purple`… foram mantidos para não
  mexer em centenas de arquivos; quem decide a cor é o tema.
- O site lê a aparência com uma cópia de 10 segundos, para não consultar o
  banco a cada visita.
