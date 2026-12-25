<!-- fuente: docs/correos/README.md 191feea0b2b5 -->
# Modelo de e-mail em espanhol

[Español](../../correos/README.md) · [English](../../en/correos/README.md) · [简体中文](../../zh-CN/correos/README.md) · [日本語](../../ja/correos/README.md) · **Português** · [Deutsch](../../de/correos/README.md)

> Se alguma frase soar estranha, abra uma issue com a correção.

O sistema só manda um e-mail de conta: o de **Esqueci minha senha**
(quem cria as contas é a coordenação, e elas não precisam de confirmação por e-mail).

## Como instalar

1. Supabase → *Authentication* → *Emails* (*Email Templates*) → **Reset password**.
2. Assunto: `Crea una contraseña nueva`. Corpo: cole `recuperar-contrasena.html`.
3. Supabase → *Authentication* → *URL Configuration*:
   - **Site URL**: o endereço do sistema (por exemplo `https://tu-dominio.org`).
   - **Redirect URLs**: adicione `https://tu-dominio.org/**` (e `http://localhost:3000/**` para desenvolvimento).

Sem o passo 3, o Supabase troca o destino pela *Site URL* e o link fica quebrado.

## Por que funciona em qualquer aparelho

A página `/recuperar` pede o e-mail com destino `…/auth/confirm`. O modelo
monta o link com `{{ .RedirectTo }}` e acrescenta `token_hash` e `type`. A
rota `/auth/confirm` valida o token no servidor e abre `/cambiar-contrasena`.

Se você não instalar o modelo, o e-mail padrão (em inglês) também funciona,
mas só no mesmo navegador em que foi solicitado.

## Antes de ir para produção: SMTP próprio

O serviço de e-mail que vem com o Supabase só entrega para os endereços da equipe do
projeto no Supabase, e apenas alguns por hora: suas terapeutas **não** vão receber.
Configure um SMTP próprio (grátis) como explica o manual técnico, seção *E-mail*.
Enquanto isso, a coordenação pode definir uma senha temporária em
*Contas do sistema*.
