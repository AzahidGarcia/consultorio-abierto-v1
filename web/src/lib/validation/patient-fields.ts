import { z } from 'zod'

// Shared field validators for patient data across create (POST /api/patients),
// update (PATCH /api/patients/[id]), and intake (POST /api/intake) routes.
// max(120) on age_range is a STRING LENGTH limit — the field stores free text
// like "32 años" or legacy ranges like "56-65", never a numeric value.

export const patientPhone = z.string().min(7).max(30)
export const patientAgeRange = z.string().max(120).nullable().optional()
export const patientSessionFee = z.number().min(0).max(50000)
export const patientEmergencyPhone = z.string().min(7).max(30)
