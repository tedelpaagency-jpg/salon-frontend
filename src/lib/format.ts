export const springPresets = {
  snappy: { type: 'spring' as const, stiffness: 500, damping: 30, mass: 0.8 },
  smooth: { type: 'spring' as const, stiffness: 350, damping: 30, mass: 1 },
  gentle: { type: 'spring' as const, stiffness: 200, damping: 22, mass: 1 },
};

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format((cents || 0) / 100);
}

export const statusMeta: Record<string, { label: string; bg: string; ink: string }> = {
  pending: { label: 'Pendiente', bg: 'bg-[#fffbeb]', ink: 'text-[#92400e]' },
  confirmed: { label: 'Confirmada', bg: 'bg-[#fdf2f7]', ink: 'text-[#6b1d3e]' },
  in_progress: { label: 'En atención', bg: 'bg-[#eff6ff]', ink: 'text-[#1e40af]' },
  completed: { label: 'Por cobrar', bg: 'bg-[#f3f4f6]', ink: 'text-[#111827]' },
  paid: { label: 'Cobrada', bg: 'bg-[#dcfce7]', ink: 'text-[#14532d]' },
  rejected: { label: 'Rechazada', bg: 'bg-[#ffedea]', ink: 'text-[#831c1e]' },
  cancelled: { label: 'Cancelada', bg: 'bg-[#f3f4f6]', ink: 'text-[#5f6672]' },
};

export const roleLabels: Record<string, string> = {
  branch_superadmin: 'Superadmin',
  branch_admin: 'Admin Sucursal',
  receptionist: 'Recepcionista',
  cashier: 'Caja',
  collaborator: 'Colaborador',
};
