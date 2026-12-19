'use client'

import { ENTITY } from '@/lib/labels'
import * as React from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts'

const TEAL   = 'var(--brand-teal, #3F6B57)'
const ORANGE = 'var(--brand-orange, #B54708)'
const GREEN  = 'var(--brand-green, #16794D)'
const MUTED  = 'var(--brand-muted, #5B6660)'

// Los colores salen del tema (Panel → Apariencia); el segundo valor es el respaldo.
const PIE_COLORS = [TEAL, ORANGE, GREEN, 'var(--brand-blue, #1F63A8)', 'var(--brand-purple, #6941C6)', MUTED, 'var(--brand-yellow, #946200)']

// ------- Bar chart: sessions per therapist -------
interface TherapistBar {
  name: string
  sesiones: number
}

export function SessionsByTherapistChart({ data }: { data: TherapistBar[] }) {
  if (!data.length) return <p className="text-sm text-brand-muted py-6 text-center">Sin datos.</p>
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 40 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--brand-border, #E1E6E0)" />
        <XAxis
          dataKey="name"
          tick={{ fontSize: 11, fill: MUTED }}
          angle={-35}
          textAnchor="end"
          interval={0}
        />
        <YAxis tick={{ fontSize: 11, fill: MUTED }} allowDecimals={false} />
        <Tooltip
          contentStyle={{
            background: 'var(--brand-surface, #FFFFFF)',
            border: '1px solid var(--brand-border, #E1E6E0)',
            borderRadius: '8px',
            fontSize: 12,
          }}
        />
        <Bar dataKey="sesiones" name={ENTITY.Sessions} fill={TEAL} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ------- Pie chart: pacientes activos vs libres -------
interface PatientPie {
  name: string
  value: number
}

export function PatientDistributionChart({ data }: { data: PatientPie[] }) {
  if (!data.length) return <p className="text-sm text-brand-muted py-6 text-center">Sin datos.</p>
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="45%"
          outerRadius={75}
          dataKey="value"
          label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
          labelLine={false}
          fontSize={11}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Tooltip
          contentStyle={{
            background: 'var(--brand-surface, #FFFFFF)',
            border: '1px solid var(--brand-border, #E1E6E0)',
            borderRadius: '8px',
            fontSize: 12,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

// ------- Bar chart: monthly income -------
interface MonthBar {
  mes: string
  ingresos: number
}

export function MonthlyIncomeChart({ data }: { data: MonthBar[] }) {
  if (!data.length) return <p className="text-sm text-brand-muted py-6 text-center">Sin datos.</p>
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--brand-border, #E1E6E0)" />
        <XAxis dataKey="mes" tick={{ fontSize: 11, fill: MUTED }} />
        <YAxis
          tick={{ fontSize: 11, fill: MUTED }}
          tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
        />
        <Tooltip
          contentStyle={{
            background: 'var(--brand-surface, #FFFFFF)',
            border: '1px solid var(--brand-border, #E1E6E0)',
            borderRadius: '8px',
            fontSize: 12,
          }}
          formatter={(v) =>
            new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(Number(v ?? 0))
          }
        />
        <Bar dataKey="ingresos" fill={GREEN} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ------- Bar chart: sessions status mix (for dashboard) -------
interface StatusBar {
  estado: string
  cantidad: number
}

export function SessionStatusChart({ data }: { data: StatusBar[] }) {
  if (!data.length) return <p className="text-sm text-brand-muted py-6 text-center">Sin datos.</p>
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 60, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="var(--brand-border, #E1E6E0)" />
        <XAxis type="number" tick={{ fontSize: 11, fill: MUTED }} allowDecimals={false} />
        <YAxis type="category" dataKey="estado" tick={{ fontSize: 11, fill: MUTED }} width={58} />
        <Tooltip
          contentStyle={{
            background: 'var(--brand-surface, #FFFFFF)',
            border: '1px solid var(--brand-border, #E1E6E0)',
            borderRadius: '8px',
            fontSize: 12,
          }}
        />
        <Bar dataKey="cantidad" fill={ORANGE} radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}
