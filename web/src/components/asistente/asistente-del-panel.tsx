// ============================================================
// Monta el asistente en un panel (componente de servidor).
//
// Lee la configuración aquí, en el servidor, y al navegador solo le pasa
// datos seguros: si está activo, si el proceso es local y, para
// administración, el aviso de qué variable falta (nombres, nunca valores).
// La llave del proveedor nunca sale del servidor.
//
// Sin proveedor configurado:
//   - coordinación (superadmin) ve el botón con instrucciones para activarlo;
//   - el resto del equipo no ve el botón.
// ============================================================

import { leerConfigAsistente } from '@/lib/asistente/nucleo'
import { sugerenciasAsistente } from '@/lib/asistente/contexto'
import type { UserRole } from '@/types/database'
import { Asistente } from './asistente'

export function AsistenteDelPanel({ rol }: { rol: UserRole }) {
  const config = leerConfigAsistente(process.env)
  const esAdministracion = rol === 'superadmin'
  if (!config.listo && !esAdministracion) return null

  return (
    <Asistente
      activo={config.listo}
      procesoLocal={config.local}
      aviso={esAdministracion ? config.aviso : null}
      sugerencias={sugerenciasAsistente(rol)}
    />
  )
}
