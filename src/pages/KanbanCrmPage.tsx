import { Calendar, Clock, Globe, GripVertical, MessageSquare, Phone, Plus, Radio, Search, Sparkles, Store, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

const ATTENTION_COLUMNS = [
  { id: 'pending_approval', title: 'Por Confirmar', hint: 'Reservas nuevas o pendientes' },
  { id: 'confirmed', title: 'En Espera', hint: 'Confirmadas para hoy' },
  { id: 'in_progress', title: 'En Atención', hint: 'Siendo atendidos ahora' },
  { id: 'completed', title: 'Listo para Caja', hint: 'Servicio terminado' },
];

const CRM_COLUMNS = [
  { id: 'nuevo', title: 'Nuevo Lead', hint: 'Primer contacto o registro' },
  { id: 'contactado', title: 'Contactado', hint: 'Seguimiento por WhatsApp/tel' },
  { id: 'agendado', title: 'Cita Agendada', hint: 'Ya tiene reserva activa' },
  { id: 'frecuente', title: 'Frecuente / VIP', hint: 'Clientes recurrentes' },
  { id: 'recuperar', title: 'Por Recuperar', hint: 'Sin visita reciente' },
];

export default function KanbanCrmPage() {
  const { currentBranch, impersonating } = useAuth();
  const [board, setBoard] = useState<'attention' | 'crm'>('attention');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const [leadModal, setLeadModal] = useState(false);
  const [leadForm, setLeadForm] = useState({
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    crm_stage: 'nuevo',
    crm_notes: '',
  });
  const [notesModal, setNotesModal] = useState<any>(null);
  const [apptDetail, setApptDetail] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [availability, setAvailability] = useState<any[]>([]);
  const [walkInModal, setWalkInModal] = useState(false);
  const [walkInMode, setWalkInMode] = useState<'new' | 'existing'>('new');
  const [walkInForm, setWalkInForm] = useState({
    customer_id: '',
    first_name: '',
    last_name: '',
    phone: '',
    service_id: '',
    professional_id: '',
    status: 'in_progress',
    notes: '',
  });

  const loadData = useCallback(async () => {
    try {
      const [agendaRes, crmRes] = await Promise.all([
        api<any>(`/agenda?date=${date}&view=day`),
        api<any>('/crm/kanban'),
      ]);
      setAppointments(agendaRes.appointments || []);
      setServices(agendaRes.services || []);
      setProfessionals(agendaRes.professionals || []);
      setAvailability(agendaRes.professionals_availability || []);
      setCustomers(crmRes.customers || []);
      setWalkInForm((p) => ({
        ...p,
        service_id: p.service_id || String(agendaRes.services?.[0]?.id || ''),
        professional_id: p.professional_id || String(agendaRes.professionals?.[0]?.id || ''),
        customer_id: p.customer_id || String(crmRes.customers?.[0]?.id || ''),
      }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [date, currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const onRealtime = () => {
      void loadData();
    };
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [loadData]);

  const moveAppointment = async (apptId: number, targetStatus: string) => {
    const existing = appointments.find((a) => a.id === apptId);
    if (!existing || existing.status === targetStatus) return;

    setAppointments((prev) => prev.map((a) => (a.id === apptId ? { ...a, status: targetStatus } : a)));
    try {
      const res = await api<{ message: string }>(`/appointments/${apptId}/status`, {
        method: 'POST',
        body: { status: targetStatus },
      });
      toast.success(res.message);
    } catch (err: any) {
      toast.error(err.message);
      await loadData();
    }
  };

  const moveCustomerStage = async (customerId: number, targetStage: string, notes?: string) => {
    const existing = customers.find((c) => c.id === customerId);
    if (!existing) return;
    if (existing.crm_stage === targetStage && notes === undefined) return;

    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId ? { ...c, crm_stage: targetStage, ...(notes !== undefined ? { crm_notes: notes } : {}) } : c
      )
    );

    try {
      const res = await api<{ message: string }>(`/crm/customers/${customerId}/stage`, {
        method: 'PATCH',
        body: {
          crm_stage: targetStage,
          ...(notes !== undefined ? { crm_notes: notes } : {}),
        },
      });
      toast.success(res.message);
    } catch (err: any) {
      toast.error(err.message);
      await loadData();
    }
  };

  const createLead = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/crm/customers', {
        method: 'POST',
        body: leadForm,
      });
      toast.success(res.message);
      setLeadModal(false);
      setLeadForm({ first_name: '', last_name: '', phone: '', email: '', crm_stage: 'nuevo', crm_notes: '' });
      await loadData();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveCustomerNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notesModal) return;
    await moveCustomerStage(notesModal.id, notesModal.crm_stage || 'nuevo', notesModal.crm_notes || '');
    setNotesModal(null);
  };

  const createWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        customer_id: walkInMode === 'existing' ? Number(walkInForm.customer_id) : null,
        first_name: walkInMode === 'new' ? walkInForm.first_name : null,
        last_name: walkInMode === 'new' ? walkInForm.last_name : null,
        phone: walkInMode === 'new' ? walkInForm.phone : null,
        service_id: Number(walkInForm.service_id),
        professional_id: Number(walkInForm.professional_id),
        status: walkInForm.status,
        notes: walkInForm.notes,
      };
      const res = await api<{ message: string }>('/appointments/walk-in', {
        method: 'POST',
        body: payload,
      });
      toast.success(res.message);
      setWalkInModal(false);
      setWalkInForm((p) => ({ ...p, first_name: '', last_name: '', phone: '', notes: '' }));
      await loadData();
    } catch (err: any) {
      toast.error(err.message || 'No se pudo registrar la atención');
    }
  };

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.full_name?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
              CRM y Proceso de Atención
            </h1>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border"
              style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}
            >
              <Radio className="w-3 h-3 animate-pulse" /> Tiempo real
            </span>
          </div>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Arrastra y suelta las tarjetas entre columnas para actualizar el estado al instante en todo el equipo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl gap-1 border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
            <button
              type="button"
              onClick={() => setBoard('attention')}
              className="px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
              style={
                board === 'attention'
                  ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' }
                  : { color: 'var(--theme-text-muted)' }
              }
            >
              Proceso de Atención
            </button>
            <button
              type="button"
              onClick={() => setBoard('crm')}
              className="px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
              style={
                board === 'crm'
                  ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' }
                  : { color: 'var(--theme-text-muted)' }
              }
            >
              CRM Clientes ({customers.length})
            </button>
          </div>

          {board === 'attention' ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--theme-text-muted)' }} />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-9 pl-8 pr-3 rounded-xl border text-[12px] font-medium tabular-nums"
                  style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
                />
              </div>
              <button
                type="button"
                onClick={() => setWalkInModal(true)}
                className="h-9 px-3.5 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--theme-primary-dark)' }}
              >
                <Plus className="w-4 h-4" /> Walk-in (Sin cita)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setLeadModal(true)}
              className="h-9 px-3.5 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              <Plus className="w-4 h-4" /> Nuevo Lead
            </button>
          )}
        </div>
      </div>

      {/* BOARD 1: LIVE ATTENTION PROCESS KANBAN */}
      {board === 'attention' ? (
        <div className="space-y-4">
          {availability.length > 0 && (
            <div className="rounded-2xl border p-3.5 flex flex-wrap items-center gap-2" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
              <span className="text-[12px] font-bold mr-1" style={{ color: 'var(--theme-text)' }}>
                Disponibilidad ahora:
              </span>
              {availability.map((p) => (
                <div
                  key={p.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px]"
                  style={{
                    backgroundColor: p.available_now ? '#ecfdf5' : 'var(--theme-surface-soft)',
                    borderColor: p.available_now ? '#a7f3d0' : 'var(--theme-border)',
                    color: p.available_now ? '#065f46' : 'var(--theme-primary-deep)',
                  }}
                >
                  <span className={`w-2 h-2 rounded-full ${p.available_now ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <span className="font-semibold">{p.name}</span>
                  <span className="text-[11px] opacity-90">
                    {p.available_now
                      ? p.next_appointment_at
                        ? `· Libre hasta ${p.next_appointment_at}`
                        : '· Disponible'
                      : `· Ocupado hasta ${p.busy_until}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {ATTENTION_COLUMNS.map((col) => {
            const colItems = appointments.filter((a) => a.status === col.id);
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol((prev) => (prev === col.id ? null : prev))}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  if (draggedId !== null) {
                    void moveAppointment(draggedId, col.id);
                    setDraggedId(null);
                  }
                }}
                className="rounded-2xl border p-3.5 space-y-3 min-h-[340px] transition-colors"
                style={{
                  backgroundColor: isOver ? 'var(--theme-primary-light)' : 'var(--theme-surface)',
                  borderColor: isOver ? 'var(--theme-primary)' : 'var(--theme-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--theme-border)' }}>
                  <div>
                    <div className="text-[14px] font-bold" style={{ color: 'var(--theme-text)' }}>{col.title}</div>
                    <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>{col.hint}</div>
                  </div>
                  <span
                    className="min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums"
                    style={{ backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' }}
                  >
                    {colItems.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colItems.length === 0 ? (
                    <div className="py-10 text-center text-[12px] border border-dashed rounded-xl" style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}>
                      Arrastra una cita aquí
                    </div>
                  ) : (
                    colItems.map((appt) => {
                      const timeStr = appt.start_time || (appt.scheduled_at ? new Date(appt.scheduled_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '');
                      const custName = appt.customer_name || appt.customer?.full_name || 'Cliente';
                      const svcName = appt.service_name || appt.service?.name || 'Servicio';
                      const profName = appt.professional_name || appt.professional?.name || 'Especialista';
                      const duration = appt.estimated_duration_minutes || appt.service?.duration_minutes || 45;
                      const priceCents = appt.service_price_cents ?? appt.service?.price_cents ?? 0;
                      return (
                        <div
                          key={appt.id}
                          draggable
                          onDragStart={() => setDraggedId(appt.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => setApptDetail(appt)}
                          className="rounded-xl border p-3 space-y-2 cursor-pointer active:cursor-grabbing shadow-2xs transition-transform hover:-translate-y-0.5"
                          style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--theme-text-muted)' }} />
                              <span className="text-[13px] font-bold truncate" style={{ color: 'var(--theme-text)' }}>
                                {custName}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                title={appt.source === 'public_booking' ? 'Reserva desde Portal Web' : 'Registrada en Recepción / Caja'}
                                className="w-6 h-6 rounded-full border flex items-center justify-center"
                                style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}
                              >
                                {appt.source === 'public_booking' ? <Globe className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                              </span>
                              <span
                                className="px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums"
                                style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}
                              >
                                {timeStr}
                              </span>
                            </div>
                          </div>

                          <div className="text-[12px] font-medium" style={{ color: 'var(--theme-primary-dark)' }}>
                            {svcName}
                          </div>

                          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                            <span className="inline-flex items-center gap-1 truncate">
                              <UserCheck className="w-3 h-3" /> {profName}
                            </span>
                            <span className="inline-flex items-center gap-1 tabular-nums shrink-0">
                              <Clock className="w-3 h-3" /> {duration}m · {formatMoney(priceCents)}
                            </span>
                          </div>

                          <div className="pt-1 flex items-center justify-between gap-2" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={appt.status}
                              onChange={(e) => void moveAppointment(appt.id, e.target.value)}
                              className="h-7 px-2 rounded-lg border text-[11px] font-medium flex-1 cursor-pointer"
                              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
                            >
                              {ATTENTION_COLUMNS.map((c) => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                              ))}
                            </select>

                            {appt.status === 'completed' && (
                              <Link
                                to="/caja"
                                className="h-7 px-2.5 rounded-lg text-[11px] font-semibold text-white inline-flex items-center shrink-0"
                                style={{ backgroundColor: 'var(--theme-primary-dark)' }}
                              >
                                Cobrar →
                              </Link>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
          </div>
        </div>
      ) : (
        /* BOARD 2: CRM PIPELINE KANBAN */
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--theme-text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o lead..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border text-[13px] focus:outline-none"
              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
            />
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-3 xl:grid xl:grid-cols-5">
            {CRM_COLUMNS.map((col) => {
              const colCustomers = filteredCustomers.filter((c) => (c.crm_stage || 'nuevo') === col.id);
              const isOver = dragOverCol === col.id;
              return (
                <div
                  key={col.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverCol(col.id);
                  }}
                  onDragLeave={() => setDragOverCol((prev) => (prev === col.id ? null : prev))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverCol(null);
                    if (draggedId !== null) {
                      void moveCustomerStage(draggedId, col.id);
                      setDraggedId(null);
                    }
                  }}
                  className="w-[82vw] sm:w-[300px] xl:w-auto shrink-0 snap-start rounded-2xl border p-3.5 space-y-3 min-h-[380px] transition-colors"
                  style={{
                    backgroundColor: isOver ? 'var(--theme-primary-light)' : 'var(--theme-surface)',
                    borderColor: isOver ? 'var(--theme-primary)' : 'var(--theme-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--theme-border)' }}>
                    <div>
                      <div className="text-[14px] font-bold" style={{ color: 'var(--theme-text)' }}>{col.title}</div>
                      <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>{col.hint}</div>
                    </div>
                    <span
                      className="min-w-[24px] h-6 px-2 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums"
                      style={{ backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' }}
                    >
                      {colCustomers.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {colCustomers.length === 0 ? (
                      <div className="py-10 text-center text-[12px] border border-dashed rounded-xl" style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}>
                        Arrastra un cliente aquí
                      </div>
                    ) : (
                      colCustomers.map((c) => (
                        <div
                          key={c.id}
                          draggable
                          onDragStart={() => setDraggedId(c.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => setNotesModal({ ...c })}
                          className="rounded-xl border p-3 space-y-2 cursor-pointer active:cursor-grabbing shadow-2xs transition-transform hover:-translate-y-0.5"
                          style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <GripVertical className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--theme-text-muted)' }} />
                              <span className="text-[13px] font-bold truncate" style={{ color: 'var(--theme-text)' }}>
                                {c.full_name}
                              </span>
                            </div>
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0"
                              style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}
                            >
                              {c.appointments_count || 0} citas
                            </span>
                          </div>

                          <div className="text-[11px] flex items-center gap-2 flex-wrap" style={{ color: 'var(--theme-text-muted)' }}>
                            {c.phone && (
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" /> {c.phone}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Sparkles className="w-3 h-3" /> {c.loyalty_points || 0} pts
                            </span>
                          </div>

                          {c.crm_notes && (
                            <p className="text-[11px] line-clamp-2 italic" style={{ color: 'var(--theme-primary-deep)' }}>
                              “{c.crm_notes}”
                            </p>
                          )}

                          <div className="pt-1 flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <select
                              value={c.crm_stage || 'nuevo'}
                              onChange={(e) => void moveCustomerStage(c.id, e.target.value)}
                              className="h-7 px-2 rounded-lg border text-[11px] font-medium flex-1 cursor-pointer"
                              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
                            >
                              {CRM_COLUMNS.map((opt) => (
                                <option key={opt.id} value={opt.id}>{opt.title}</option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setNotesModal({ ...c })}
                              title="Editar nota CRM"
                              className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer"
                              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Walk-in Instant Client Modal */}
      <BottomSheet open={walkInModal} onClose={() => setWalkInModal(false)} title="Atención inmediata (Sin cita)" subtitle="Registra al cliente en el momento y envíalo al tablero">
        <form onSubmit={createWalkIn} className="space-y-3">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl border" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
            <button
              type="button"
              onClick={() => setWalkInMode('new')}
              className="h-8 rounded-lg text-[12px] font-semibold cursor-pointer"
              style={walkInMode === 'new' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
            >
              Cliente nuevo
            </button>
            <button
              type="button"
              onClick={() => setWalkInMode('existing')}
              className="h-8 rounded-lg text-[12px] font-semibold cursor-pointer"
              style={walkInMode === 'existing' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
            >
              Cliente existente
            </button>
          </div>

          {walkInMode === 'new' ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required placeholder="Nombre *" value={walkInForm.first_name} onChange={(e) => setWalkInForm({ ...walkInForm, first_name: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]" />
                <input type="text" placeholder="Apellido" value={walkInForm.last_name} onChange={(e) => setWalkInForm({ ...walkInForm, last_name: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]" />
              </div>
              <input type="tel" placeholder="Teléfono (opcional)" value={walkInForm.phone} onChange={(e) => setWalkInForm({ ...walkInForm, phone: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
            </div>
          ) : (
            <select value={walkInForm.customer_id} onChange={(e) => setWalkInForm({ ...walkInForm, customer_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.full_name} {c.phone ? `· ${c.phone}` : ''}</option>)}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select value={walkInForm.service_id} onChange={(e) => setWalkInForm({ ...walkInForm, service_id: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]">
              {services.map((s) => <option key={s.id} value={s.id}>{s.name} · {formatMoney(s.price_cents)}</option>)}
            </select>
            <select value={walkInForm.professional_id} onChange={(e) => setWalkInForm({ ...walkInForm, professional_id: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]">
              {professionals.map((p) => {
                const av = availability.find((a) => a.id === p.id);
                const statusTxt = av
                  ? av.available_now
                    ? 'Disponible'
                    : `Ocupado hasta ${av.busy_until}`
                  : '';
                return (
                  <option key={p.id} value={p.id}>
                    {p.name} {statusTxt ? `(${statusTxt})` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <select value={walkInForm.status} onChange={(e) => setWalkInForm({ ...walkInForm, status: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
            <option value="in_progress">Pasar directo a: En Atención</option>
            <option value="confirmed">Dejar en: En Espera</option>
          </select>

          <input type="text" placeholder="Motivo o nota rápida (ej. viene por corte express)" value={walkInForm.notes} onChange={(e) => setWalkInForm({ ...walkInForm, notes: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />

          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Registrar y atender ahora
          </button>
        </form>
      </BottomSheet>

      {/* New Lead BottomSheet */}
      <BottomSheet open={leadModal} onClose={() => setLeadModal(false)} title="Nuevo Lead en CRM">
        <form onSubmit={createLead} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <input type="text" required placeholder="Nombre *" value={leadForm.first_name} onChange={(e) => setLeadForm({ ...leadForm, first_name: e.target.value })} className="h-10 px-3 rounded-xl border text-[14px]" />
            <input type="text" placeholder="Apellido" value={leadForm.last_name} onChange={(e) => setLeadForm({ ...leadForm, last_name: e.target.value })} className="h-10 px-3 rounded-xl border text-[14px]" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="tel" placeholder="Teléfono" value={leadForm.phone} onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })} className="h-10 px-3 rounded-xl border text-[14px]" />
            <input type="email" placeholder="Correo" value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} className="h-10 px-3 rounded-xl border text-[14px]" />
          </div>
          <select value={leadForm.crm_stage} onChange={(e) => setLeadForm({ ...leadForm, crm_stage: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[14px]">
            {CRM_COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <textarea rows={3} placeholder="Notas de seguimiento..." value={leadForm.crm_notes} onChange={(e) => setLeadForm({ ...leadForm, crm_notes: e.target.value })} className="w-full p-3 rounded-xl border text-[14px]" />
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Guardar Lead
          </button>
        </form>
      </BottomSheet>

      {/* Appointment Detail Drawer */}
      <BottomSheet
        open={Boolean(apptDetail)}
        onClose={() => setApptDetail(null)}
        title={apptDetail?.customer_name || apptDetail?.customer?.full_name || 'Detalle de atención'}
        subtitle="¿Por qué llegó y qué se le está haciendo?"
      >
        {apptDetail && (
          <div className="space-y-4">
            <div className="rounded-xl border p-4 space-y-2 text-[13px]" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
              <div className="flex justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>Servicio:</span>
                <span className="font-bold" style={{ color: 'var(--theme-primary-dark)' }}>{apptDetail.service_name || apptDetail.service?.name || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>Especialista:</span>
                <span>{apptDetail.professional_name || apptDetail.professional?.name || '—'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>Horario / Duración:</span>
                <span className="tabular-nums">
                  {apptDetail.start_time || (apptDetail.scheduled_at ? new Date(apptDetail.scheduled_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '')} · {apptDetail.estimated_duration_minutes || apptDetail.service?.duration_minutes || 45} min
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>Precio:</span>
                <span className="font-bold tabular-nums">{formatMoney(apptDetail.service_price_cents ?? apptDetail.service?.price_cents ?? 0)}</span>
              </div>
              {apptDetail.notes && (
                <div className="pt-2 border-t text-[12px]" style={{ borderColor: 'var(--theme-border)' }}>
                  <strong>Motivo / Notas de visita:</strong> {apptDetail.notes}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Etapa actual</label>
              <select
                value={apptDetail.status}
                onChange={(e) => {
                  const next = e.target.value;
                  setApptDetail({ ...apptDetail, status: next });
                  void moveAppointment(apptDetail.id, next);
                }}
                className="w-full h-10 px-3 rounded-xl border text-[13px] font-semibold"
                style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
              >
                {ATTENTION_COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              {(apptDetail.customer_id || apptDetail.customer?.id) && (
                <Link
                  to={`/clientes/${apptDetail.customer_id || apptDetail.customer?.id}`}
                  onClick={() => setApptDetail(null)}
                  className="flex-1 h-11 rounded-xl text-white text-[13px] font-semibold flex items-center justify-center"
                  style={{ backgroundColor: 'var(--theme-primary-dark)' }}
                >
                  Ver perfil completo del cliente →
                </Link>
              )}
              {apptDetail.status === 'completed' && (
                <Link
                  to="/caja"
                  onClick={() => setApptDetail(null)}
                  className="h-11 px-4 rounded-xl border text-[13px] font-semibold flex items-center justify-center"
                  style={{ borderColor: 'var(--theme-border)', backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' }}
                >
                  Ir a Caja
                </Link>
              )}
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Edit CRM Notes BottomSheet */}
      <BottomSheet open={Boolean(notesModal)} onClose={() => setNotesModal(null)} title={notesModal?.full_name || 'Seguimiento CRM'} subtitle="Detalle del cliente en el pipeline">
        {notesModal && (
          <form onSubmit={saveCustomerNotes} className="space-y-3">
            <div className="rounded-xl border p-3 text-[12px] flex items-center justify-between" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
              <span>{notesModal.phone || 'Sin teléfono'} · {notesModal.appointments_count || 0} citas · {notesModal.loyalty_points || 0} pts</span>
              <Link
                to={`/clientes/${notesModal.id}`}
                onClick={() => setNotesModal(null)}
                className="font-bold underline"
                style={{ color: 'var(--theme-primary-dark)' }}
              >
                Ver perfil completo →
              </Link>
            </div>
            <select
              value={notesModal.crm_stage || 'nuevo'}
              onChange={(e) => setNotesModal({ ...notesModal, crm_stage: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border text-[14px]"
            >
              {CRM_COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <textarea
              rows={4}
              value={notesModal.crm_notes || ''}
              onChange={(e) => setNotesModal({ ...notesModal, crm_notes: e.target.value })}
              placeholder="¿Por qué está en esta etapa? Notas de seguimiento, preferencias o recordatorios..."
              className="w-full p-3 rounded-xl border text-[14px]"
            />
            <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
              Guardar seguimiento
            </button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
