<!-- fuente: docs/correos/README.md 7560c240adb5 -->
# 西班牙语邮件模板

[Español](../../correos/README.md) · [English](../../en/correos/README.md) · **简体中文** · [日本語](../../ja/correos/README.md) · [Português](../../pt-BR/correos/README.md) · [Deutsch](../../de/correos/README.md)

> 如果哪里读起来别扭，欢迎提 issue 告诉我们怎么改。

系统只会发一种账号邮件：**忘记密码**（账号由行政人员创建，不需要确认邮箱）。

## 安装方法

1. Supabase → *Authentication* → *Emails*（*Email Templates*）→ **Reset password**。
2. 主题：`Crea una contraseña nueva`。正文：粘贴 `recuperar-contrasena.html`。
3. Supabase → *Authentication* → *URL Configuration*：
   - **Site URL**：系统的地址（例如 `https://tu-dominio.org`）。
   - **Redirect URLs**：添加 `https://tu-dominio.org/**`（开发环境再加 `http://localhost:3000/**`）。

不做第 3 步的话，Supabase 会把目标地址换成 *Site URL*，链接就用不了。

## 为什么在任何设备上都能用

`/recuperar` 页面申请邮件时，目标地址是 `…/auth/confirm`。模板用 `{{ .RedirectTo }}` 拼出链接，再加上 `token_hash` 和 `type`。`/auth/confirm` 路由在服务器上验证 token，然后打开 `/cambiar-contrasena`。

不安装模板的话，默认邮件（英文）也能用，但只能在当初提出申请的那个浏览器里打开。

## 上线之前：配置自己的 SMTP

Supabase 自带的邮件只发给该 Supabase 项目的团队成员，而且每小时只有寥寥几封：你的治疗师**收不到**。请按技术手册“邮件”一节的说明，配置自己的 SMTP（免费）。在那之前，行政人员可以在“系统账号”里设置临时密码。
