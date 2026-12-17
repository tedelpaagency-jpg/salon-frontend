import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Check,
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
  UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
    <div className="min-h-dvh bg-white text-[#111827] flex flex-col scroll-smooth">
      {/* Minimal Editorial Top Header (Centered Brand) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#f2f2f2]">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <nav className="hidden md:flex items-center gap-5 text-[12px] font-medium text-[#5f6672]">
            <a href="#inicio" className="hover:text-[#111827]">Inicio</a>
            {site?.show_services !== false && <a href="#servicios" className="hover:text-[#111827]">Servicios</a>}
            {site?.show_products !== false && products.length > 0 && <a href="#productos" className="hover:text-[#111827]">Productos</a>}
            <a href="#conocenos" className="hover:text-[#111827]">Conócenos</a>
            <a href="#contactanos" className="hover:text-[#111827]">Contáctanos</a>
          </nav>

          <a href="#inicio" className="text-[20px] font-bold tracking-tight lowercase flex items-baseline">
            <span>{agency.name}</span>
            <span style={{ color: brandColor }}>.</span>
          </a>

          <div className="flex items-center gap-2">
            <a
              href="#booking-card"
              className="md:hidden text-[12px] font-semibold px-3 py-1.5 rounded-md text-white"
              style={{ backgroundColor: brandColor }}
            >
              Reservar
            </a>
            <Link
              to="/login"
              className="text-[12px] font-medium px-3 py-1.5 rounded-md border border-[#e5e7eb] text-[#111827] hover:bg-[#f9fafb]"
            >
              Acceso Staff
            </Link>
          </div>
        </div>
      </header>

      {/* HERO BANNER WITH FLOATING BOOKING FORM ON THE RIGHT */}
      <section id="inicio" className="relative bg-[#f6f6f7] overflow-hidden">
        <div className="max-w-6xl mx-auto relative min-h-[520px] md:min-h-[580px] flex flex-col md:block">
          {/* Full-bleed Hero Image */}
          <div className="h-[260px] md:h-full md:absolute md:inset-y-0 md:left-0 md:w-[68%] overflow-hidden">
            <img
              src={site?.hero_image_url || '/images/demo/hero-salon.jpg'}
              alt={agency.name}
              className="w-full h-full object-cover"
              decoding="async"
            />
          </div>

          {/* Overlapping White Floating Booking Card on the Right */}
          <div className="relative z-10 px-4 py-6 md:py-12 md:flex md:justify-end">
            <div
              id="booking-card"
              className="w-full md:w-[430px] bg-white border border-[#e5e7eb] shadow-xl rounded-xl overflow-hidden"
            >
              {/* Top accent bar */}
              <div className="h-1 bg-[#f8dbe8]">
                <motion.div
                  className="h-full"
                  style={{ backgroundColor: brandColor }}
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={springPresets.smooth}
                />
              </div>

              <div className="px-6 pt-5 pb-3 border-b border-[#f2f2f2] flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {step > 1 && step < 5 && (
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                      className="w-8 h-8 -ml-2 rounded-lg flex items-center justify-center hover:bg-[#f3f4f6] cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </motion.button>
                  )}
                  <div>
                    <h1 className="text-[18px] font-bold tracking-tight text-[#111827]">Agenda tu cita</h1>
                    <p className="text-[11px] text-[#5f6672]">
                      {step < 5 ? `Paso ${step} de 4 · Reserva inmediata` : 'Solicitud registrada'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#fdf2f7]" style={{ color: brandColor }}>
                  24/7
                </span>
              </div>

              <div className="p-6">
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
                    <motion.form key="s4" onSubmit={handleSubmit} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-2.5">
                      <div className="bg-[#fdf2f7] rounded-lg p-2.5 text-[12px] text-[#6b1d3e] tabular-nums">
                        <strong>{selectedService.name}</strong> · {form.date} {form.time} con {selectedProf.name}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label htmlFor="f-name" className="block text-[11px] font-medium text-[#5f6672] mb-1">Nombre *</label>
                          <input id="f-name" type="text" required value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                        </div>
                        <div>
                          <label htmlFor="l-name" className="block text-[11px] font-medium text-[#5f6672] mb-1">Apellido *</label>
                          <input id="l-name" type="text" required value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="f-phone" className="block text-[11px] font-medium text-[#5f6672] mb-1">Teléfono *</label>
                        <input id="f-phone" type="tel" required value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                      </div>
                      <div>
                        <label htmlFor="f-email" className="block text-[11px] font-medium text-[#5f6672] mb-1">Correo electrónico *</label>
                        <input id="f-email" type="email" required value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="submit"
                        disabled={submitting}
                        style={{ backgroundColor: brandColor }}
                        className="w-full h-10 rounded-lg text-white font-semibold text-[13px] inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {submitting ? 'Enviando...' : 'SOLICITAR CITA'}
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
                      <button onClick={() => setStep(1)} className="text-[12px] font-semibold cursor-pointer" style={{ color: brandColor }}>
                        Agendar otra cita
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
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
              <div key={i} className="border border-[#f2f2f2] bg-[#fafafa] rounded-lg py-4 px-2 flex flex-col items-center gap-2">
                <Icon className="w-5 h-5" style={{ color: brandColor }} />
                <span className="text-[11px] font-medium text-[#5f6672]">{b.label}</span>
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
              className={`absolute inset-0 flex flex-col items-center justify-center p-4 text-center transition-colors ${
                tile.highlight ? 'bg-[#b8336a]/75 text-white' : 'bg-black/35 group-hover:bg-black/45 text-white'
              }`}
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

      {/* SPLIT BLUSH FEATURE SECTION (CONÓCENOS) */}
      <section id="conocenos" className="bg-[#fdf2f7]/65 py-14">
        <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-6 space-y-4">
            <h2 className="text-[26px] md:text-[32px] font-bold tracking-tight leading-tight">
              {site?.about_title || 'Conócenos'}
            </h2>
            <p className="text-[14px] text-[#5f6672] leading-relaxed">{site?.about_content}</p>
            {(site?.about_highlights || []).length > 0 && (
              <ul className="space-y-1.5">
                {site.about_highlights.map((h: string, i: number) => (
                  <li key={i} className="flex items-center gap-2 text-[13px] text-[#111827]">
                    <Check className="w-4 h-4 shrink-0" style={{ color: brandColor }} />
                    {h}
                  </li>
                ))}
              </ul>
            )}
            <a
              href="#booking-card"
              style={{ backgroundColor: brandColor }}
              className="inline-flex items-center gap-2 px-5 h-10 rounded-md text-white text-[12px] font-semibold uppercase tracking-wider"
            >
              <Sparkles className="w-3.5 h-3.5" /> Reservar ahora
            </a>
          </div>

          <div className="md:col-span-6 grid grid-cols-2 gap-3">
            {professionals.slice(0, 4).map((prof: any) => (
              <div key={prof.id} className="bg-white border border-[#f8dbe8] rounded-xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#fdf2f7] text-[#6b1d3e] font-bold text-xs flex items-center justify-center shrink-0">
                  {prof.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('')}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold truncate">{prof.name}</div>
                  <div className="text-[11px] text-[#5f6672] truncate">{prof.specialty || 'Especialista'}</div>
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
                className={`px-3.5 py-1.5 rounded-md text-[12px] font-medium border cursor-pointer ${
                  activeCategory === 'all' ? 'bg-[#111827] text-white border-[#111827]' : 'bg-white border-[#e5e7eb] text-[#5f6672]'
                }`}
              >
                Todos
              </button>
              {categories.map((cat: any) => (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(String(cat.id))}
                  className={`px-3.5 py-1.5 rounded-md text-[12px] font-medium border cursor-pointer ${
                    activeCategory === String(cat.id) ? 'bg-[#111827] text-white border-[#111827]' : 'bg-white border-[#e5e7eb] text-[#5f6672]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredServices.map((svc: any) => (
              <div key={svc.id} className="border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col sm:flex-row bg-white">
                <div className="sm:w-44 aspect-[16/10] sm:aspect-auto bg-[#f9fafb] shrink-0 border-b sm:border-b-0 sm:border-r border-[#e5e7eb]">
                  <img src={svc.image_url || '/images/demo/service-hair.jpg'} alt={svc.name} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-medium text-[#5f6672]">{svc.categoryName}</span>
                      <h3 className="text-[15px] font-semibold mt-0.5">{svc.name}</h3>
                      <div className="text-[12px] text-[#5f6672] flex items-center gap-1 mt-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" /> {svc.duration_minutes} min
                      </div>
                    </div>
                    <span className="text-[15px] font-bold tabular-nums shrink-0">{formatMoney(svc.price_cents)}</span>
                  </div>
                  <button
                    onClick={() => handleSelectService(svc, true)}
                    className="w-full h-9 rounded-md border border-[#e5e7eb] hover:border-[#b8336a] hover:text-[#6b1d3e] text-[12px] font-semibold cursor-pointer transition-colors"
                  >
                    Reservar este servicio
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* PRODUCTOS */}
      {site?.show_products !== false && products.length > 0 && (
        <section id="productos" className="bg-[#f9fafb] border-t border-[#f2f2f2] py-14">
          <div className="max-w-6xl mx-auto px-4 space-y-6">
            <div className="text-center space-y-1">
              <h2 className="text-[26px] font-bold tracking-tight">Elige tu Cuidado Ideal</h2>
              <p className="text-[13px] text-[#5f6672]">Productos disponibles en recepción y durante tu cita.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {products.map((p: any) => (
                <div key={p.id} className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col">
                  <div className="aspect-square bg-[#f9fafb] border-b border-[#f2f2f2] overflow-hidden">
                    <img src={p.image_url || '/images/demo/product-care.jpg'} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="p-4 text-center space-y-1">
                    <div className="text-[13px] font-semibold truncate">{p.name}</div>
                    <div className="text-[13px] font-bold tabular-nums" style={{ color: brandColor }}>
                      {formatMoney(p.price_cents)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CONTÁCTANOS */}
      <section id="contactanos" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
        <h2 className="text-[22px] font-bold tracking-tight text-center">Contáctanos</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-[#e5e7eb] rounded-xl p-4 space-y-1 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><MapPin className="w-4 h-4" style={{ color: brandColor }} /> Dirección</div>
            <p className="text-[#5f6672]">{site?.contact_address || branches[0]?.address || '—'}</p>
          </div>
          <div className="border border-[#e5e7eb] rounded-xl p-4 space-y-1 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><Phone className="w-4 h-4" style={{ color: brandColor }} /> Teléfono y Horarios</div>
            <p className="text-[#5f6672]">{site?.contact_phone || branches[0]?.phone || '—'}</p>
            <p className="text-[#5f6672]">{site?.contact_hours || 'Lun a Sáb · 09:00 – 20:00'}</p>
          </div>
          <div className="border border-[#e5e7eb] rounded-xl p-4 space-y-1 text-[13px]">
            <div className="flex items-center gap-2 font-semibold"><Mail className="w-4 h-4" style={{ color: brandColor }} /> Correo</div>
            <p className="text-[#5f6672]">{site?.contact_email || 'contacto@negocio.test'}</p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#f2f2f2] bg-white py-6 text-center text-[12px] text-[#5f6672]">
        © {new Date().getFullYear()} {agency.name} · Impulsado por Atelier Cloud
      </footer>
    </div>
  );
}
