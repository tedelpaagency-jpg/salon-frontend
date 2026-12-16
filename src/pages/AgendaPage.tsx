import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Clock, Play, Plus, Square, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney, springPresets, statusMeta } from '@/lib/format';

export default function AgendaPage() {
  const { currentBranch, impersonating } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<any>({ professionals: [], appointments: [], services: [], customers: [] });
  const [activeProfId, setActiveProfId] = useState<number | 'all'>('all');
  const [selectedApt, setSelectedApt] = useState<any>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ customer_id: 0, professional_id: 0, service_id: 0, date, time: '12:00', notes: '' });

  const load = useCallback(async () => {
    try {
      const res = await api(`/agenda?date=${date}`);
      setData(res);
      setForm((p) => ({
        ...p,
        date,
        customer_id: p.customer_id || res.customers?.[0]?.id || 0,
        professional_id: p.professional_id || res.professionals?.[0]?.id || 0,
        service_id: p.service_id || res.services?.[0]?.id || 0,
      }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [date, currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (id: number, action: string) => {
    try {
      const res = await api<{ message: string }>(`/appointments/${id}/${action}`, { method: 'POST' });
      toast.success(res.message);
      setSelectedApt(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/appointments', { method: 'POST', body: form });
      toast.success(res.message);
      setCreateOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const visibleProfs = activeProfId === 'all' ? data.professionals : data.professionals.filter((p: any) => p.id === activeProfId);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Agenda diaria</h1>
          <p className="text-[13px] text-[#5f6672] tabular-nums">{data.appointments.length} citas programadas</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:flex-initial">
            <Calendar className="w-4 h-4 text-[#5f6672] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full sm:w-auto h-9 pl-8 pr-2.5 rounded-lg border border-[#e5e7eb] bg-white text-[13px] font-medium tabular-nums"
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setCreateOpen(true)}
            className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva cita
          </motion.button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveProfId('all')}
          className={`h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer ${
            activeProfId === 'all' ? 'bg-[#111827] text-white' : 'bg-white border border-[#e5e7eb] text-[#5f6672]'
          }`}
        >
          Todos ({data.professionals.length})
        </button>
        {data.professionals.map((p: any) => (
          <button
            key={p.id}
            onClick={() => setActiveProfId(p.id)}
            className={`h-8 px-3 rounded-full text-[12px] font-medium cursor-pointer ${
              activeProfId === p.id ? 'bg-[#fdf2f7] border border-[#b8336a] text-[#6b1d3e]' : 'bg-white border border-[#e5e7eb] text-[#5f6672]'
            }`}
          >
            {p.name.split(' ')[0]}
          </button>
        ))}
      </div>

      <div className={`grid gap-4 ${visibleProfs.length <= 1 ? 'grid-cols-1' : visibleProfs.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3'}`}>
        {visibleProfs.map((prof: any) => {
          const apts = data.appointments.filter((a: any) => a.professional_id === prof.id);
          return (
            <div key={prof.id} className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-[#f2f2f2] flex items-center justify-between bg-[#f9fafb]/60">
                <div>
                  <div className="text-[14px] font-semibold">{prof.name}</div>
                  <div className="text-[11px] text-[#5f6672]">{prof.specialty}</div>
                </div>
                <span className="text-[12px] text-[#5f6672] tabular-nums">{apts.length} citas</span>
              </div>

              <div className="p-3 space-y-2.5 flex-1">
                {apts.length === 0 ? (
                  <div className="py-8 text-center text-[13px] text-[#5f6672]">Sin citas para este día.</div>
                ) : (
                  apts.map((apt: any) => {
                    const meta = statusMeta[apt.status] || statusMeta.pending;
                    return (
                      <motion.button
                        key={apt.id}
                        whileTap={{ scale: 0.98 }}
                        transition={springPresets.snappy}
                        onClick={() => setSelectedApt(apt)}
                        className="w-full text-left rounded-lg border border-[#e5e7eb] bg-white p-3 flex items-start gap-3 cursor-pointer"
                      >
                        <span className="w-1 self-stretch rounded-full shrink-0" style={{ backgroundColor: apt.service_color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold tabular-nums">{apt.start_time} – {apt.end_time}</span>
                            <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${meta.bg} ${meta.ink}`}>{meta.label}</span>
                          </div>
                          <div className="text-[14px] font-semibold mt-1 truncate">{apt.customer_name}</div>
                          <div className="text-[12px] text-[#5f6672] flex justify-between mt-0.5">
                            <span className="truncate">{apt.service_name}</span>
                            <span className="tabular-nums font-medium text-[#111827]">{formatMoney(apt.service_price_cents)}</span>
                          </div>
                        </div>
                      </motion.button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      <BottomSheet open={Boolean(selectedApt)} onClose={() => setSelectedApt(null)} title={selectedApt?.customer_name || 'Cita'} subtitle={selectedApt ? `${selectedApt.service_name} · ${selectedApt.start_time}` : undefined}>
        {selectedApt && (
          <div className="space-y-3">
            {selectedApt.status === 'pending' && (
              <div className="grid grid-cols-2 gap-2.5">
                <button onClick={() => void act(selectedApt.id, 'reject')} className="h-11 rounded-xl border border-[#e5e7eb] text-[#c4242a] font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <XCircle className="w-4 h-4" /> Rechazar
                </button>
                <button onClick={() => void act(selectedApt.id, 'confirm')} className="h-11 rounded-xl bg-[#111827] text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  <CheckCircle2 className="w-4 h-4" /> Confirmar
                </button>
              </div>
            )}
            {selectedApt.status === 'confirmed' && (
              <button onClick={() => void act(selectedApt.id, 'start')} className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Play className="w-4 h-4" /> Iniciar atención real
              </button>
            )}
            {selectedApt.status === 'in_progress' && (
              <button onClick={() => void act(selectedApt.id, 'finish')} className="w-full h-11 rounded-xl bg-[#b8336a] text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Square className="w-4 h-4" /> Finalizar servicio (Profesional)
              </button>
            )}
            {selectedApt.status === 'completed' && (
              <Link to="/caja" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[13px] inline-flex items-center justify-center gap-1.5">
                <Clock className="w-4 h-4" /> Ir a cobrar en Caja
              </Link>
            )}
          </div>
        )}
      </BottomSheet>

      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva cita interna">
        <form onSubmit={handleCreate} className="space-y-3">
          <select value={form.customer_id} onChange={(e) => setForm((p) => ({ ...p, customer_id: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
            {data.customers.map((c: any) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
          </select>
          <select value={form.service_id} onChange={(e) => setForm((p) => ({ ...p, service_id: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
            {data.services.map((s: any) => <option key={s.id} value={s.id}>{s.name} ({formatMoney(s.price_cents)})</option>)}
          </select>
          <select value={form.professional_id} onChange={(e) => setForm((p) => ({ ...p, professional_id: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
            {data.professionals.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
            <input type="time" value={form.time} onChange={(e) => setForm((p) => ({ ...p, time: e.target.value }))} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] cursor-pointer">Agendar cita</button>
        </form>
      </BottomSheet>
    </div>
  );
}
