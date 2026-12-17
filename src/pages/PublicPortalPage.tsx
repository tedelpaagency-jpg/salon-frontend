import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Scissors,
  ShoppingBag,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatMoney, springPresets } from '@/lib/format';

export default function PublicPortalPage() {
  const { agencySlug } = useParams();
  const [data, setData] = useState<any>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedService, setSelectedService] = useState<any>(null);
  const [selectedProf, setSelectedProf] = useState<any>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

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

  const slides = useMemo(() => {
    if (!data) return [];
    const baseHero = {
      image: data.site?.hero_image_url || '/images/demo/hero-salon.jpg',
      tag: 'Nuestro Estudio',
      title: data.agency.name,
    };
    const svcSlides = (data.categories || [])
      .flatMap((c: any) => c.services || [])
      .slice(0, 4)
      .map((s: any) => ({
        image: s.image_url || '/images/demo/service-hair.jpg',
        tag: formatMoney(s.price_cents),
        title: s.name,
      }));
    return [baseHero, ...svcSlides];
  }, [data]);

  useEffect(() => {
    if (slides.length <= 1 || carouselPaused) return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(id);
  }, [slides.length, carouselPaused]);

  if (!data) {
    return <div className="min-h-dvh flex items-center justify-center text-[14px] text-[#5f6672]">Cargando portal...</div>;
  }

  const { agency, branches, categories, products, professionals, site } = data;
  const brandColor = site?.primary_color || '#b8336a';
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
      const res = await api<{ message: string }>(`/public/portal/${agency.slug}/book`, {
        method: 'POST',
        body: form,
      });
      toast.success(res.message);
      setStep(5);
    } catch (err: any) {
      toast.error(err.message || 'Error al enviar solicitud');
    } finally {
      setSubmitting(false);
    }
  };

  const currentSlide = slides[slideIdx] || slides[0];

  return (
    <div className="min-h-dvh bg-[#fbf7f8] text-[#111827] flex flex-col scroll-smooth">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#e5e7eb]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center gap-2.5 shrink-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-semibold"
              style={{ backgroundColor: brandColor }}
            >
              {agency.name.slice(0, 2).toUpperCase()}
            </div>
            <span className="text-[15px] font-bold tracking-tight">{agency.name}</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#5f6672]">
            <a href="#inicio" className="hover:text-[#111827] transition-colors">Inicio</a>
            {site?.show_services !== false && <a href="#servicios" className="hover:text-[#111827] transition-colors">Servicios</a>}
            {site?.show_products !== false && products.length > 0 && <a href="#productos" className="hover:text-[#111827] transition-colors">Productos</a>}
            <a href="#conocenos" className="hover:text-[#111827] transition-colors">Conócenos</a>
            <a href="#contactanos" className="hover:text-[#111827] transition-colors">Contáctanos</a>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href="#booking-card"
              className="md:hidden text-[12px] font-semibold px-3 py-1.5 rounded-lg text-white"
              style={{ backgroundColor: brandColor }}
            >
              Reservar
            </a>
            <Link
              to="/login"
              className="text-[12px] font-medium px-3 py-1.5 rounded-lg border border-[#e5e7eb] bg-white text-[#111827] hover:bg-[#f3f4f6] transition-colors"
            >
              Acceso Staff
            </Link>
          </div>
        </div>
      </header>

      {/* HERO BANNER + CARRUSEL (Left) + BOOKING FORM (Right) */}
      <section id="inicio" className="max-w-6xl w-full mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5 lg:pt-2">
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={springPresets.snappy}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold"
              style={{ backgroundColor: '#fdf2f7', color: brandColor }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {site?.hero_badge || `Reserva en línea · ${agency.name}`}
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springPresets.smooth, delay: 0.05 }}
              className="text-[32px] md:text-[42px] font-bold tracking-tight leading-[1.12]"
            >
              {site?.hero_title || 'Tu estilo, en manos de especialistas'}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springPresets.smooth, delay: 0.1 }}
              className="text-[15px] md:text-[17px] text-[#5f6672] leading-relaxed max-w-xl"
            >
              {site?.hero_subtitle || 'Elige tu servicio, especialista y horario disponible en tiempo real.'}
            </motion.p>

            {branches.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {branches.map((b: any) => (
                  <div key={b.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#e5e7eb] text-[12px]">
                    <MapPin className="w-3.5 h-3.5" style={{ color: brandColor }} />
                    <span className="font-medium">{b.name}</span>
                    {b.open_time && <span className="text-[#5f6672] tabular-nums">· {b.open_time}–{b.close_time}</span>}
                  </div>
                ))}
              </div>
            )}

            {/* Animated Hero Carousel */}
            {currentSlide && (
              <div
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
                className="relative rounded-2xl overflow-hidden border border-[#e5e7eb] bg-white aspect-[16/9]"
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={slideIdx}
                    src={currentSlide.image}
                    alt={currentSlide.title}
                    initial={{ opacity: 0, scale: 1.03 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                    className="w-full h-full object-cover"
                    decoding="async"
                  />
                </AnimatePresence>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 via-black/25 to-transparent p-4 flex items-end justify-between gap-3">
                  <div className="text-white">
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm">
                      {currentSlide.tag}
                    </span>
                    <div className="text-[15px] font-semibold mt-1">{currentSlide.title}</div>
                  </div>

                  {slides.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Anterior"
                        onClick={() => setSlideIdx((p) => (p - 1 + slides.length) % slides.length)}
                        className="w-8 h-8 rounded-full bg-white/90 text-[#111827] flex items-center justify-center hover:bg-white cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Siguiente"
                        onClick={() => setSlideIdx((p) => (p + 1) % slides.length)}
                        className="w-8 h-8 rounded-full bg-white/90 text-[#111827] flex items-center justify-center hover:bg-white cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {slides.length > 1 && (
                  <div className="absolute top-3 right-3 flex gap-1.5">
                    {slides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Ir a imagen ${idx + 1}`}
                        onClick={() => setSlideIdx(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Formulario de Reserva UX */}
          <div id="booking-card" className="lg:col-span-5 bg-white border border-[#e5e7eb] rounded-2xl overflow-hidden lg:sticky lg:top-20">
            <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex items-center justify-between">
              <div className="flex items-center gap-2">
                {step > 1 && step < 5 && (
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                    className="w-8 h-8 -ml-1.5 rounded-lg flex items-center justify-center hover:bg-[#f3f4f6] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </motion.button>
                )}
                <div>
                  <div className="text-[14px] font-semibold">Reserva tu cita</div>
                  <div className="text-[11px] text-[#5f6672]">{step < 5 ? `Paso ${step} de 4` : 'Solicitud enviada'}</div>
                </div>
              </div>
            </div>

            <div className="h-1 bg-[#f8dbe8]">
              <motion.div
                className="h-full"
                style={{ backgroundColor: brandColor }}
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={springPresets.smooth}
              />
            </div>

            <div className="p-5">
              {branches.length > 1 && step < 5 && (
                <div className="mb-3">
                  <label className="block text-[11px] font-medium text-[#5f6672] mb-1.5">Sucursal</label>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {branches.map((b: any) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, branch_id: b.id }))}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border cursor-pointer transition-colors ${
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
                  <motion.div key="s1" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {categories.map((cat: any) => (
                      <div key={cat.id} className="space-y-1.5">
                        <div className="text-[11px] font-semibold text-[#5f6672]">{cat.name}</div>
                        {cat.services.map((svc: any) => (
                          <motion.button
                            key={svc.id}
                            type="button"
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleSelectService(svc)}
                            className="w-full text-left border border-[#e5e7eb] hover:border-[#b8336a]/60 rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={svc.image_url || '/images/demo/service-hair.jpg'}
                                alt={svc.name}
                                className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#e5e7eb]"
                                loading="lazy"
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
                        className="w-full text-left border border-[#e5e7eb] hover:border-[#b8336a]/60 rounded-xl p-3 flex items-center justify-between cursor-pointer"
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
                      <label htmlFor="booking-date" className="block text-[12px] font-medium text-[#5f6672] mb-1">
                        Fecha de la cita
                      </label>
                      <div className="relative">
                        <Calendar className="w-4 h-4 text-[#5f6672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="booking-date"
                          type="date"
                          min={today}
                          value={form.date}
                          onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                          className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#d1d5db] text-[13px] tabular-nums focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15"
                        />
                      </div>
                    </div>
                    {loadingSlots ? (
                      <div className="text-[12px] text-[#5f6672] py-4 text-center">Consultando horarios...</div>
                    ) : slots.length === 0 ? (
                      <div className="text-[12px] text-[#5f6672] py-4 text-center">Sin horarios libres este día.</div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 max-h-[220px] overflow-y-auto">
                        {slots.map((slot) => (
                          <motion.button
                            key={slot}
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => {
                              setForm((p) => ({ ...p, time: slot }));
                              setStep(4);
                            }}
                            className="h-9 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] hover:bg-[#fdf2f7] hover:border-[#b8336a] text-[12px] font-semibold tabular-nums cursor-pointer"
                          >
                            {slot}
                          </motion.button>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}

                {step === 4 && selectedService && selectedProf && (
                  <motion.form key="s4" onSubmit={handleSubmit} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-3">
                    <div className="bg-[#fdf2f7] rounded-lg p-2.5 text-[12px] text-[#6b1d3e] tabular-nums">
                      <strong>{selectedService.name}</strong> · {form.date} {form.time} con {selectedProf.name}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="f-name" className="block text-[11px] font-medium text-[#5f6672] mb-1">Nombre *</label>
                        <input id="f-name" type="text" required value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15" />
                      </div>
                      <div>
                        <label htmlFor="l-name" className="block text-[11px] font-medium text-[#5f6672] mb-1">Apellido *</label>
                        <input id="l-name" type="text" required value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15" />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="f-phone" className="block text-[11px] font-medium text-[#5f6672] mb-1">Teléfono *</label>
                      <input id="f-phone" type="tel" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15" />
                    </div>
                    <div>
                      <label htmlFor="f-email" className="block text-[11px] font-medium text-[#5f6672] mb-1">Correo electrónico *</label>
                      <input id="f-email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15" />
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      type="submit"
                      disabled={submitting}
                      className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      {submitting ? 'Enviando solicitud...' : 'Solicitar cita'}
                    </motion.button>
                  </motion.form>
                )}

                {step === 5 && (
                  <motion.div key="s5" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-4 space-y-3">
                    <div className="w-10 h-10 rounded-full bg-[#dcfce7] text-[#14532d] flex items-center justify-center mx-auto">
                      <Check className="w-5 h-5" />
                    </div>
                    <div className="text-[15px] font-bold">Solicitud enviada</div>
                    <p className="text-[12px] text-[#5f6672]">Horario apartado por {agency.booking_hold_minutes} min. Recibirás correo al confirmar.</p>
                    <button onClick={() => setStep(1)} className="text-[12px] font-semibold text-[#b8336a] cursor-pointer">
                      Agendar otra cita
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* SERVICIOS EN CUADRÍCULA DE 2 COLUMNAS CON ANIMACIÓN */}
      {site?.show_services !== false && (
        <section id="servicios" className="bg-white border-y border-[#e5e7eb] py-12">
          <div className="max-w-6xl mx-auto px-4 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-[24px] font-bold tracking-tight">Nuestros Servicios</h2>
                <p className="text-[14px] text-[#5f6672]">Selecciona cualquier tratamiento para iniciar tu reserva.</p>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  onClick={() => setActiveCategory('all')}
                  className={`relative px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer whitespace-nowrap z-10 ${
                    activeCategory === 'all' ? 'text-white' : 'text-[#5f6672] bg-[#f3f4f6]'
                  }`}
                >
                  {activeCategory === 'all' && (
                    <motion.div layoutId="portal-cat-pill" transition={springPresets.snappy} className="absolute inset-0 bg-[#111827] rounded-full -z-10" />
                  )}
                  Todos
                </button>
                {categories.map((cat: any) => {
                  const active = activeCategory === String(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setActiveCategory(String(cat.id))}
                      className={`relative px-3 py-1.5 rounded-full text-[12px] font-medium cursor-pointer whitespace-nowrap z-10 ${
                        active ? 'text-white' : 'text-[#5f6672] bg-[#f3f4f6]'
                      }`}
                    >
                      {active && (
                        <motion.div layoutId="portal-cat-pill" transition={springPresets.snappy} className="absolute inset-0 bg-[#111827] rounded-full -z-10" />
                      )}
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {filteredServices.map((svc: any, index: number) => (
                <motion.div
                  key={svc.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ ...springPresets.smooth, delay: Math.min(index * 0.04, 0.25) }}
                  whileHover={{ y: -2 }}
                  className="border border-[#e5e7eb] rounded-2xl overflow-hidden flex flex-col sm:flex-row bg-[#f9fafb]/50"
                >
                  <div className="sm:w-44 aspect-[16/10] sm:aspect-auto bg-white overflow-hidden shrink-0 border-b sm:border-b-0 sm:border-r border-[#e5e7eb]">
                    <img
                      src={svc.image_url || '/images/demo/service-hair.jpg'}
                      alt={svc.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-medium text-[#5f6672]">{svc.categoryName}</span>
                        <h3 className="text-[15px] font-semibold mt-0.5">{svc.name}</h3>
                        <div className="text-[12px] text-[#5f6672] flex items-center gap-1 mt-1 tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          {svc.duration_minutes} min
                        </div>
                      </div>
                      <span className="text-[15px] font-bold tabular-nums shrink-0">{formatMoney(svc.price_cents)}</span>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={() => handleSelectService(svc, true)}
                      className="w-full h-9 rounded-lg border border-[#e5e7eb] bg-white hover:border-[#b8336a] hover:text-[#6b1d3e] text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      Reservar este servicio
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PRODUCTOS */}
      {site?.show_products !== false && products.length > 0 && (
        <section id="productos" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
          <div>
            <h2 className="text-[24px] font-bold tracking-tight">Productos en Tienda</h2>
            <p className="text-[14px] text-[#5f6672]">Disponibles en recepción y durante tu cita.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p: any, i: number) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ ...springPresets.smooth, delay: Math.min(i * 0.04, 0.2) }}
                whileHover={{ y: -2 }}
                className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-[#f9fafb] border-b border-[#e5e7eb] overflow-hidden">
                  <img
                    src={p.image_url || '/images/demo/product-care.jpg'}
                    alt={p.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ShoppingBag className="w-4 h-4 text-[#b8336a] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold truncate">{p.name}</div>
                      <div className="text-[11px] text-[#5f6672]">{p.sku || 'Disponible en sucursal'}</div>
                    </div>
                  </div>
                  <span className="text-[14px] font-bold tabular-nums shrink-0">{formatMoney(p.price_cents)}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      <section id="conocenos" className="bg-white border-y border-[#e5e7eb] py-12">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-6 space-y-3">
            <h2 className="text-[24px] font-bold tracking-tight">{site?.about_title || 'Conócenos'}</h2>
            <p className="text-[14px] text-[#5f6672] leading-relaxed">{site?.about_content}</p>
            {(site?.about_highlights || []).length > 0 && (
              <ul className="space-y-1.5 pt-2">
                {site.about_highlights.map((h: string, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-[13px]">
                    <Check className="w-4 h-4 shrink-0" style={{ color: brandColor }} />
                    {h}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="md:col-span-6 space-y-3">
            <div className="text-[13px] font-semibold text-[#5f6672]">Nuestro Equipo</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {professionals.map((prof: any) => (
                <div key={prof.id} className="border border-[#e5e7eb] rounded-xl p-3.5 flex items-center gap-3 bg-[#f9fafb]/50">
                  <div className="w-10 h-10 rounded-full bg-[#fdf2f7] text-[#6b1d3e] font-semibold text-xs flex items-center justify-center shrink-0">
                    {prof.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold">{prof.name}</div>
                    <div className="text-[12px] text-[#5f6672]">{prof.specialty || 'Especialista'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="contactanos" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
        <h2 className="text-[24px] font-bold tracking-tight">Contáctanos</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-1.5 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><MapPin className="w-4 h-4" style={{ color: brandColor }} /> Dirección</div>
            <p className="text-[#5f6672]">{site?.contact_address || branches[0]?.address || '—'}</p>
          </div>
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-1.5 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><Phone className="w-4 h-4" style={{ color: brandColor }} /> Teléfono y Horarios</div>
            <p className="text-[#5f6672]">{site?.contact_phone || branches[0]?.phone || '—'}</p>
            <p className="text-[#5f6672]">{site?.contact_hours || 'Lun a Sáb · 09:00 – 20:00'}</p>
          </div>
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-1.5 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><Mail className="w-4 h-4" style={{ color: brandColor }} /> Correo</div>
            <p className="text-[#5f6672]">{site?.contact_email || 'contacto@negocio.test'}</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e5e7eb] bg-white py-6 text-center text-[12px] text-[#5f6672]">
        © {new Date().getFullYear()} {agency.name} · Impulsado por Atelier Cloud
      </footer>
    </div>
  );
}
