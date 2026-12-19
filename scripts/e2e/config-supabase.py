"""Ajusta supabase/config.toml (recién creado con `supabase init`) para las
pruebas de punta a punta en CI:
  - apaga el seed automático: la primera prueba crea la cuenta en /instalar
    sobre una base vacía, y el seed se carga después con psql;
  - usa http://127.0.0.1:3000 como sitio (enlaces de los correos);
  - activa la verificación en dos pasos (TOTP), como en Supabase en la nube.
Uso: python3 scripts/e2e/config-supabase.py supabase/config.toml
"""
import re
import sys

ruta = sys.argv[1]
texto = open(ruta, encoding="utf-8").read()

def cambiar_en_seccion(texto, seccion, clave, valor):
    # Busca la sección [seccion] y cambia (o agrega) `clave = valor` dentro de ella
    patron = re.compile(r"(^\[" + re.escape(seccion) + r"\]\n)(.*?)(?=^\[|\Z)", re.S | re.M)
    m = patron.search(texto)
    if not m:
        return texto + f"\n[{seccion}]\n{clave} = {valor}\n"
    cuerpo = m.group(2)
    linea = re.compile(r"^" + re.escape(clave) + r"\s*=.*$", re.M)
    cuerpo = linea.sub(f"{clave} = {valor}", cuerpo) if linea.search(cuerpo) else f"{clave} = {valor}\n" + cuerpo
    return texto[: m.start(2)] + cuerpo + texto[m.end(2):]

texto = cambiar_en_seccion(texto, "db.seed", "enabled", "false")
# Verificación en dos pasos (TOTP): en Supabase en la nube viene activa
texto = cambiar_en_seccion(texto, "auth.mfa.totp", "enroll_enabled", "true")
texto = cambiar_en_seccion(texto, "auth.mfa.totp", "verify_enabled", "true")
texto = cambiar_en_seccion(texto, "auth", "site_url", '"http://127.0.0.1:3000"')
texto = cambiar_en_seccion(texto, "auth", "additional_redirect_urls", '["http://127.0.0.1:3000/**"]')
open(ruta, "w", encoding="utf-8").write(texto)
print("config.toml listo para pruebas")
