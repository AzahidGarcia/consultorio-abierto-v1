import { NextResponse } from 'next/server'
import { getProfile } from '@/lib/auth'
import { revisarConfigPagos, NOMBRE_VISIBLE_PROVEEDOR } from '@/lib/pagos-en-linea/config'
import { proveedorActivo } from '@/lib/pagos-en-linea'
import { getT } from '@/lib/idiomas/servidor'

// GET /api/pagos-en-linea/estado
// Dice si el pago en línea está encendido, para que el panel muestre (o no)
// el botón "Liga de pago". Solo para cuentas con sesión. Nunca devuelve
// valores de variables: solo el proveedor y, a coordinación, los NOMBRES
// de las variables que faltan.
export async function GET() {
  const { t } = await getT()
  const profile = await getProfile()
  if (!profile || !profile.is_active) {
    return NextResponse.json({ error: t('No autorizado.') }, { status: 401 })
  }
  const estado = revisarConfigPagos(process.env)
  const activo = proveedorActivo() !== null
  return NextResponse.json({
    activo,
    proveedor: estado.proveedor === 'desactivado' ? null : NOMBRE_VISIBLE_PROVEEDOR[estado.proveedor],
    // Solo coordinación necesita saber qué falta configurar
    faltan: profile.role === 'superadmin' ? estado.faltan : [],
  })
}
