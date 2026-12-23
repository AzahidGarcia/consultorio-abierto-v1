declare namespace NodeJS {
  interface ProcessEnv {
    // Opcional: si falta se usa NEXT_PUBLIC_SUPABASE_URL
    SUPABASE_URL?: string
    SUPABASE_SERVICE_ROLE_KEY: string
    NEXT_PUBLIC_SUPABASE_URL: string
    NEXT_PUBLIC_SUPABASE_ANON_KEY: string
    NEXT_PUBLIC_SITE_URL: string
    NEXT_PUBLIC_WHATSAPP_COORDINATOR: string
    NEXT_PUBLIC_BOT_URL: string
    BOT_DEMO_TOKEN: string
    // Nicho y marca (opcionales; ver src/config/nichos.ts y src/config/site.ts)
    NEXT_PUBLIC_NICHO?: string
    NEXT_PUBLIC_NOMBRE_ORGANIZACION?: string
    NEXT_PUBLIC_RAZON_SOCIAL?: string
    NEXT_PUBLIC_ESLOGAN?: string
    NEXT_PUBLIC_DESCRIPCION?: string
    NEXT_PUBLIC_CIUDAD?: string
    NEXT_PUBLIC_CORREO_CONTACTO?: string
    NEXT_PUBLIC_DOMICILIO?: string
    NEXT_PUBLIC_CORREO_PRIVACIDAD?: string
    NEXT_PUBLIC_INSTAGRAM_URL?: string
    NEXT_PUBLIC_DONATIVOS_ACTIVOS?: string
    NEXT_PUBLIC_DONATIVOS_CORREO?: string
    NEXT_PUBLIC_DONATIVOS_BENEFICIARIO?: string
    NEXT_PUBLIC_DONATIVOS_BANCO?: string
    NEXT_PUBLIC_DONATIVOS_CLABE?: string
    NEXT_PUBLIC_DONATIVOS_CUENTA?: string
    // Instalación, pago en línea y privacidad (opcionales)
    CLAVE_INSTALACION?: string
    PAGOS_EN_LINEA?: string
    PAGOS_MONEDA?: string
    STRIPE_SECRET_KEY?: string
    STRIPE_WEBHOOK_SECRET?: string
    MERCADOPAGO_ACCESS_TOKEN?: string
    MERCADOPAGO_WEBHOOK_SECRET?: string
    // Asistente de IA del panel (opcional; ver src/lib/asistente/nucleo.ts)
    ASISTENTE_PROVEEDOR?: string
    ASISTENTE_MODELO?: string
    ASISTENTE_LLAVE?: string
    ASISTENTE_URL?: string
    ASISTENTE_MAX_TOKENS?: string
    NEXT_PUBLIC_ACEPTA_MENORES?: string
    EXPORTAR_DATOS_SENSIBLES?: string
    DATABASE_URL: string
    NODE_ENV: 'development' | 'production' | 'test'
  }
}
