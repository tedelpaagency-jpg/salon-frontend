import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Droplets,
  HeartHandshake,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { useTheme } from '@/context/ThemeContext';
import { api, publicUploadImage } from '@/lib/api';
import { formatMoney, springPresets } from '@/lib/format';

export default function PublicPortalPage() {
  const { agencySlug } = useParams();
  const { theme, setThemeId } = useTheme();
  const [data, setData] = useState<any>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [selectedProf, setSelectedProf] = useState<any>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const servicesCarouselRef = useRef<HTMLDivElement>(null);
  const productsCarouselRef = useRef<HTMLDivElement>(null);

  const scrollCarousel = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth, behavior: 'smooth' });
  };

  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    branch_id: 0,
    service_id: 0,
    professional_id: 0,
    date: today,
    time: '',
    first_name: '',
    last_name: '',
    phone: '',
    email: '',
    payment_preference: 'cash',
    deposit_dollars: '',
    deposit_method: 'transfer',
    deposit_receipt_url: '',
  });

  useEffect(() => {
    const slugPath = agencySlug
      ? `/public/portal/${agencySlug}`
      : `/public/portal?domain=${encodeURIComponent(window.location.hostname)}`;
    api(slugPath)
      .then((res) => {
        setData(res);
        setForm((prev) => ({ ...prev, branch_id: res.branches?.[0]?.id ?? 0 }));
      })
      .catch(() => toast.error('No se pudo cargar el portal del negocio'));
  }, [agencySlug]);

  useEffect(() => {
    if (!data?.agency?.slug || !form.branch_id || !form.service_id || !form.professional_id || !form.date) return;
    setLoadingSlots(true);
    const params = new URLSearchParams({
      branch_id: String(form.branch_id),
      service_id: String(form.service_id),
      professional_id: String(form.professional_id),
      date: form.date,
    });
    api<{ slots: string[] }>(`/public/portal/${data.agency.slug}/slots?${params.toString()}`)
      .then((res) => setSlots(res.slots || []))
      .catch(() => setSlots([]))
      .finally(() => setLoadingSlots(false));
  }, [data?.agency?.slug, form.branch_id, form.service_id, form.professional_id, form.date]);

  useEffect(() => {
    if (data?.site?.theme_id) {
      setThemeId(data.site.theme_id);
    }
    if (data?.site?.favicon_url) {
      let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = data.site.favicon_url;
    }
  }, [data?.site?.theme_id, data?.site?.favicon_url]);

  if (!data) {
    return <div className="min-h-dvh flex items-center justify-center text-[14px] text-[#5f6672]">Cargando portal...</div>;
  }

  const { agency, branches, categories, products, professionals, site } = data;
  const brandColor = theme.primary;
  const progressPct = step === 5 ? 100 : (step / 4) * 100;

  const filteredServices = categories.flatMap((cat: any) =>
    activeCategory === 'all' || String(cat.id) === activeCategory
      ? (cat.services || []).map((svc: any) => ({ ...svc, categoryName: cat.name }))
      : []
  );

  const handleSelectService = (svc: any, scrollToForm = false) => {
    setSelectedService(svc);
    setSelectedProf(null);
    setForm((prev) => ({ ...prev, service_id: svc.id, professional_id: 0, time: '' }));
    setStep(2);
    if (scrollToForm) {
      document.getElementById('booking-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const depositCents = Math.max(0, Math.round((parseFloat(form.deposit_dollars || '0') || 0) * 100));
      const res = await api<{ message: string }>(`/public/portal/${agency.slug}/book`, {
        method: 'POST',
        body: {
          ...form,
          deposit_cents: depositCents,
        },
      });
      toast.success(res.message);
      setStep(5);
    } catch (err: any) {
      toast.error(err.message || 'Error al enviar solicitud');
    } finally {
      setSubmitting(false);
    }
  };

  const trustBadges = [
    { icon: Droplets, label: 'Fórmulas suaves' },
    { icon: Clock, label: 'Reserva 24/7' },
    { icon: Scissors, label: 'Estilistas pro' },
    { icon: ShieldCheck, label: 'Higiene total' },
    { icon: HeartHandshake, label: 'Atención VIP' },
  ];

  const showcaseTiles = [
    {
      title: categories[0]?.name || 'Cabello',
      image: '/images/demo/service-hair.jpg',
      highlight: false,
      catId: categories[0]?.id ? String(categories[0].id) : 'all',
    },
    {
      title: categories[1]?.name || 'Barbería',
      image: '/images/demo/service-barber.jpg',
      highlight: true,
      catId: categories[1]?.id ? String(categories[1].id) : 'all',
    },
    {
      title: categories[2]?.name || 'Uñas & Spa',
      image: '/images/demo/service-spa.webp',
      highlight: false,
      catId: categories[2]?.id ? String(categories[2].id) : 'all',
    },
    {
      title: 'Tienda & Cuidado',
      image: '/images/demo/product-care.jpg',
      highlight: false,
      href: '#productos',
    },
  ];

  return (
    <div className="min-h-dvh flex flex-col scroll-smooth" style={{ backgroundColor: theme.bgPage, color: theme.text }}>
      {/* Minimal Editorial Top Header (Centered Brand) */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b"
        style={{ backgroundColor: 'rgba(255,255,255,0.92)', borderColor: theme.border }}
      >
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <nav className="hidden md:flex items-center gap-5 text-[12px] font-medium" style={{ color: theme.textMuted }}>
            <a href="#inicio" className="hover:opacity-80">Inicio</a>
            {site?.show_services !== false && <a href="#servicios" className="hover:opacity-80">Servicios</a>}
            {site?.show_products !== false && products.length > 0 && <a href="#productos" className="hover:opacity-80">Productos</a>}
            <a href="#conocenos" className="hover:opacity-80">Conócenos</a>
            <a href="#contactanos" className="hover:opacity-80">Contáctanos</a>
          </nav>

          <a href="#inicio" className="text-[20px] font-bold tracking-tight lowercase flex items-center gap-2">
            {site?.logo_url ? (
              <img src={site.logo_url} alt={agency.name} className="h-8 max-w-[140px] object-contain" />
            ) : (
              <>
                <span>{agency.name}</span>
                <span style={{ color: brandColor }}>.</span>
              </>
            )}
          </a>

          <div className="flex items-center gap-2">
            <a
              href="#booking-card"
              className="md:hidden text-[12px] font-semibold px-3 py-1.5 rounded-full text-white"
              style={{ backgroundColor: theme.primaryDark }}
            >
              Reservar
            </a>
            <Link
              to="/login"
              className="text-[12px] font-medium px-3.5 py-1.5 rounded-full border transition-colors"
              style={{ borderColor: theme.border, color: theme.text, backgroundColor: theme.surfaceSoft }}
            >
              Acceso Staff
            </Link>
          </div>
        </div>
      </header>

      {/* HERO BANNER: FULL-SIZE EDGE-TO-EDGE BACKGROUND + FLOATING BOOKING FORM ON THE RIGHT */}
      <section id="inicio" className="relative overflow-hidden md:min-h-[600px]">
        {/* Full-bleed Hero Image across 100% width & height */}
        <div className="h-[250px] md:h-full md:absolute md:inset-0 overflow-hidden">
          <img
            src={site?.hero_image_url || '/images/demo/hero-salon.jpg'}
            alt={agency.name}
            className="w-full h-full object-cover"
            decoding="async"
          />
          <div
            className="hidden md:block absolute inset-0"
            style={{
              background: `linear-gradient(90deg, rgba(20,10,15,0.18) 0%, rgba(20,10,15,0.06) 50%, rgba(20,10,15,0.28) 100%)`,
            }}
          />
        </div>

        <div className="max-w-6xl mx-auto relative z-10 px-3 sm:px-4 -mt-8 pb-6 md:mt-0 md:py-12 md:min-h-[600px] flex items-center justify-end">
          <div
            id="booking-card"
            className="w-full md:w-[430px] border shadow-2xl rounded-2xl overflow-hidden"
            style={{ backgroundColor: theme.surface, borderColor: theme.border }}
          >
            {/* Top accent bar */}
            <div className="h-1.5" style={{ backgroundColor: theme.primaryLight }}>
              <motion.div
                className="h-full"
                style={{ backgroundColor: theme.primaryDark }}
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={springPresets.smooth}
              />
            </div>

              <div className="px-5 pt-4 pb-3 border-b space-y-3" style={{ borderColor: theme.border }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {step > 1 && step < 5 && (
                      <motion.button
                        whileTap={{ scale: 0.92 }}
                        onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                        className="w-8 h-8 -ml-1 rounded-full flex items-center justify-center cursor-pointer"
                        style={{ backgroundColor: theme.surfaceSoft, color: theme.primaryDeep }}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </motion.button>
                    )}
                    <div>
                      <h1 className="text-[18px] font-bold tracking-tight" style={{ color: theme.text }}>Agenda tu cita</h1>
                      <p className="text-[11px]" style={{ color: theme.textMuted }}>
                        {step < 5 ? `Paso ${step} de 4 · Reserva inmediata` : 'Solicitud registrada'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full" style={{ backgroundColor: theme.surfaceSoft, color: theme.primaryDark }}>
                    24/7
                  </span>
                </div>

                {step < 5 && (
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { n: 1, label: 'Servicio' },
                      { n: 2, label: 'Estilista' },
                      { n: 3, label: 'Horario' },
                      { n: 4, label: 'Datos' },
                    ].map((s) => {
                      const active = step === s.n;
                      const done = step > s.n;
                      return (
                        <button
                          key={s.n}
                          type="button"
                          disabled={!done}
                          onClick={() => done && setStep(s.n as 1 | 2 | 3 | 4)}
                          className="h-7 rounded-full text-[10px] font-semibold transition-colors truncate px-1.5 disabled:cursor-default cursor-pointer"
                          style={{
                            backgroundColor: active ? theme.primaryDark : done ? theme.primaryLight : theme.surfaceSoft,
                            color: active ? '#ffffff' : done ? theme.primaryDeep : theme.textMuted,
                          }}
                        >
                          {s.n}. {s.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="p-5">
                {branches.length > 1 && step < 5 && (
                  <div className="mb-3">
                    <label className="block text-[11px] font-medium text-[#5f6672] mb-1">Sucursal</label>
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {branches.map((b: any) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, branch_id: b.id }))}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border cursor-pointer ${
                            form.branch_id === b.id
                              ? 'bg-[#fdf2f7] border-[#b8336a] text-[#6b1d3e]'
                              : 'bg-[#f9fafb] border-[#e5e7eb] text-[#5f6672]'
                          }`}
                        >
                          {b.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <AnimatePresence mode="wait">
                  {step === 1 && (
                    <motion.div key="s1" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-3 max-h-[330px] overflow-y-auto pr-1">
                      {categories.map((cat: any) => (
                        <div key={cat.id} className="space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#5f6672]">{cat.name}</div>
                          {cat.services.map((svc: any) => (
                            <motion.button
                              key={svc.id}
                              type="button"
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleSelectService(svc)}
                              className="w-full text-left border border-[#e5e7eb] hover:border-[#b8336a] rounded-lg p-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={svc.image_url || '/images/demo/service-hair.jpg'}
                                  alt={svc.name}
                                  className="w-9 h-9 rounded-md object-cover shrink-0 border border-[#e5e7eb]"
                                />
                                <div className="min-w-0">
                                  <div className="text-[13px] font-semibold truncate">{svc.name}</div>
                                  <div className="text-[11px] text-[#5f6672] tabular-nums">{svc.duration_minutes} min</div>
                                </div>
                              </div>
                              <span className="text-[13px] font-semibold tabular-nums shrink-0">{formatMoney(svc.price_cents)}</span>
                            </motion.button>
                          ))}
                        </div>
                      ))}
                    </motion.div>
                  )}

                  {step === 2 && selectedService && (
                    <motion.div key="s2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-2.5">
                      <div className="text-[12px] font-medium text-[#6b1d3e] bg-[#fdf2f7] px-2.5 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                        <Scissors className="w-3.5 h-3.5" />
                        {selectedService.name} · {formatMoney(selectedService.price_cents)}
                      </div>
                      {selectedService.professionals.map((prof: any) => (
                        <motion.button
                          key={prof.id}
                          type="button"
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setSelectedProf(prof);
                            setForm((p) => ({ ...p, professional_id: prof.id, time: '' }));
                            setStep(3);
                          }}
                          className="w-full text-left border border-[#e5e7eb] hover:border-[#b8336a] rounded-lg p-3 flex items-center justify-between cursor-pointer"
                        >
                          <div>
                            <div className="text-[13px] font-semibold">{prof.name}</div>
                            <div className="text-[11px] text-[#5f6672]">{prof.specialty || 'Especialista'}</div>
                          </div>
                          <UserCheck className="w-4 h-4 text-[#b8336a]" />
                        </motion.button>
                      ))}
                    </motion.div>
                  )}

                  {step === 3 && selectedService && selectedProf && (
                    <motion.div key="s3" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-3">
                      <div>
                        <label htmlFor="booking-date" className="block text-[11px] font-medium text-[#5f6672] mb-1">Fecha</label>
                        <div className="relative">
                          <Calendar className="w-4 h-4 text-[#5f6672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="booking-date"
                            type="date"
                            min={today}
                            value={form.date}
                            onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                            className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#d1d5db] text-[13px] tabular-nums"
                          />
                        </div>
                      </div>
                      {loadingSlots ? (
                        <div className="text-[12px] text-[#5f6672] py-4 text-center">Consultando horarios...</div>
                      ) : slots.length === 0 ? (
                        <div className="text-[12px] text-[#5f6672] py-4 text-center">Sin horarios libres este día.</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2 max-h-[210px] overflow-y-auto">
                          {slots.map((slot) => (
                            <motion.button
                              key={slot}
                              type="button"
                              whileTap={{ scale: 0.95 }}
                              onClick={() => {
                                setForm((p) => ({ ...p, time: slot }));
                                setStep(4);
                              }}
                              className="h-10 rounded-xl border text-[13px] font-semibold tabular-nums cursor-pointer transition-colors"
                              style={{ borderColor: theme.border, backgroundColor: theme.surfaceSoft, color: theme.primaryDeep }}
                            >
                              {slot}
                            </motion.button>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}

                  {step === 4 && selectedService && selectedProf && (
                    <motion.form key="s4" onSubmit={handleSubmit} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-2.5">
                      <div className="bg-[#fdf2f7] rounded-lg p-2.5 text-[12px] text-[#6b1d3e] tabular-nums">
                        <strong>{selectedService.name}</strong> · {form.date} {form.time} con {selectedProf.name}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="f-name" className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Nombre *</label>
                          <input id="f-name" type="text" required value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className="w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: theme.border }} />
                        </div>
                        <div>
                          <label htmlFor="l-name" className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Apellido *</label>
                          <input id="l-name" type="text" required value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className="w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: theme.border }} />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="f-phone" className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Teléfono *</label>
                        <input id="f-phone" type="tel" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-10 px-3 rounded-xl border text-[14px]" style={{ borderColor: theme.border }} />
                      </div>
                      <div>
                        <label htmlFor="f-email" className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Correo electrónico *</label>
                        <input id="f-email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full h-10 px-3 rounded-xl border text-[13px]" style={{ borderColor: theme.border }} />
                      </div>

                      <div className="rounded-xl border p-3 space-y-2.5" style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border }}>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Método de pago</label>
                            <select
                              value={form.payment_preference}
                              onChange={(e) => setForm((p) => ({ ...p, payment_preference: e.target.value }))}
                              className="w-full h-9 px-2 rounded-lg border bg-white text-[12px]"
                              style={{ borderColor: theme.border }}
                            >
                              <option value="cash">Efectivo en sucursal</option>
                              <option value="transfer">Transferencia bancaria</option>
                              <option value="card">Tarjeta</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1" style={{ color: theme.textMuted }}>Abono / Anticipo ($)</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              value={form.deposit_dollars}
                              onChange={(e) => setForm((p) => ({ ...p, deposit_dollars: e.target.value }))}
                              className="w-full h-9 px-2.5 rounded-lg border bg-white text-[12px] tabular-nums"
                              style={{ borderColor: theme.border }}
                            />
                          </div>
                        </div>

                        {parseFloat(form.deposit_dollars || '0') > 0 && (
                          <div className="grid grid-cols-2 gap-2 items-center pt-1">
                            <select
                              value={form.deposit_method}
                              onChange={(e) => setForm((p) => ({ ...p, deposit_method: e.target.value }))}
                              className="h-9 px-2 rounded-lg border bg-white text-[12px]"
                              style={{ borderColor: theme.border }}
                            >
                              <option value="transfer">Abono por Transferencia</option>
                              <option value="cash">Abono en Efectivo</option>
                            </select>

                            <label className="h-9 px-2.5 rounded-lg border bg-white text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer truncate" style={{ borderColor: theme.border, color: theme.primaryDeep }}>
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
                                    const url = await publicUploadImage(f);
                                    setForm((p) => ({ ...p, deposit_receipt_url: url }));
                                    toast.success('Comprobante adjuntado');
                                  } catch (err: any) {
                                    toast.error(err.message);
                                  }
                                }}
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="submit"
                        disabled={submitting}
                        style={{ backgroundColor: theme.primaryDark }}
                        className="w-full h-10 rounded-xl text-white font-semibold text-[13px] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {submitting ? 'Confirmando...' : 'CONFIRMAR CITA'}
                      </motion.button>
                    </motion.form>
                  )}

                  {step === 5 && (
                    <motion.div key="s5" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4 space-y-3">
                      <div className="w-10 h-10 rounded-full bg-[#dcfce7] text-[#14532d] flex items-center justify-center mx-auto">
                        <Check className="w-5 h-5" />
                      </div>
                      <div className="text-[15px] font-bold">¡Cita confirmada!</div>
                      <p className="text-[12px]" style={{ color: theme.textMuted }}>
                        Tu horario quedó confirmado directamente. Te esperamos en {selectedService?.name}.
                      </p>
                      <button onClick={() => setStep(1)} className="text-[12px] font-semibold cursor-pointer" style={{ color: brandColor }}>
                        Agendar otra cita
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
      </section>

      {/* CENTERED EDITORIAL STATEMENT + 5-ICON TRUST STRIP */}
      <section className="max-w-4xl mx-auto px-4 py-14 text-center space-y-6">
        <div className="space-y-2">
          <h2 className="text-[26px] md:text-[32px] font-bold tracking-tight text-[#111827]">
            {site?.hero_title || 'Permítete lucir increíble'}
          </h2>
          <p className="text-[14px] text-[#5f6672] max-w-xl mx-auto leading-relaxed">
            {site?.hero_subtitle || 'En nuestro estudio cuidamos cada detalle de tu imagen con especialistas certificados y productos de primera línea.'}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
          {trustBadges.map((b, i) => {
            const Icon = b.icon;
            return (
              <div
                key={i}
                className="border rounded-xl py-4 px-2 flex flex-col items-center gap-2"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <Icon className="w-5 h-5" style={{ color: theme.primaryDark }} />
                <span className="text-[11px] font-medium" style={{ color: theme.textMuted }}>{b.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-COLUMN EDGE-TO-EDGE SHOWCASE STRIP */}
      <section className="grid grid-cols-2 lg:grid-cols-4">
        {showcaseTiles.map((tile, i) => (
          <div key={i} className="relative aspect-square overflow-hidden group">
            <img
              src={tile.image}
              alt={tile.title}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              loading="lazy"
            />
            <div
              className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center transition-colors text-white"
              style={{
                backgroundColor: tile.highlight ? `${theme.primaryDark}cc` : 'rgba(20,12,16,0.38)',
              }}
            >
              <h3 className="text-[18px] font-bold tracking-tight">{tile.title}</h3>
              {tile.href ? (
                <a href={tile.href} className="mt-3 px-4 py-1.5 rounded-md bg-white text-[#111827] text-[11px] font-semibold uppercase tracking-wider">
                  Ver catálogo
                </a>
              ) : (
                <a
                  href="#servicios"
                  onClick={() => setActiveCategory(tile.catId || 'all')}
                  className="mt-3 px-4 py-1.5 rounded-md bg-white text-[#111827] text-[11px] font-semibold uppercase tracking-wider"
                >
                  Explorar
                </a>
              )}
            </div>
          </div>
        ))}
      </section>

      {/* SPLIT FEATURE SECTION (CONÓCENOS) */}
      <section id="conocenos" className="py-14" style={{ backgroundColor: theme.surfaceSoft }}>
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <h2 className="text-[26px] md:text-[32px] font-bold tracking-tight leading-tight">
              {site?.about_title || 'Conócenos'}
            </h2>
            <p className="text-[14px] leading-relaxed" style={{ color: theme.textMuted }}>{site?.about_content}</p>
            {(site?.about_highlights || []).length > 0 && (
              <ul className="space-y-1.5">
                {site.about_highlights.map((h: string, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-[13px]">
                    <Check className="w-4 h-4 shrink-0" style={{ color: theme.primaryDark }} />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <a
              href="#booking-card"
              style={{ backgroundColor: theme.primaryDark }}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-full text-white text-[12px] font-semibold uppercase tracking-wider shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" /> Reservar ahora
            </a>
          </div>

          <div className="md:col-span-6 grid grid-cols-2 gap-3">
            {professionals.slice(0, 4).map((prof: any) => (
              <div
                key={prof.id}
                className="border rounded-2xl p-4 flex items-center gap-3"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                {prof.avatar_url ? (
                  <img src={prof.avatar_url} alt={prof.name} className="w-10 h-10 rounded-full object-cover shrink-0 border" style={{ borderColor: theme.border }} />
                ) : (
                  <div
                    className="w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0"
                    style={{ backgroundColor: theme.surfaceSoft, color: theme.primaryDeep }}
                  >
                    {prof.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate">{prof.name}</div>
                  <div className="text-[11px] truncate" style={{ color: theme.textMuted }}>{prof.specialty || 'Especialista'}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICIOS EN CUADRÍCULA DE 2 COLUMNAS */}
      {site?.show_services !== false && (
        <section id="servicios" className="max-w-6xl w-full mx-auto px-4 py-14 space-y-6">
          <div className="text-center space-y-3">
            <h2 className="text-[26px] font-bold tracking-tight">Nuestros Servicios</h2>
            <div className="inline-flex flex-wrap justify-center gap-1.5">
              <button
                onClick={() => setActiveCategory('all')}
                className="px-3.5 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors"
                style={
                  activeCategory === 'all'
                    ? { backgroundColor: theme.primaryDark, color: '#ffffff', borderColor: theme.primaryDark }
                    : { backgroundColor: theme.surface, color: theme.textMuted, borderColor: theme.border }
                }
              >
                Todos
              </button>
              {categories.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(String(cat.id))}
                  className="px-3.5 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer transition-colors"
                  style={
                    activeCategory === String(cat.id)
                      ? { backgroundColor: theme.primaryDark, color: '#ffffff', borderColor: theme.primaryDark }
                      : { backgroundColor: theme.surface, color: theme.textMuted, borderColor: theme.border }
                  }
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div ref={servicesCarouselRef} className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 md:grid md:grid-cols-2 md:gap-5">
            {filteredServices.map((svc: any) => (
              <div
                key={svc.id}
                className="w-[calc(50%-5px)] md:w-auto shrink-0 snap-start border rounded-2xl overflow-hidden flex flex-col md:flex-row"
                style={{ backgroundColor: theme.surface, borderColor: theme.border }}
              >
                <div className="md:w-44 aspect-[4/3] md:aspect-auto shrink-0 border-b md:border-b-0 md:border-r" style={{ borderColor: theme.border, backgroundColor: theme.surfaceSoft }}>
                  <img src={svc.image_url || '/images/demo/service-hair.jpg'} alt={svc.name} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="p-3 md:p-4 flex flex-col justify-between gap-2.5 flex-1">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] md:text-[11px] font-medium truncate" style={{ color: theme.textMuted }}>
                        {svc.categoryName}
                      </span>
                      <span className="text-[13px] md:text-[15px] font-bold tabular-nums shrink-0" style={{ color: theme.primaryDeep }}>
                        {formatMoney(svc.price_cents)}
                      </span>
                    </div>
                    <h3 className="text-[13px] md:text-[15px] font-semibold leading-snug line-clamp-2">{svc.name}</h3>
                    <div className="text-[11px] md:text-[12px] flex items-center gap-1 tabular-nums" style={{ color: theme.textMuted }}>
                      <Clock className="w-3 h-3 md:w-3.5 md:h-3.5" /> {svc.duration_minutes} min
                    </div>
                  </div>
                  <button
                    onClick={() => handleSelectService(svc, true)}
                    className="w-full h-8 md:h-9 rounded-full border text-[11px] md:text-[12px] font-semibold cursor-pointer transition-colors"
                    style={{ borderColor: theme.border, backgroundColor: theme.surfaceSoft, color: theme.primaryDeep }}
                  >
                    Reservar
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex md:hidden items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollCarousel(servicesCarouselRef, -1)}
              aria-label="Servicios anteriores"
              className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-2xs"
              style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.primaryDeep }}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-medium" style={{ color: theme.textMuted }}>Desliza o usa las flechas</span>
            <button
              type="button"
              onClick={() => scrollCarousel(servicesCarouselRef, 1)}
              aria-label="Siguientes servicios"
              className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-2xs"
              style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.primaryDeep }}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* PRODUCTOS (Carrusel horizontal en móvil, cuadrícula en escritorio) */}
      {site?.show_products !== false && products.length > 0 && (
        <section id="productos" className="border-t py-14" style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border }}>
          <div className="max-w-6xl mx-auto px-4 space-y-5">
            <div className="text-center space-y-1">
              <h2 className="text-[26px] font-bold tracking-tight">Elige tu Cuidado Ideal</h2>
              <p className="text-[13px]" style={{ color: theme.textMuted }}>Productos disponibles en recepción y durante tu cita.</p>
            </div>
            <div ref={productsCarouselRef} className="flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
              {products.map((p: any) => (
                <div
                  key={p.id}
                  className="w-[calc(50%-5px)] sm:w-auto shrink-0 snap-start border rounded-2xl overflow-hidden flex flex-col"
                  style={{ backgroundColor: theme.surface, borderColor: theme.border }}
                >
                  <div className="aspect-square border-b overflow-hidden" style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border }}>
                    <img src={p.image_url || '/images/demo/product-care.jpg'} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-4 text-center space-y-1">
                    <div className="text-[13px] font-semibold truncate">{p.name}</div>
                    <div className="text-[13px] font-bold tabular-nums" style={{ color: theme.primaryDark }}>
                      {formatMoney(p.price_cents)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex sm:hidden items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => scrollCarousel(productsCarouselRef, -1)}
                aria-label="Productos anteriores"
                className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-2xs"
                style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.primaryDeep }}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[11px] font-medium" style={{ color: theme.textMuted }}>Desliza o usa las flechas</span>
              <button
                type="button"
                onClick={() => scrollCarousel(productsCarouselRef, 1)}
                aria-label="Siguientes productos"
                className="w-9 h-9 rounded-full border flex items-center justify-center cursor-pointer shadow-2xs"
                style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.primaryDeep }}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* CONTÁCTANOS */}
      <section id="contactanos" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
        <h2 className="text-[22px] font-bold tracking-tight text-center">Contáctanos</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border rounded-2xl p-4 space-y-1 text-[13px]" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <div className="flex items-center gap-2 font-semibold"><MapPin className="w-4 h-4" style={{ color: theme.primaryDark }} /> Dirección</div>
            <p style={{ color: theme.textMuted }}>{site?.contact_address || branches[0]?.address || '—'}</p>
          </div>
          <div className="border rounded-2xl p-4 space-y-1 text-[13px]" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <div className="flex items-center gap-2 font-semibold"><Phone className="w-4 h-4" style={{ color: theme.primaryDark }} /> Teléfono y Horarios</div>
            <p style={{ color: theme.textMuted }}>{site?.contact_phone || branches[0]?.phone || '—'}</p>
            <p style={{ color: theme.textMuted }}>{site?.contact_hours || 'Lun a Sáb · 09:00 – 20:00'}</p>
          </div>
          <div className="border rounded-2xl p-4 space-y-1 text-[13px]" style={{ backgroundColor: theme.surface, borderColor: theme.border }}>
            <div className="flex items-center gap-2 font-semibold"><Mail className="w-4 h-4" style={{ color: theme.primaryDark }} /> Correo</div>
            <p style={{ color: theme.textMuted }}>{site?.contact_email || 'contacto@negocio.test'}</p>
          </div>
        </div>
      </section>

      <footer className="border-t pt-12 pb-8" style={{ backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }}>
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b" style={{ borderColor: theme.border }}>
          {/* Brand */}
          <div className="space-y-3">
            <div className="text-[22px] font-bold tracking-tight lowercase flex items-baseline">
              <span>{agency.name}</span>
              <span style={{ color: theme.primaryDark }}>.</span>
            </div>
            <p className="text-[13px] leading-relaxed" style={{ color: theme.textMuted }}>
              {site?.hero_subtitle || 'Reserva tu cita en línea en segundos con especialistas certificados.'}
            </p>
          </div>

          {/* Navigation */}
          <div className="space-y-2.5">
            <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: theme.primaryDeep }}>
              Navegación
            </div>
            <ul className="space-y-1.5 text-[13px]" style={{ color: theme.textMuted }}>
              <li><a href="#inicio" className="hover:underline">Inicio</a></li>
              {site?.show_services !== false && <li><a href="#servicios" className="hover:underline">Servicios</a></li>}
              {site?.show_products !== false && products.length > 0 && <li><a href="#productos" className="hover:underline">Productos</a></li>}
              <li><a href="#conocenos" className="hover:underline">Conócenos</a></li>
              <li><a href="#contactanos" className="hover:underline">Contáctanos</a></li>
              <li><Link to="/login" className="hover:underline">Acceso Staff</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div className="space-y-2.5">
            <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: theme.primaryDeep }}>
              Contacto
            </div>
            <ul className="space-y-1.5 text-[13px]" style={{ color: theme.textMuted }}>
              <li>{site?.contact_address || branches[0]?.address || 'Sucursal principal'}</li>
              <li>{site?.contact_phone || branches[0]?.phone || '—'}</li>
              <li>{site?.contact_hours || 'Lun a Sáb · 09:00 – 20:00'}</li>
              <li>{site?.contact_email || 'contacto@negocio.test'}</li>
            </ul>
          </div>

          {/* Social Links */}
          <div className="space-y-3">
            <div className="text-[12px] font-bold uppercase tracking-wider" style={{ color: theme.primaryDeep }}>
              Síguenos
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {site?.instagram_url && (
                <a
                  href={site.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-full border text-[12px] font-semibold transition-colors"
                  style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border, color: theme.primaryDeep }}
                >
                  Instagram
                </a>
              )}
              {site?.facebook_url && (
                <a
                  href={site.facebook_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-full border text-[12px] font-semibold transition-colors"
                  style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border, color: theme.primaryDeep }}
                >
                  Facebook
                </a>
              )}
              {site?.tiktok_url && (
                <a
                  href={site.tiktok_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-full border text-[12px] font-semibold transition-colors"
                  style={{ backgroundColor: theme.surfaceSoft, borderColor: theme.border, color: theme.primaryDeep }}
                >
                  TikTok
                </a>
              )}
              {site?.whatsapp_number && (
                <a
                  href={`https://wa.me/${String(site.whatsapp_number).replace(/[^0-9]/g, '')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-full text-[12px] font-semibold text-white transition-colors"
                  style={{ backgroundColor: theme.primaryDark }}
                >
                  WhatsApp
                </a>
              )}
              {!site?.instagram_url && !site?.facebook_url && !site?.tiktok_url && !site?.whatsapp_number && (
                <span className="text-[12px]" style={{ color: theme.textMuted }}>
                  Configura tus redes sociales desde Portal Web.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px]" style={{ color: theme.textMuted }}>
          <span>© {new Date().getFullYear()} {agency.name}. Todos los derechos reservados.</span>
          <span>Impulsado por Atelier Cloud</span>
        </div>
      </footer>
    </div>
  );
}
