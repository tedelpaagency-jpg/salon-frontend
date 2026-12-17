import { useGSAP } from '@gsap/react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Columns3,
  CreditCard,
  ExternalLink,
  Globe,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { springPresets } from '@/lib/format';

gsap.registerPlugin(ScrollTrigger, useGSAP);

function SpotlightCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    el.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className={`group relative overflow-hidden rounded-2xl border border-[#f3d4e2] bg-white p-6 transition-shadow hover:shadow-lg ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background:
            'radial-gradient(280px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(216,107,149,0.16), transparent 75%)',
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

function CountUpStat({ target, suffix = '', label }: { target: number; suffix?: string; label: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obj = { count: 0 };
    const anim = gsap.to(obj, {
      count: target,
      duration: 1.4,
      ease: 'power2.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 90%',
        once: true,
      },
      onUpdate: () => setVal(Math.round(obj.count)),
    });
    return () => {
      anim.kill();
    };
  }, [target]);

  return (
    <div ref={ref} className="rounded-2xl border border-[#f3d4e2] bg-white/90 px-4 py-4 text-center shadow-2xs">
      <div className="text-[28px] md:text-[32px] font-bold tracking-tight text-[#6b1d3e] tabular-nums">
        {val}
        {suffix}
      </div>
      <div className="text-[12px] font-medium text-[#7c5667] mt-0.5">{label}</div>
    </div>
  );
}

export default function AteneaLandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [annual, setAnnual] = useState(true);
  const [activeShot, setActiveShot] = useState<'portal' | 'login'>('portal');

  const demoUrl = 'https://salon.tedelpa.com';
  const demoLoginUrl = 'https://salon.tedelpa.com/login';

  useEffect(() => {
    document.title = 'Atenea · Software SaaS para Salones, Barberías y Spa';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      gsap.from('.hero-reveal', {
        y: 26,
        opacity: 0,
        duration: 0.75,
        stagger: 0.1,
        ease: 'power3.out',
      });

      gsap.from('.feature-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#modulos',
          start: 'top 80%',
          once: true,
        },
      });

      gsap.from('.pricing-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#precios',
          start: 'top 82%',
          once: true,
        },
      });
    },
    { scope: rootRef }
  );

  const scrollTo = (id: string) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(id, { offset: -72 });
    } else {
      document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const features = [
    {
      icon: Globe,
      title: 'Portal de Reservas 24/7',
      desc: 'Tu propio sitio web editable con dominio personalizado, servicios, productos y agenda en segundos.',
    },
    {
      icon: Columns3,
      title: 'CRM Kanban & Tiempo Real',
      desc: 'Tableros Drag & Drop para el proceso de atención en vivo, clientes Walk-in y seguimiento comercial.',
    },
    {
      icon: Sparkles,
      title: 'Spa, Paquetes y Sesiones',
      desc: 'Control clínico de sesiones por paquete, kits de productos descontados del stock y fotos antes/después.',
    },
    {
      icon: CreditCard,
      title: 'Caja POS FIFO & Comisiones',
      desc: 'Cobros en orden de llegada, cálculo automático de comisiones por agente y wallet de pagos.',
    },
    {
      icon: CalendarDays,
      title: 'Agenda Inteligente Multi-sucursal',
      desc: 'Bloqueo automático por horarios, turnos, descansos, festivos y disponibilidad del equipo al instante.',
    },
    {
      icon: Store,
      title: 'Multi-negocio y Marca Blanca',
      desc: 'Sube tu logo, favicon y elige entre 6 paletas de colores que aplican al portal, login y panel.',
    },
  ];

  return (
    <div ref={rootRef} className="min-h-dvh bg-[#fdf6f9] text-[#2a1820] selection:bg-[#fde2ee]">
      {/* Floating Glass Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#f3d4e2] bg-white/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => scrollTo('#top')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#d86b95] to-[#b84a76] text-white font-bold text-[15px] flex items-center justify-center shadow-sm">
              A
            </div>
            <div className="text-left">
              <span className="text-[18px] font-bold tracking-tight text-[#2a1820]">atenea</span>
              <span className="text-[18px] font-bold text-[#d86b95]">.</span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#7c5667]">
            <button type="button" onClick={() => scrollTo('#modulos')} className="hover:text-[#2a1820] cursor-pointer">
              Módulos
            </button>
            <button type="button" onClick={() => scrollTo('#capturas')} className="hover:text-[#2a1820] cursor-pointer">
              Demo en vivo
            </button>
            <button type="button" onClick={() => scrollTo('#precios')} className="hover:text-[#2a1820] cursor-pointer">
              Precios
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={demoLoginUrl}
              className="hidden sm:inline-flex h-9 px-3.5 rounded-full border border-[#f3d4e2] bg-[#fdf2f7] text-[#6b1d3e] text-[12px] font-semibold items-center"
            >
              Acceso Staff
            </a>
            <motion.a
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              transition={springPresets.snappy}
              href={demoUrl}
              className="h-9 px-4 rounded-full bg-[#b84a76] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shadow-sm"
            >
              Probar Demo <ExternalLink className="w-3.5 h-3.5" />
            </motion.a>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section
        id="top"
        className="relative overflow-hidden py-16 md:py-24"
        style={{ background: 'linear-gradient(135deg, #fde2ee 0%, #fdf6f9 55%, #f9c6dc 100%)' }}
      >
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#d86b95]/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-white/70 blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 relative z-10 text-center space-y-6">
          <div className="hero-reveal inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#f3d4e2] text-[12px] font-semibold text-[#6b1d3e] shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-[#d86b95]" />
            Atenea Cloud · Software todo-en-uno para Salones, Barberías y Spa
          </div>

          <h1 className="hero-reveal text-[36px] sm:text-[48px] md:text-[60px] font-extrabold tracking-tight leading-[1.08] text-[#2a1820] max-w-4xl mx-auto">
            Tu salón, agenda, caja y spa en{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#b84a76] to-[#d86b95]">
              tiempo real
            </span>
          </h1>

          <p className="hero-reveal text-[15px] md:text-[18px] text-[#7c5667] max-w-2xl mx-auto leading-relaxed">
            Centraliza reservas en línea 24/7, tableros Kanban Drag &amp; Drop, control de sesiones Spa, caja POS con
            comisiones automáticas y tu propio portal web personalizable.
          </p>

          <div className="hero-reveal flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <motion.a
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={springPresets.snappy}
              href={demoUrl}
              className="w-full sm:w-auto h-12 px-7 rounded-full bg-[#b84a76] text-white text-[14px] font-bold inline-flex items-center justify-center gap-2 shadow-lg"
            >
              Ver Negocio Demo (Estudio Aura) <ArrowRight className="w-4 h-4" />
            </motion.a>
            <motion.button
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => scrollTo('#precios')}
              className="w-full sm:w-auto h-12 px-7 rounded-full border border-[#f3d4e2] bg-white text-[#6b1d3e] text-[14px] font-bold cursor-pointer shadow-2xs"
            >
              Ver planes y precios
            </motion.button>
          </div>

          {/* CountUp KPIs */}
          <div className="hero-reveal grid grid-cols-2 md:grid-cols-4 gap-3 pt-8 max-w-4xl mx-auto">
            <CountUpStat target={120} suffix="+" label="Negocios activos" />
            <CountUpStat target={45} suffix="s" label="Reserva promedio online" />
            <CountUpStat target={6} label="Temas de marca listos" />
            <CountUpStat target={100} suffix="%" label="Sincronizado en tiempo real" />
          </div>
        </div>
      </section>

      {/* LIVE SCREENSHOTS SHOWCASE (FROM salon.tedelpa.com) */}
      <section id="capturas" className="max-w-6xl mx-auto px-4 py-16 md:py-20 space-y-8">
        <div className="text-center space-y-3">
          <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">
            Conoce el negocio demo en vivo
          </h2>
          <p className="text-[14px] text-[#7c5667] max-w-xl mx-auto">
            Capturas reales de <span className="font-semibold text-[#6b1d3e]">salon.tedelpa.com</span>. Explora el portal
            de reservas o entra al panel con un clic.
          </p>

          <div className="inline-flex p-1 rounded-full bg-white border border-[#f3d4e2] gap-1">
            <button
              type="button"
              onClick={() => setActiveShot('portal')}
              className={`px-4 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                activeShot === 'portal' ? 'bg-[#b84a76] text-white' : 'text-[#7c5667]'
              }`}
            >
              Portal Web de Reservas
            </button>
            <button
              type="button"
              onClick={() => setActiveShot('login')}
              className={`px-4 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                activeShot === 'login' ? 'bg-[#b84a76] text-white' : 'text-[#7c5667]'
              }`}
            >
              Acceso Staff &amp; Demo 1-clic
            </button>
          </div>
        </div>

        <div className="rounded-[28px] border border-[#f3d4e2] bg-white p-3 md:p-5 shadow-xl">
          <div className="flex items-center justify-between px-3 pb-3 border-b border-[#f3d4e2] mb-3">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#fda4af]" />
              <span className="w-3 h-3 rounded-full bg-[#fcd34d]" />
              <span className="w-3 h-3 rounded-full bg-[#86efac]" />
            </div>
            <div className="text-[11px] font-medium text-[#7c5667] bg-[#fdf2f7] px-3 py-1 rounded-full">
              {activeShot === 'portal' ? 'https://salon.tedelpa.com/reservar/estudio-aura' : 'https://salon.tedelpa.com/login'}
            </div>
            <a
              href={activeShot === 'portal' ? demoUrl : demoLoginUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[12px] font-semibold text-[#b84a76] hover:underline inline-flex items-center gap-1"
            >
              Abrir <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <motion.img
            key={activeShot}
            initial={{ opacity: 0.4, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={springPresets.smooth}
            src={activeShot === 'portal' ? '/images/atenea/portal-preview.png' : '/images/atenea/login-preview.png'}
            alt={activeShot === 'portal' ? 'Portal público salon.tedelpa.com' : 'Login salon.tedelpa.com'}
            className="w-full rounded-2xl border border-[#f3d4e2] object-cover"
          />
        </div>
      </section>

      {/* FEATURES GRID WITH SPOTLIGHT CARDS */}
      <section id="modulos" className="bg-[#fdf2f7] border-y border-[#f3d4e2] py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">
              Diseñado para operar sin fricción
            </h2>
            <p className="text-[14px] text-[#7c5667] max-w-xl mx-auto">
              Cada módulo está conectado en tiempo real para que recepción, estilistas y administración trabajen sincronizados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feat, i) => {
              const Icon = feat.icon;
              return (
                <div key={i} className="feature-reveal">
                  <SpotlightCard className="h-full">
                    <div className="w-11 h-11 rounded-2xl bg-[#fdf2f7] border border-[#f3d4e2] text-[#b84a76] flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-[17px] font-bold text-[#2a1820]">{feat.title}</h3>
                    <p className="text-[13px] text-[#7c5667] mt-1.5 leading-relaxed">{feat.desc}</p>
                  </SpotlightCard>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICING SECTION (EXACT FORMAT FROM REFERENCE IMAGE) */}
      <section id="precios" className="max-w-5xl mx-auto px-4 py-16 md:py-24">
        <div className="rounded-[28px] border-2 border-[#2a1820] bg-[#fcfaf5] p-6 sm:p-10 shadow-xl space-y-8">
          {/* Top Billing Toggle */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className={`text-[15px] font-bold ${!annual ? 'text-[#2a1820]' : 'text-[#7c5667]'}`}>
              Mensual
            </span>

            <button
              type="button"
              onClick={() => setAnnual((a) => !a)}
              aria-label="Cambiar facturación mensual o anual"
              className="relative w-16 h-8 rounded-full border-2 border-[#2a1820] bg-[#dc2626] p-0.5 cursor-pointer flex items-center"
            >
              <motion.span
                layout
                transition={springPresets.snappy}
                className={`w-6 h-6 rounded-full bg-white border border-[#2a1820] shadow-xs ${
                  annual ? 'ml-auto' : 'mr-auto'
                }`}
              />
            </button>

            <span className={`text-[15px] font-bold ${annual ? 'text-[#2a1820]' : 'text-[#7c5667]'}`}>
              Anual
            </span>

            <span className="text-[14px] font-bold text-[#dc2626] line-through">-17%</span>

            <span className="px-3 py-1 rounded-lg border-2 border-[#2a1820] bg-[#16a34a] text-white text-[12px] font-extrabold tracking-wide uppercase">
              2 MESES GRATIS
            </span>
          </div>

          {/* 3-Column Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch pt-2">
            {/* BÁSICO */}
            <div className="pricing-reveal rounded-2xl border-2 border-[#2a1820] bg-[#f4f1ea] p-6 flex flex-col justify-between text-center space-y-6">
              <div className="space-y-4">
                <div className="text-[18px] font-extrabold tracking-wide uppercase text-[#2a1820]">BÁSICO</div>
                <div>
                  <div className="text-[36px] font-extrabold tracking-tight text-[#2a1820] tabular-nums leading-none">
                    {annual ? '290 €' : '29 €'}
                  </div>
                  <div className="text-[12px] font-bold uppercase text-[#7c5667] mt-1">
                    {annual ? '/AÑO' : '/MES'}
                  </div>
                </div>
                <div className="text-[14px] font-extrabold uppercase leading-snug text-[#2a1820]">
                  PARA TI
                  <span className="block text-[#dc2626]">SOLO</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold text-[#7c5667]">
                  <X className="w-4 h-4 text-[#dc2626]" />
                  <span className="line-through">Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-xl border-2 border-[#2a1820] bg-[#2a1820] text-white font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center hover:opacity-90 transition-opacity"
              >
                EMPEZAR
              </a>
            </div>

            {/* PRO (MOST CHOSEN) */}
            <div className="pricing-reveal relative rounded-2xl border-[3px] border-[#dc2626] bg-white p-6 pt-8 flex flex-col justify-between text-center space-y-5 shadow-lg">
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-lg border-2 border-[#2a1820] bg-[#dc2626] text-white text-[11px] font-extrabold tracking-wider uppercase whitespace-nowrap">
                EL MÁS ELEGIDO
              </span>

              <div className="space-y-3.5">
                <div className="text-[18px] font-extrabold tracking-wide uppercase text-[#2a1820]">PRO</div>
                <div>
                  <div className="text-[38px] font-extrabold tracking-tight text-[#dc2626] tabular-nums leading-none">
                    {annual ? '790 €' : '79 €'}
                  </div>
                  <div className="text-[12px] font-bold uppercase text-[#7c5667] mt-1">
                    {annual ? '/AÑO' : '/MES'}
                  </div>
                </div>

                <div className="inline-block px-3 py-1 rounded-lg border-2 border-[#2a1820] bg-[#16a34a] text-white text-[12px] font-extrabold uppercase tracking-wide">
                  AHORRAS {annual ? '158 €' : '15 €'}
                </div>

                <div className="text-[14px] font-extrabold uppercase leading-snug text-[#2a1820]">
                  PARA EQUIPOS
                  <span className="block text-[#dc2626]">DE HASTA 5</span>
                </div>

                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-bold text-[#2a1820]">
                  <Check className="w-4 h-4 text-[#16a34a]" strokeWidth={3} />
                  <span>Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-xl border-2 border-[#2a1820] bg-[#dc2626] text-white font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center shadow-[0_3px_0_#2a1820] active:translate-y-0.5 transition-all"
              >
                EMPEZAR
              </a>
            </div>

            {/* EMPRESA */}
            <div className="pricing-reveal rounded-2xl border-2 border-[#2a1820] bg-[#f4f1ea] p-6 flex flex-col justify-between text-center space-y-6">
              <div className="space-y-4">
                <div className="text-[18px] font-extrabold tracking-wide uppercase text-[#2a1820]">EMPRESA</div>
                <div>
                  <div className="text-[36px] font-extrabold tracking-tight text-[#2a1820] tabular-nums leading-none">
                    {annual ? '2.490 €' : '249 €'}
                  </div>
                  <div className="text-[12px] font-bold uppercase text-[#7c5667] mt-1">
                    {annual ? '/AÑO' : '/MES'}
                  </div>
                </div>
                <div className="text-[14px] font-extrabold uppercase leading-snug text-[#2a1820]">
                  PARA EMPRESAS
                  <span className="block text-[#dc2626]">DE MÁS DE 20</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-bold text-[#2a1820]">
                  <Check className="w-4 h-4 text-[#16a34a]" strokeWidth={3} />
                  <span>Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-xl border-2 border-[#2a1820] bg-[#2a1820] text-white font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center hover:opacity-90 transition-opacity"
              >
                EMPEZAR
              </a>
            </div>
          </div>

          {/* Bottom Guarantee */}
          <div className="flex items-center justify-center gap-2 pt-2 text-[14px] font-bold text-[#2a1820]">
            <ShieldCheck className="w-5 h-5 text-[#16a34a]" />
            <span>Sin permanencia · Cancela en un clic</span>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#f3d4e2] bg-white py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-[#7c5667]">
          <div className="font-bold text-[#2a1820]">
            atenea<span className="text-[#d86b95]">.</span>tedelpa.com
          </div>
          <div className="flex items-center gap-4">
            <a href={demoUrl} className="hover:text-[#b84a76] font-semibold">
              Negocio Demo (salon.tedelpa.com)
            </a>
            <a href={demoLoginUrl} className="hover:text-[#b84a76] font-semibold">
              Acceso Staff
            </a>
          </div>
          <div>© {new Date().getFullYear()} Atenea · Tedelpa</div>
        </div>
      </footer>
    </div>
  );
}
