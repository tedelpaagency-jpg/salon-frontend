import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Mail,
  MapPin,
  Phone,
  Scissors,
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
            <a href="#inicio" className="hover:text-[#111827]">Inicio</a>
            {site?.show_services !== false && <a href="#servicios" className="hover:text-[#111827]">Servicios</a>}
            {site?.show_products !== false && products.length > 0 && <a href="#productos" className="hover:text-[#111827]">Productos</a>}
            <a href="#conocenos" className="hover:text-[#111827]">Conócenos</a>
            <a href="#contactanos" className="hover:text-[#111827]">Contáctanos</a>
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
              className="text-[12px] font-medium px-3 py-1.5 rounded-lg border border-[#e5e7eb] bg-white text-[#111827] hover:bg-[#f3f4f6]"
            >
              Acceso Staff
            </Link>
          </div>
        </div>
      </header>

      <section id="inicio" className="max-w-6xl w-full mx-auto px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5 lg:pt-4">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold"
              style={{ backgroundColor: '#fdf2f7', color: brandColor }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {site?.hero_badge || `Reserva en línea · ${agency.name}`}
            </span>

            <h1 className="text-[32px] md:text-[44px] font-bold tracking-tight leading-[1.12]">
              {site?.hero_title || 'Tu estilo, en manos de especialistas'}
            </h1>

            <p className="text-[15px] md:text-[17px] text-[#5f6672] leading-relaxed max-w-xl">
              {site?.hero_subtitle || 'Elige tu servicio, especialista y horario disponible en tiempo real.'}
            </p>

            {branches.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {branches.map((b: any) => (
                  <div key={b.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#e5e7eb] text-[12px]">
                    <MapPin className="w-3.5 h-3.5" style={{ color: brandColor }} />
                    <span className="font-medium">{b.name}</span>
                    {b.open_time && <span className="text-[#5f6672] tabular-nums">· {b.open_time}–{b.close_time}</span>}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl overflow-hidden border border-[#e5e7eb] bg-white aspect-[16/9]">
              <img
                src={site?.hero_image_url || '/images/demo/hero-salon.jpg'}
                alt={agency.name}
                className="w-full h-full object-cover"
                decoding="async"
              />
            </div>
          </div>

          <div id="booking-card" className="lg:col-span-5 bg-white border border-[#e5e7eb] rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#f2f2f2] flex items-center gap-2">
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
                <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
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
                            className="w-full text-left border border-[#e5e7eb] hover:border-[#b8336a]/60 rounded-xl p-3 flex items-center justify-between gap-2 cursor-pointer"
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
                    <div className="relative">
                      <Calendar className="w-4 h-4 text-[#5f6672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        min={today}
                        value={form.date}
                        onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#d1d5db] text-[13px] tabular-nums"
                      />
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
                  <motion.form key="s4" onSubmit={handleSubmit} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={springPresets.snappy} className="space-y-2.5">
                    <div className="bg-[#fdf2f7] rounded-lg p-2.5 text-[12px] text-[#6b1d3e] tabular-nums">
                      <strong>{selectedService.name}</strong> · {form.date} {form.time} con {selectedProf.name}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input type="text" required placeholder="Nombre *" value={form.first_name} onChange={(e) => setForm((p) => ({ ...p, first_name: e.target.value }))} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                      <input type="text" required placeholder="Apellido *" value={form.last_name} onChange={(e) => setForm((p) => ({ ...p, last_name: e.target.value }))} className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                    </div>
                    <input type="tel" required placeholder="Teléfono *" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                    <input type="email" required placeholder="Correo electrónico *" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
                    <motion.button whileTap={{ scale: 0.97 }} type="submit" disabled={submitting} className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] cursor-pointer">
                      {submitting ? 'Enviando...' : 'Solicitar cita'}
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

      {site?.show_services !== false && (
        <section id="servicios" className="bg-white border-y border-[#e5e7eb] py-12">
          <div className="max-w-6xl mx-auto px-4 space-y-6">
            <div>
              <h2 className="text-[24px] font-bold tracking-tight">Nuestros Servicios</h2>
              <p className="text-[14px] text-[#5f6672]">Selecciona cualquier tratamiento para iniciar tu reserva.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.flatMap((cat: any) =>
                cat.services.map((svc: any) => (
                  <div key={svc.id} className="border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col justify-between bg-[#f9fafb]/50">
                    <div className="aspect-[16/10] bg-white overflow-hidden border-b border-[#e5e7eb]">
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
                          <span className="text-[11px] font-medium text-[#5f6672]">{cat.name}</span>
                          <h3 className="text-[15px] font-semibold mt-0.5">{svc.name}</h3>
                          <div className="text-[12px] text-[#5f6672] flex items-center gap-1 mt-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5" />
                            {svc.duration_minutes} min
                          </div>
                        </div>
                        <span className="text-[15px] font-bold tabular-nums">{formatMoney(svc.price_cents)}</span>
                      </div>
                      <button onClick={() => handleSelectService(svc, true)} className="w-full h-9 rounded-lg border border-[#e5e7eb] bg-white hover:border-[#b8336a] text-[12px] font-semibold cursor-pointer">
                        Reservar este servicio
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      )}

      {site?.show_products !== false && products.length > 0 && (
        <section id="productos" className="max-w-6xl w-full mx-auto px-4 py-12 space-y-6">
          <div>
            <h2 className="text-[24px] font-bold tracking-tight">Productos en Tienda</h2>
            <p className="text-[14px] text-[#5f6672]">Disponibles en recepción y durante tu cita.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {products.map((p: any) => (
              <div key={p.id} className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden flex flex-col">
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
              </div>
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
