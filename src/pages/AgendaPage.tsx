import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Square,
  Store,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api, uploadImage } from '@/lib/api';
import { formatMoney, springPresets, statusMeta } from '@/lib/format';

const START_HOUR = 0;
const END_HOUR = 23;
const HOUR_HEIGHT = 64; // px per hour
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
const WEEKDAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '09:00').split(':').map(Number);
  return h * 60 + (m || 0);
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#b8336a').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(184, 51, 106, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export default function AgendaPage() {
  const { currentBranch, impersonating } = useAuth();
  const todayStr = toYMD(new Date());
  const [date, setDate] = useState(todayStr);
  const [view, setView] = useState<'day' | 'week' | 'month'>('day');
  const [search, setSearch] = useState('');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [filterProfs, setFilterProfs] = useState<number[]>([]);
  const [filterStatuses, setFilterStatuses] = useState<string[]>([]);
  const [filterSource, setFilterSource] = useState<'all' | 'public_booking' | 'internal'>('all');

  const [data, setData] = useState<any>({ professionals: [], appointments: [], services: [], customers: [] });

  const [selectedApt, setSelectedApt] = useState<any>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState(date);
  const [rescheduleTime, setRescheduleTime] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState<string[]>([]);

  const [createOpen, setCreateOpen] = useState(false);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [form, setForm] = useState({
    customer_id: 0,
    service_id: 0,
    professional_id: 0,
    date,
    time: '',
    notes: '',
    payment_preference: 'cash',
    deposit_dollars: '',
    deposit_method: 'transfer',
    deposit_receipt_url: '',
  });

  // Live clock for current-time line
  const [nowTime, setNowTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNowTime(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api(`/agenda?date=${date}&view=${view}`);
      setData(res);
      setForm((p) => ({
        ...p,
        date,
        customer_id: p.customer_id || res.customers?.[0]?.id || 0,
        service_id: p.service_id || res.services?.[0]?.id || 0,
      }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [date, view, currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void load();
    const onRealtime = () => void load();
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [load]);

  const selectedServiceObj = data.services.find((s: any) => s.id === form.service_id);
  const availableProfsForService = selectedServiceObj?.professionals || data.professionals;

  useEffect(() => {
    if (availableProfsForService.length > 0 && !availableProfsForService.some((p: any) => p.id === form.professional_id)) {
      setForm((prev) => ({ ...prev, professional_id: availableProfsForService[0].id, time: '' }));
    }
  }, [form.service_id, availableProfsForService, form.professional_id]);

  useEffect(() => {
    if (!createOpen || !form.service_id || !form.professional_id || !form.date) return;
    setLoadingSlots(true);
    api<{ slots: string[] }>(`/agenda/slots?service_id=${form.service_id}&professional_id=${form.professional_id}&date=${form.date}`)
      .then((res) => setSlots(res.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [createOpen, form.service_id, form.professional_id, form.date]);

  useEffect(() => {
    if (!rescheduleOpen || !selectedApt) return;
    api<{ slots: string[] }>(`/agenda/slots?service_id=${selectedApt.service_id}&professional_id=${selectedApt.professional_id}&date=${rescheduleDate}`)
      .then((res) => setRescheduleSlots(res.slots || []))
      .catch(() => setRescheduleSlots([]));
  }, [rescheduleOpen, selectedApt, rescheduleDate]);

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
    if (!form.time) {
      toast.error('Selecciona un horario disponible.');
      return;
    }
    try {
      const depositCents = Math.max(0, Math.round((parseFloat(form.deposit_dollars || '0') || 0) * 100));
      const res = await api<{ message: string }>('/appointments', {
        method: 'POST',
        body: {
          ...form,
          deposit_cents: depositCents,
        },
      });
      toast.success(res.message);
      setCreateOpen(false);
      setForm((p) => ({ ...p, time: '', notes: '', deposit_dollars: '', deposit_receipt_url: '' }));
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApt || !rescheduleTime) return;
    try {
      const res = await api<{ message: string }>(`/appointments/${selectedApt.id}/reschedule`, {
        method: 'POST',
        body: { date: rescheduleDate, time: rescheduleTime },
      });
      toast.success(res.message);
      setRescheduleOpen(false);
      setSelectedApt(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const visibleProfs = useMemo(() => {
    const list = data.professionals || [];
    if (filterProfs.length === 0) return list;
    return list.filter((p: any) => filterProfs.includes(p.id));
  }, [data.professionals, filterProfs]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data.appointments || []).filter((a: any) => {
      if (a.status === 'rejected' || a.status === 'cancelled') return false;
      if (filterProfs.length > 0 && !filterProfs.includes(a.professional_id)) return false;
      if (filterStatuses.length > 0 && !filterStatuses.includes(a.status)) return false;
      if (filterSource === 'public_booking' && a.source !== 'public_booking') return false;
      if (filterSource === 'internal' && a.source === 'public_booking') return false;
      if (q && !a.customer_name?.toLowerCase().includes(q) && !a.service_name?.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data.appointments, search, filterProfs, filterStatuses, filterSource]);

  const activeFilterCount = (filterProfs.length > 0 ? 1 : 0) + (filterStatuses.length > 0 ? 1 : 0) + (filterSource !== 'all' ? 1 : 0);

  // Week columns (Monday to Sunday)
  const weekDays = useMemo(() => {
    const base = new Date(`${date}T12:00:00`);
    const day = base.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMonday);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d;
    });
  }, [date]);

  const dateCarouselRef = useRef<HTMLDivElement>(null);

  const carouselDates = useMemo(() => {
    const base = new Date(`${todayStr}T12:00:00`);
    return Array.from({ length: 18 }, (_, idx) => {
      const d = new Date(base);
      d.setDate(base.getDate() - 2 + idx);
      return d;
    });
  }, [todayStr]);

  const miniDays = useMemo(() => {
    const base = new Date(`${date}T12:00:00`);
    const year = base.getFullYear();
    const month = base.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { date: Date; inMonth: boolean }[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      cells.push({ date: new Date(year, month, -i), inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ date: new Date(year, month, d), inMonth: true });
    }
    while (cells.length % 7 !== 0) {
      const nextIdx = cells.length - (firstDay + daysInMonth) + 1;
      cells.push({ date: new Date(year, month + 1, nextIdx), inMonth: false });
    }
    return cells;
  }, [date]);

  const nowMinutes = nowTime.getHours() * 60 + nowTime.getMinutes();
  const showNowLine = nowMinutes >= START_HOUR * 60 && nowMinutes <= END_HOUR * 60;
  const nowTopPx = ((nowMinutes - START_HOUR * 60) / 60) * HOUR_HEIGHT;
  const nowLabel = `${String(nowTime.getHours()).padStart(2, '0')}:${String(nowTime.getMinutes()).padStart(2, '0')}`;

  const renderEventCard = (apt: any, compact = false) => {
    const startMins = parseMinutes(apt.start_time);
    const topPx = Math.max(4, ((startMins - START_HOUR * 60) / 60) * HOUR_HEIGHT);
    const heightPx = Math.max(66, ((apt.estimated_duration_minutes || 45) / 60) * HOUR_HEIGHT - 4);
    const meta = statusMeta[apt.status] || statusMeta.pending;
    const bgTint = hexToRgba(apt.service_color, 0.12);
    const borderTint = hexToRgba(apt.service_color, 0.35);

    return (
      <motion.button
        key={apt.id}
        type="button"
        whileHover={{ y: -1 }}
        whileTap={{ scale: 0.985 }}
        transition={springPresets.snappy}
        onClick={() => {
          setSelectedApt(apt);
          setRescheduleOpen(false);
        }}
        style={{
          top: `${topPx}px`,
          height: `${heightPx}px`,
          backgroundColor: bgTint,
          borderColor: borderTint,
        }}
        className="absolute inset-x-1.5 rounded-xl border p-2.5 text-left flex flex-col justify-between overflow-hidden cursor-pointer backdrop-blur-[1px]"
      >
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white text-[10px] font-semibold text-[#111827] truncate shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: apt.service_color }} />
              {compact ? apt.start_time : meta.label}
            </span>
            <span
              title={apt.source === 'public_booking' ? 'Reserva desde Portal Web' : 'Registrada en Recepción / Caja'}
              className="w-5 h-5 rounded-full bg-white/90 text-[#6b1d3e] flex items-center justify-center shrink-0 border border-black/10"
            >
              {apt.source === 'public_booking' ? <Globe className="w-3 h-3" /> : <Store className="w-3 h-3" />}
            </span>
          </div>

          <div className="text-[13px] font-semibold text-[#111827] truncate leading-tight">
            {apt.customer_name}
          </div>
          <div className="text-[11px] text-[#5f6672] truncate">
            {apt.service_name} · {apt.start_time}–{apt.end_time}
          </div>
          {(apt.deposit_cents ?? 0) > 0 && (
            <div className="text-[10px] font-bold text-[#065f46] bg-[#d1fae5] px-1.5 py-0.5 rounded inline-block">
              Abono {formatMoney(apt.deposit_cents)}
            </div>
          )}
        </div>

        {heightPx >= 88 && (
          <div className="flex items-center justify-between pt-1 border-t border-black/5">
            <span className="text-[11px] font-semibold text-[#111827] tabular-nums">
              {formatMoney(apt.service_price_cents)}
            </span>
            <span className="w-5 h-5 rounded-full bg-white text-[#111827] text-[9px] font-bold flex items-center justify-center border border-black/10">
              {(apt.professional_name || 'P').split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
            </span>
          </div>
        )}
      </motion.button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Top Horizontal Date Carousel */}
      <div className="bg-white border border-[#e5e7eb] rounded-2xl p-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => dateCarouselRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
          aria-label="Fechas anteriores"
          className="w-8 h-8 rounded-full border border-[#e5e7eb] flex items-center justify-center shrink-0 hover:bg-[#fdf2f7] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div ref={dateCarouselRef} className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory flex-1 py-0.5">
          {carouselDates.map((d) => {
            const ymd = toYMD(d);
            const isSelected = ymd === date;
            const isToday = ymd === todayStr;
            return (
              <button
                key={ymd}
                type="button"
                onClick={() => setDate(ymd)}
                className={`snap-start shrink-0 px-3.5 py-2 rounded-xl border text-center min-w-[74px] cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : isToday
                      ? 'bg-[#fdf2f7] text-[#6b1d3e] border-[#f8dbe8]'
                      : 'bg-white text-[#111827] border-[#e5e7eb] hover:bg-[#f9fafb]'
                }`}
              >
                <div className="text-[10px] font-semibold uppercase opacity-80">{WEEKDAY_SHORT[d.getDay()]}</div>
                <div className="text-[16px] font-bold leading-tight tabular-nums">{d.getDate()}</div>
                <div className="text-[10px] opacity-75">{MONTH_NAMES[d.getMonth()].slice(0, 3)}</div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => dateCarouselRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
          aria-label="Próximas fechas"
          className="w-8 h-8 rounded-full border border-[#e5e7eb] flex items-center justify-center shrink-0 hover:bg-[#fdf2f7] cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Main FullCalendar-Style Canvas */}
      <div className="flex-1 min-w-0 bg-white border border-[#e5e7eb] rounded-2xl overflow-hidden flex flex-col">
        {/* Top Toolbar */}
        <div className="px-4 py-3 border-b border-[#e5e7eb] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {/* Segmented Day / Week / Month */}
            <div className="inline-flex bg-[#f3f4f6] p-1 rounded-xl gap-0.5">
              {(
                [
                  { id: 'day', label: 'Día' },
                  { id: 'week', label: 'Semana' },
                  { id: 'month', label: 'Calendario General' },
                ] as const
              ).map((t) => {
                const active = view === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setView(t.id)}
                    className={`relative px-3.5 py-1.5 text-[12px] font-semibold rounded-lg cursor-pointer z-10 ${
                      active ? 'text-[#111827]' : 'text-[#5f6672]'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="cal-view-pill"
                        transition={springPresets.snappy}
                        className="absolute inset-0 bg-white rounded-lg -z-10 border border-[#e5e7eb]"
                      />
                    )}
                    {t.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setDate(todayStr)}
              className="h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-[12px] font-medium hover:bg-[#f9fafb] cursor-pointer"
            >
              Hoy
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-[#5f6672] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cita o cliente..."
                className="w-full h-9 pl-8 pr-2.5 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] text-[12px] focus:bg-white focus:outline-none focus:border-[#b8336a]"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setFilterDrawerOpen(true)}
              className="h-9 px-3 rounded-lg border border-[#e5e7eb] bg-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="w-4 h-4 rounded-full bg-[#111827] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setCreateOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nueva cita
            </motion.button>
          </div>
        </div>

        {/* DAY VIEW (Professionals as Columns + Time Grid) */}
        {view === 'day' && (
          <div className="overflow-x-auto">
            <div className="min-w-[640px]">
              {/* Column Headers */}
              <div className="grid border-b border-[#e5e7eb] bg-[#f9fafb]/50" style={{ gridTemplateColumns: `76px repeat(${Math.max(1, visibleProfs.length)}, minmax(180px, 1fr))` }}>
                <div className="px-3 py-3 text-[11px] font-medium text-[#5f6672] border-r border-[#f2f2f2] flex items-center justify-center tabular-nums">
                  {date.slice(5)}
                </div>
                {visibleProfs.map((prof: any) => {
                  const count = filteredAppointments.filter((a: any) => a.professional_id === prof.id).length;
                  return (
                    <div key={prof.id} className="px-3 py-2.5 border-r border-[#f2f2f2] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#fdf2f7] text-[#6b1d3e] text-[11px] font-semibold flex items-center justify-center shrink-0">
                          {prof.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[#111827] truncate">{prof.name}</div>
                          <div className="text-[10px] text-[#5f6672] truncate">{prof.specialty}</div>
                        </div>
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#111827] text-white font-semibold tabular-nums">
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Time Grid Body */}
              <div className="relative grid" style={{ gridTemplateColumns: `76px repeat(${Math.max(1, visibleProfs.length)}, minmax(180px, 1fr))`, height: `${HOURS.length * HOUR_HEIGHT}px` }}>
                {/* Left Time Axis */}
                <div className="border-r border-[#f2f2f2] relative">
                  {HOURS.map((h) => (
                    <div key={h} style={{ height: `${HOUR_HEIGHT}px` }} className="pr-2.5 pt-1 text-right text-[11px] font-medium text-[#5f6672] tabular-nums">
                      {String(h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>

                {/* Columns */}
                {visibleProfs.map((prof: any) => {
                  const profApts = filteredAppointments.filter((a: any) => a.professional_id === prof.id);
                  return (
                    <div key={prof.id} className="relative border-r border-[#f2f2f2]">
                      {HOURS.map((h) => (
                        <div
                          key={h}
                          style={{ height: `${HOUR_HEIGHT}px` }}
                          onClick={() => {
                            setForm((p) => ({ ...p, professional_id: prof.id, date, time: `${String(h).padStart(2, '0')}:00` }));
                            setCreateOpen(true);
                          }}
                          className="border-b border-[#f2f2f2] hover:bg-[#fdf2f7]/30 transition-colors cursor-pointer"
                        />
                      ))}
                      {profApts.map((apt: any) => renderEventCard(apt))}
                    </div>
                  );
                })}

                {/* Live Current Time Line */}
                {date === todayStr && showNowLine && (
                  <div style={{ top: `${nowTopPx}px` }} className="absolute inset-x-0 z-20 pointer-events-none flex items-center">
                    <span className="ml-1.5 px-2 py-0.5 rounded-full bg-[#111827] text-white text-[10px] font-semibold tabular-nums">
                      {nowLabel}
                    </span>
                    <div className="flex-1 h-[1.5px] bg-[#111827]" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* WEEK VIEW (7 Days as Columns + Time Grid) */}
        {view === 'week' && (
          <div className="overflow-x-auto">
            <div className="min-w-[780px]">
              <div className="grid border-b border-[#e5e7eb] bg-[#f9fafb]/50" style={{ gridTemplateColumns: '76px repeat(7, minmax(110px, 1fr))' }}>
                <div className="px-2 py-3 text-[11px] font-medium text-[#5f6672] border-r border-[#f2f2f2] text-center">Hora</div>
                {weekDays.map((d) => {
                  const ymd = toYMD(d);
                  const isToday = ymd === todayStr;
                  return (
                    <button
                      key={ymd}
                      onClick={() => { setDate(ymd); setView('day'); }}
                      className="py-2.5 px-2 border-r border-[#f2f2f2] flex items-center justify-center gap-1.5 hover:bg-[#f3f4f6]/60 cursor-pointer"
                    >
                      <span className="text-[12px] font-medium text-[#5f6672]">{WEEKDAY_SHORT[d.getDay()]}</span>
                      <span className={`w-6 h-6 rounded-full text-[12px] font-semibold flex items-center justify-center tabular-nums ${isToday ? 'bg-[#111827] text-white' : 'bg-[#f3f4f6] text-[#111827]'}`}>
                        {d.getDate()}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="relative grid" style={{ gridTemplateColumns: '76px repeat(7, minmax(110px, 1fr))', height: `${HOURS.length * HOUR_HEIGHT}px` }}>
                <div className="border-r border-[#f2f2f2]">
                  {HOURS.map((h) => (
                    <div key={h} style={{ height: `${HOUR_HEIGHT}px` }} className="pr-2.5 pt-1 text-right text-[11px] font-medium text-[#5f6672] tabular-nums">
                      {String(h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>

                {weekDays.map((d) => {
                  const ymd = toYMD(d);
                  const dayApts = filteredAppointments.filter((a: any) => a.date === ymd);
                  return (
                    <div key={ymd} className="relative border-r border-[#f2f2f2]">
                      {HOURS.map((h) => (
                        <div key={h} style={{ height: `${HOUR_HEIGHT}px` }} className="border-b border-[#f2f2f2]" />
                      ))}
                      {dayApts.map((apt: any) => renderEventCard(apt, true))}
                    </div>
                  );
                })}

                {showNowLine && (
                  <div style={{ top: `${nowTopPx}px` }} className="absolute inset-x-0 z-20 pointer-events-none flex items-center">
                    <span className="ml-1.5 px-2 py-0.5 rounded-full bg-[#111827] text-white text-[10px] font-semibold tabular-nums">
                      {nowLabel}
                    </span>
                    <div className="flex-1 h-[1.5px] bg-[#111827]" />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MONTH VIEW */}
        {view === 'month' && (
          <div className="p-3">
            <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-[#5f6672] pb-2">
              {WEEKDAY_SHORT.map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 border-t border-l border-[#e5e7eb]">
              {miniDays.map((cell, idx) => {
                const ymd = toYMD(cell.date);
                const dayApts = filteredAppointments.filter((a: any) => a.date === ymd);
                const isToday = ymd === todayStr;
                return (
                  <div
                    key={idx}
                    onClick={() => { setDate(ymd); setView('day'); }}
                    className={`min-h-[104px] border-r border-b border-[#e5e7eb] p-1.5 cursor-pointer hover:bg-[#f9fafb] ${cell.inMonth ? 'bg-white' : 'bg-[#f9fafb]/60'}`}
                  >
                    <div className={`w-6 h-6 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums mb-1 ${isToday ? 'bg-[#111827] text-white' : cell.inMonth ? 'text-[#111827]' : 'text-[#9ca3af]'}`}>
                      {cell.date.getDate()}
                    </div>
                    <div className="space-y-1">
                      {dayApts.slice(0, 3).map((apt: any) => (
                        <div
                          key={apt.id}
                          style={{ backgroundColor: hexToRgba(apt.service_color, 0.16), borderColor: hexToRgba(apt.service_color, 0.35) }}
                          className="px-1.5 py-0.5 rounded border text-[10px] font-medium truncate tabular-nums"
                        >
                          {apt.start_time} {apt.customer_name}
                        </div>
                      ))}
                      {dayApts.length > 3 && (
                        <div className="text-[10px] text-[#5f6672] font-semibold px-1">+{dayApts.length - 3} más</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Appointment Detail & Reschedule Sheet */}
      <BottomSheet open={Boolean(selectedApt)} onClose={() => setSelectedApt(null)} title={selectedApt?.customer_name || 'Cita'} subtitle={selectedApt ? `${selectedApt.service_name} · ${selectedApt.start_time} (${selectedApt.estimated_duration_minutes} min)` : undefined}>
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

            {selectedApt.deposit_receipt_url && (
              <div className="rounded-xl border p-3 flex items-center justify-between gap-3 bg-[#fdf2f7] border-[#f8dbe8]">
                <span className="text-[12px] font-semibold text-[#6b1d3e]">Comprobante de abono adjunto</span>
                <a href={selectedApt.deposit_receipt_url} target="_blank" rel="noreferrer" className="text-[12px] font-bold text-[#b8336a] underline">
                  Ver foto →
                </a>
              </div>
            )}

            {['pending', 'confirmed'].includes(selectedApt.status) && (
              <div className="pt-2 border-t border-[#f2f2f2]">
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleDate(selectedApt.date || date);
                    setRescheduleTime('');
                    setRescheduleOpen(!rescheduleOpen);
                  }}
                  className="text-[12px] font-semibold text-[#5f6672] hover:text-[#111827] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reprogramar fecha u hora
                </button>

                {rescheduleOpen && (
                  <form onSubmit={handleReschedule} className="mt-3 space-y-2.5 bg-[#f9fafb] p-3 rounded-xl border border-[#e5e7eb]">
                    <input type="date" value={rescheduleDate} onChange={(e) => setRescheduleDate(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] bg-white text-[13px]" />
                    <div className="grid grid-cols-4 gap-1.5 max-h-32 overflow-y-auto">
                      {rescheduleSlots.map((s) => (
                        <button key={s} type="button" onClick={() => setRescheduleTime(s)} className={`h-8 rounded-md text-[12px] font-medium border cursor-pointer ${rescheduleTime === s ? 'bg-[#111827] text-white border-[#111827]' : 'bg-white border-[#e5e7eb]'}`}>
                          {s}
                        </button>
                      ))}
                    </div>
                    <button type="submit" disabled={!rescheduleTime} className="w-full h-9 rounded-lg bg-[#111827] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-40">
                      Guardar reprogramación
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </BottomSheet>

      {/* Create Appointment Sheet */}
      <BottomSheet open={createOpen} onClose={() => setCreateOpen(false)} title="Nueva cita interna" subtitle="Mismo flujo con bloqueo automático de horarios.">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">1. Cliente</label>
            <select value={form.customer_id} onChange={(e) => setForm((p) => ({ ...p, customer_id: Number(e.target.value) }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
              {data.customers.map((c: any) => <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">2. Servicio</label>
            <select value={form.service_id} onChange={(e) => setForm((p) => ({ ...p, service_id: Number(e.target.value), time: '' }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
              {data.services.map((s: any) => <option key={s.id} value={s.id}>{s.name} ({s.duration_minutes} min · {formatMoney(s.price_cents)})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">3. Profesional habilitado</label>
            <select value={form.professional_id} onChange={(e) => setForm((p) => ({ ...p, professional_id: Number(e.target.value), time: '' }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] bg-white">
              {availableProfsForService.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">4. Fecha y horario disponible</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value, time: '' }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px] mb-2" />
            {loadingSlots ? (
              <div className="text-[12px] text-[#5f6672] py-2">Calculando disponibilidad...</div>
            ) : slots.length === 0 ? (
              <div className="text-[12px] text-[#c4242a] py-2">Sin horarios libres (día festivo, descanso o agenda llena).</div>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto">
                {slots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, time: slot }))}
                    className={`h-9 rounded-lg border text-[12px] font-semibold tabular-nums cursor-pointer ${
                      form.time === slot ? 'bg-[#111827] text-white border-[#111827]' : 'bg-[#f9fafb] border-[#e5e7eb]'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-medium text-[#5f6672] mb-1">Método de pago</label>
                <select value={form.payment_preference} onChange={(e) => setForm((p) => ({ ...p, payment_preference: e.target.value }))} className="w-full h-9 px-2 rounded-lg border border-[#d1d5db] text-[12px] bg-white">
                  <option value="cash">Efectivo</option>
                  <option value="transfer">Transferencia</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#5f6672] mb-1">Abono ($)</label>
                <input type="number" min="0" step="0.01" placeholder="0.00" value={form.deposit_dollars} onChange={(e) => setForm((p) => ({ ...p, deposit_dollars: e.target.value }))} className="w-full h-9 px-2.5 rounded-lg border border-[#d1d5db] text-[12px] bg-white tabular-nums" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 items-center">
              <select value={form.deposit_method} onChange={(e) => setForm((p) => ({ ...p, deposit_method: e.target.value }))} className="h-9 px-2 rounded-lg border border-[#d1d5db] text-[12px] bg-white">
                <option value="transfer">Abono Transferencia</option>
                <option value="cash">Abono Efectivo</option>
              </select>
              <label className="h-9 px-2.5 rounded-lg border border-[#d1d5db] bg-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer truncate">
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{form.deposit_receipt_url ? 'Comprobante listo ✓' : 'Subir comprobante'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    try {
                      const url = await uploadImage(f, 'portal');
                      setForm((p) => ({ ...p, deposit_receipt_url: url }));
                      toast.success('Comprobante subido');
                    } catch (err: any) {
                      toast.error(err.message);
                    }
                  }}
                />
              </label>
            </div>
          </div>

          <button type="submit" disabled={!form.time} className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] cursor-pointer disabled:opacity-40">
            Confirmar cita
          </button>
        </form>
      </BottomSheet>

      {/* Right Off-Canvas Filter Drawer */}
      <AnimatePresence>
        {filterDrawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFilterDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px]"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={springPresets.snappy}
              className="fixed inset-y-0 right-0 z-50 w-full max-w-[340px] bg-white border-l border-[#e5e7eb] shadow-2xl flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[#e5e7eb] flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-bold text-[#111827]">Filtros de Agenda</h2>
                  <p className="text-[11px] text-[#5f6672]">Filtra por especialista, estado u origen</p>
                </div>
                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(false)}
                  className="w-8 h-8 rounded-full border border-[#e5e7eb] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5">
                {/* Origen */}
                <div className="space-y-2">
                  <div className="text-[12px] font-bold text-[#111827]">Origen de la cita</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'all', label: 'Todos' },
                      { id: 'public_booking', label: 'Portal Web' },
                      { id: 'internal', label: 'Recepción' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFilterSource(opt.id as any)}
                        className={`h-8 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          filterSource === opt.id ? 'bg-[#111827] text-white border-[#111827]' : 'bg-[#f9fafb] border-[#e5e7eb] text-[#5f6672]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Estados */}
                <div className="space-y-2">
                  <div className="text-[12px] font-bold text-[#111827]">Estados</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['pending', 'confirmed', 'in_progress', 'completed', 'paid'] as const).map((st) => {
                      const active = filterStatuses.includes(st);
                      const meta = statusMeta[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setFilterStatuses((p) => (p.includes(st) ? p.filter((x) => x !== st) : [...p, st]))
                          }
                          className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                            active ? 'bg-[#111827] text-white border-[#111827]' : 'bg-[#f9fafb] border-[#e5e7eb] text-[#5f6672]'
                          }`}
                        >
                          {meta.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Agentes / Profesionales */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[#111827]">Agentes ({data.professionals.length})</span>
                    {filterProfs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setFilterProfs([])}
                        className="text-[11px] font-semibold text-[#b8336a] cursor-pointer"
                      >
                        Ver todos
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {(data.professionals || []).map((p: any) => {
                      const checked = filterProfs.includes(p.id);
                      return (
                        <label
                          key={p.id}
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] cursor-pointer text-[12px]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setFilterProfs((prev) => (prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id]))
                            }
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111827] truncate">{p.name}</div>
                            {p.specialty && <div className="text-[10px] text-[#5f6672] truncate">{p.specialty}</div>}
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-[#e5e7eb] flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFilterProfs([]);
                    setFilterStatuses([]);
                    setFilterSource('all');
                  }}
                  className="h-10 px-4 rounded-xl border border-[#e5e7eb] text-[12px] font-semibold cursor-pointer"
                >
                  Restablecer
                </button>
                <button
                  type="button"
                  onClick={() => setFilterDrawerOpen(false)}
                  className="flex-1 h-10 rounded-xl bg-[#111827] text-white text-[13px] font-semibold cursor-pointer"
                >
                  Aplicar filtros
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
