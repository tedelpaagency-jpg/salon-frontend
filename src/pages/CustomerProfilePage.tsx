import { ArrowLeft, CalendarDays, CreditCard, Mail, Package, Phone, Scissors, Sparkles, Tag, User } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

const STATUS_LABELS: Record<string, string> = {
  pending_approval: 'Por confirmar',
  confirmed: 'Confirmada',
  in_progress: 'En atención',
  completed: 'Finalizada',
  rejected: 'Rechazada',
};

export default function CustomerProfilePage() {
  const { customerId } = useParams();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'appointments' | 'spa' | 'products' | 'sales' | 'loyalty'>('appointments');

  const load = useCallback(async () => {
    if (!customerId) return;
    try {
      setData(await api<any>(`/customers/${customerId}/profile`));
    } catch (err: any) {
      toast.error(err.message || 'No se pudo cargar el perfil del cliente');
    }
  }, [customerId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onRealtime = () => void load();
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [load]);

  if (!data) {
    return <div className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>Cargando perfil del cliente...</div>;
  }

  const { customer, appointments = [], sales = [], products_purchased = [], loyalty = [], treatment_packages = [] } = data;
  const initials = (customer.full_name || 'CL')
    .split(' ')
    .map((n: string) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/clientes"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline"
          style={{ color: 'var(--theme-primary-dark)' }}
        >
          <ArrowLeft className="w-4 h-4" /> Volver a Clientes
        </Link>
        <Link
          to="/crm"
          className="h-8 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}
        >
          Ir al Kanban CRM
        </Link>
      </div>

      {/* Customer Header Card */}
      <section className="rounded-2xl border p-5 md:p-6 space-y-5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-2xl font-bold text-lg flex items-center justify-center shrink-0 text-white"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[22px] md:text-[26px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
                  {customer.full_name}
                </h1>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase"
                  style={{ backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' }}
                >
                  CRM: {customer.crm_stage || 'nuevo'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] mt-1" style={{ color: 'var(--theme-text-muted)' }}>
                {customer.phone && (
                  <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {customer.phone}</span>
                )}
                {customer.email && (
                  <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {customer.email}</span>
                )}
                {customer.tax_id && (
                  <span className="inline-flex items-center gap-1"><Tag className="w-3.5 h-3.5" /> RFC/ID: {customer.tax_id}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {(customer.notes || customer.crm_notes) && (
          <div className="rounded-xl border p-3.5 text-[13px] space-y-1" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            {customer.crm_notes && (
              <div><strong style={{ color: 'var(--theme-primary-deep)' }}>Seguimiento CRM:</strong> {customer.crm_notes}</div>
            )}
            {customer.notes && (
              <div><strong style={{ color: 'var(--theme-primary-deep)' }}>Notas de ficha:</strong> {customer.notes}</div>
            )}
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Total invertido</div>
            <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
              {formatMoney(customer.total_spent_cents || 0)}
            </div>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Citas y servicios</div>
            <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
              {customer.appointments_count || 0}
            </div>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Productos comprados</div>
            <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
              {products_purchased.length}
            </div>
          </div>
          <div className="rounded-xl border p-3.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            <div className="text-[11px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Puntos de lealtad</div>
            <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
              {customer.loyalty_points || 0} pts
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="inline-flex flex-wrap p-1 rounded-xl gap-1 border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
        {[
          { id: 'appointments', label: `Citas y Servicios (${appointments.length})`, icon: Scissors },
          { id: 'spa', label: `Spa y Paquetes (${treatment_packages.length})`, icon: Sparkles },
          { id: 'products', label: `Productos (${products_purchased.length})`, icon: Package },
          { id: 'sales', label: `Pagos y Tickets (${sales.length})`, icon: CreditCard },
          { id: 'loyalty', label: `Lealtad (${loyalty.length})`, icon: Sparkles },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className="px-3.5 py-1.5 text-[12px] font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={active ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <section className="rounded-2xl border p-4 md:p-5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
        {tab === 'appointments' && (
          <div className="space-y-2.5">
            {appointments.length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>Sin citas registradas.</p>
            ) : (
              appointments.map((a: any) => (
                <div key={a.id} className="rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <div className="space-y-0.5">
                    <div className="text-[14px] font-semibold flex items-center gap-2">
                      <CalendarDays className="w-4 h-4" style={{ color: 'var(--theme-primary-dark)' }} />
                      {a.service?.name || 'Servicio'}
                    </div>
                    <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                      {new Date(a.scheduled_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })} · {a.professional?.name || 'Especialista'} · {a.branch?.name || ''}
                    </div>
                    {a.notes && <div className="text-[12px] italic" style={{ color: 'var(--theme-primary-deep)' }}>Nota: {a.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                      {STATUS_LABELS[a.status] || a.status}
                    </span>
                    <span className="text-[14px] font-bold tabular-nums">{formatMoney(a.service?.price_cents || 0)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'spa' && (
          <div className="space-y-3">
            {treatment_packages.length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>
                Sin paquetes de tratamiento registrados.
              </p>
            ) : (
              treatment_packages.map((cp: any) => (
                <div key={cp.id} className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[14px] font-bold">{cp.package?.name || 'Tratamiento Spa'}</div>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                      {cp.sessions_used} / {cp.total_sessions} sesiones
                    </span>
                  </div>
                  {cp.notes && <div className="text-[12px] italic" style={{ color: 'var(--theme-text-muted)' }}>{cp.notes}</div>}
                  {(cp.sessions || []).length > 0 && (
                    <div className="space-y-1 pt-2 border-t text-[12px]" style={{ borderColor: 'var(--theme-border)' }}>
                      {cp.sessions.map((s: any) => (
                        <div key={s.id} className="flex justify-between gap-2">
                          <span>Sesión #{s.session_number} · {s.performer?.name || 'Especialista'} {s.clinical_notes ? `— ${s.clinical_notes}` : ''}</span>
                          <span className="tabular-nums shrink-0" style={{ color: 'var(--theme-text-muted)' }}>
                            {new Date(s.performed_at).toLocaleDateString('es-MX')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-2.5">
            {products_purchased.length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>Aún no ha comprado productos.</p>
            ) : (
              products_purchased.map((p: any) => (
                <div key={p.id} className="rounded-xl border p-3.5 flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <div>
                    <div className="text-[14px] font-semibold">{p.item_name} <span className="text-[12px] font-normal">× {p.quantity}</span></div>
                    <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                      {p.paid_at ? new Date(p.paid_at).toLocaleDateString('es-MX', { dateStyle: 'medium' }) : ''} · {p.branch_name || ''} {p.professional_name ? `· Vendió: ${p.professional_name}` : ''}
                    </div>
                  </div>
                  <span className="text-[14px] font-bold tabular-nums">{formatMoney(p.net_total_cents || 0)}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'sales' && (
          <div className="space-y-3">
            {sales.length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>Sin tickets registrados en caja.</p>
            ) : (
              sales.map((s: any) => (
                <div key={s.id} className="rounded-xl border p-3.5 space-y-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="font-bold">Ticket #{s.id} · {s.payment_method || 'Caja'}</span>
                    <span className="font-bold tabular-nums">{formatMoney(s.total_cents || 0)}</span>
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                    {s.paid_at ? new Date(s.paid_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : ''} · {s.branch?.name || ''}
                  </div>
                  <div className="space-y-1 pt-1 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                    {(s.items || []).map((it: any) => (
                      <div key={it.id} className="flex justify-between text-[12px]">
                        <span>{it.item_name} × {it.quantity}</span>
                        <span className="tabular-nums">{formatMoney(it.net_total_cents || 0)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'loyalty' && (
          <div className="space-y-2">
            {loyalty.length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>Sin movimientos de puntos.</p>
            ) : (
              loyalty.map((l: any) => (
                <div key={l.id} className="rounded-xl border p-3 flex items-center justify-between text-[13px]" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4" style={{ color: 'var(--theme-primary-dark)' }} />
                    <span>{l.reason || l.type || 'Movimiento de puntos'}</span>
                  </div>
                  <span className="font-bold tabular-nums">{l.points > 0 ? `+${l.points}` : l.points} pts</span>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
