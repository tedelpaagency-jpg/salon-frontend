import { CalendarOff, Clock, Mail } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';

const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

export default function OperationsPage() {
  const { currentBranch, impersonating } = useAuth();
  const [tab, setTab] = useState<'schedules' | 'emails'>('schedules');
  const [schedData, setSchedData] = useState<any>({ professionals: [], schedules: [], holidays: [] });
  const [notifData, setNotifData] = useState<any>({ templates: [], logs: [] });
  const [schedForm, setSchedForm] = useState({ user_id: 0, day_of_week: 1, start_time: '09:00', end_time: '19:00', break_start: '14:00', break_end: '15:00', is_working: true });
  const [holidayForm, setHolidayForm] = useState({ date: '', reason: '' });

  const load = useCallback(async () => {
    try {
      const [sRes, nRes] = await Promise.all([api<any>('/schedules'), api<any>('/notifications')]);
      setSchedData(sRes);
      setNotifData(nRes);
      setSchedForm((p) => ({ ...p, user_id: p.user_id || sRes.professionals?.[0]?.id || 0 }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/schedules', { method: 'POST', body: schedForm });
      toast.success(res.message);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/holidays', { method: 'POST', body: holidayForm });
      toast.success(res.message);
      setHolidayForm({ date: '', reason: '' });
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveTemplate = async (tpl: any) => {
    try {
      const res = await api<{ message: string }>('/notifications/template', { method: 'POST', body: tpl });
      toast.success(res.message);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Horarios y Correos</h1>
          <p className="text-[13px] text-[#5f6672]">Turnos, descansos, días festivos y plantillas de notificación.</p>
        </div>
        <div className="inline-flex bg-[#f3f4f6] p-1 rounded-xl gap-1 self-start">
          <button onClick={() => setTab('schedules')} className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${tab === 'schedules' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Horarios y Festivos</button>
          <button onClick={() => setTab('emails')} className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${tab === 'emails' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Correos y Recordatorios</button>
        </div>
      </div>

      {tab === 'schedules' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={saveSchedule} className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
            <h2 className="text-[15px] font-semibold flex items-center gap-1.5"><Clock className="w-4 h-4 text-[#b8336a]" /> Turno y descanso por profesional</h2>
            <div className="grid grid-cols-2 gap-2">
              <select value={schedForm.user_id} onChange={(e) => setSchedForm({ ...schedForm, user_id: Number(e.target.value) })} className="h-10 px-3 rounded-lg border border-[#d1d5db] bg-white text-[13px]">
                {schedData.professionals.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={schedForm.day_of_week} onChange={(e) => setSchedForm({ ...schedForm, day_of_week: Number(e.target.value) })} className="h-10 px-3 rounded-lg border border-[#d1d5db] bg-white text-[13px]">
                {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="text-[11px] text-[#5f6672]">Entrada</label><input type="time" value={schedForm.start_time} onChange={(e) => setSchedForm({ ...schedForm, start_time: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-[#d1d5db]" /></div>
              <div><label className="text-[11px] text-[#5f6672]">Salida</label><input type="time" value={schedForm.end_time} onChange={(e) => setSchedForm({ ...schedForm, end_time: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-[#d1d5db]" /></div>
              <div><label className="text-[11px] text-[#5f6672]">Inicio descanso</label><input type="time" value={schedForm.break_start} onChange={(e) => setSchedForm({ ...schedForm, break_start: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-[#d1d5db]" /></div>
              <div><label className="text-[11px] text-[#5f6672]">Fin descanso</label><input type="time" value={schedForm.break_end} onChange={(e) => setSchedForm({ ...schedForm, break_end: e.target.value })} className="w-full h-9 px-2 rounded-lg border border-[#d1d5db]" /></div>
            </div>
            <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={schedForm.is_working} onChange={(e) => setSchedForm({ ...schedForm, is_working: e.target.checked })} /> Día laboral</label>
            <button type="submit" className="w-full h-10 rounded-lg bg-[#111827] text-white text-[13px] font-semibold cursor-pointer">Guardar horario</button>
          </form>

          <form onSubmit={saveHoliday} className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
            <h2 className="text-[15px] font-semibold flex items-center gap-1.5"><CalendarOff className="w-4 h-4 text-[#b8336a]" /> Días festivos / cierre de sucursal</h2>
            <div className="grid grid-cols-2 gap-2">
              <input type="date" required value={holidayForm.date} onChange={(e) => setHolidayForm({ ...holidayForm, date: e.target.value })} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
              <input type="text" placeholder="Motivo" value={holidayForm.reason} onChange={(e) => setHolidayForm({ ...holidayForm, reason: e.target.value })} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
            </div>
            <button type="submit" className="w-full h-10 rounded-lg bg-[#111827] text-white text-[13px] font-semibold cursor-pointer">Bloquear día</button>
            <div className="pt-2 divide-y divide-[#f2f2f2] text-[12px]">
              {schedData.holidays.map((h: any) => (
                <div key={h.id} className="py-2 flex justify-between"><span className="font-medium tabular-nums">{h.date?.slice(0, 10)}</span><span className="text-[#5f6672]">{h.reason}</span></div>
              ))}
            </div>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {notifData.templates.map((tpl: any, idx: number) => (
              <div key={tpl.id} className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold flex items-center gap-1.5"><Mail className="w-4 h-4 text-[#b8336a]" /> {tpl.event === 'booking_confirmed' ? 'Confirmación de cita' : 'Recordatorio previo'}</span>
                  <input type="number" value={tpl.reminder_minutes_before} onChange={(e) => setNotifData({ ...notifData, templates: notifData.templates.map((x: any, i: number) => i === idx ? { ...x, reminder_minutes_before: Number(e.target.value) } : x) })} className="w-24 h-8 px-2 rounded border border-[#d1d5db] text-[12px] tabular-nums" title="Minutos antes" />
                </div>
                <input type="text" value={tpl.subject} onChange={(e) => setNotifData({ ...notifData, templates: notifData.templates.map((x: any, i: number) => i === idx ? { ...x, subject: e.target.value } : x) })} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                <textarea rows={3} value={tpl.body_html} onChange={(e) => setNotifData({ ...notifData, templates: notifData.templates.map((x: any, i: number) => i === idx ? { ...x, body_html: e.target.value } : x) })} className="w-full p-2.5 rounded-lg border border-[#d1d5db] text-[12px]" />
                <button onClick={() => void saveTemplate(tpl)} className="h-9 px-4 rounded-lg bg-[#111827] text-white text-[12px] font-semibold cursor-pointer">Guardar plantilla</button>
              </div>
            ))}
          </div>

          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
            <h2 className="text-[14px] font-semibold">Bitácora de envíos recientes</h2>
            {notifData.logs.length === 0 ? <p className="text-[12px] text-[#5f6672]">Sin envíos registrados todavía.</p> : notifData.logs.map((l: any) => (
              <div key={l.id} className="py-2 border-b border-[#f2f2f2] flex justify-between text-[12px]">
                <span>{l.recipient_email} · {l.subject}</span>
                <span className={l.status === 'sent' ? 'text-[#247b50]' : 'text-[#c4242a]'}>{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
