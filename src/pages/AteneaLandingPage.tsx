import { useGSAP } from '@gsap/react';
import { AnimatePresence, motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Columns3,
  CreditCard,
  ExternalLink,
  Globe,
  Palette,
  Percent,
  Radio,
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

const MODULE_SHOWCASE = [
  {
    id: 'portal',
    label: 'Portal Web',
    icon: Globe,
    url: 'https://salon.tedelpa.com/reservar/estudio-aura',
    image: '/images/atenea/portal-preview.png',
    title: 'Portal de reservas 24/7 con tu propia marca',
    summary:
      'Tus clientes reservan en menos de 45 segundos eligiendo sucursal, servicio, estilista y horario libre en tiempo real.',
    bullets: [
      'Banner completo personalizable, servicios, productos y sección Conócenos',
      'Carruseles táctiles optimizados para móvil y dominio propio por negocio',
    ],
  },
  {
    id: 'agenda',
    label: 'Agenda',
    icon: CalendarDays,
    url: 'https://salon.tedelpa.com/agenda',
    image: '/images/atenea/mod-agenda.png',
    title: 'Calendario inteligente por profesional y sucursal',
    summary:
      'Vista diaria, semanal y mensual con bloqueo automático de turnos, descansos, días festivos y duración por servicio.',
    bullets: [
      'Creación y reprogramación rápida de citas con validación de disponibilidad',
      'Indicador visual de estado: por confirmar, confirmada, en atención y pagada',
    ],
  },
  {
    id: 'crm',
    label: 'CRM Kanban',
    icon: Columns3,
    url: 'https://salon.tedelpa.com/crm',
    image: '/images/atenea/mod-crm.png',
    title: 'Tableros Kanban Drag & Drop en tiempo real',
    summary:
      'Controla tanto el flujo de clientes en cabina como tu pipeline comercial con arrastre instantáneo sincronizado vía WebSockets.',
    bullets: [
      'Disponibilidad del equipo en vivo (Disponible u Ocupado hasta HH:mm)',
      'Registro exprés de clientes sin cita (Walk-in) y perfil completo del cliente',
    ],
  },
  {
    id: 'spa',
    label: 'Spa y Sesiones',
    icon: Sparkles,
    url: 'https://salon.tedelpa.com/spa',
    image: '/images/atenea/mod-spa.png',
    title: 'Paquetes multisesión, kits y bitácora clínica',
    summary:
      'Vende paquetes de tratamientos con servicios y productos incluidos, descuenta inventario y registra cada sesión con fotos.',
    bullets: [
      'Progreso visual por sesión, vigencia y notas clínicas antes/después',
      'Extras agregados en cabina enviados directo a Caja o acumulados al final',
    ],
  },
  {
    id: 'caja',
    label: 'Caja POS',
    icon: CreditCard,
    url: 'https://salon.tedelpa.com/caja',
    image: '/images/atenea/mod-caja.png',
    title: 'Caja POS en orden FIFO y cálculo automático de bonos',
    summary:
      'Atiende por orden estricto de llegada, suma productos adicionales o extras de Spa y canjea puntos de lealtad al instante.',
    bullets: [
      'Cola ordenada por orden de envío a caja (primero en llegar, primero en cobrarse)',
      'Registro de ventas directas, métodos de pago y tickets por cliente',
    ],
  },
  {
    id: 'comisiones',
    label: 'Comisiones',
    icon: Percent,
    url: 'https://salon.tedelpa.com/comisiones',
    image: '/images/atenea/mod-comisiones.png',
    title: 'Comisiones por agente y Wallet de pagos',
    summary:
      'Configura porcentajes base globales o excepciones personalizadas por cada especialista en servicios y productos.',
    bullets: [
      'Vista individual por profesional con búsqueda y reglas personalizadas',
      'Wallet transparente para colaboradores con solicitudes y liquidación de pagos',
    ],
  },
  {
    id: 'configuracion',
    label: 'Configuración',
    icon: Palette,
    url: 'https://salon.tedelpa.com/configuracion',
    image: '/images/atenea/mod-configuracion.png',
    title: 'Temas globales, sucursales, equipo y marca blanca',
    summary:
      'El administrador define la paleta visual de toda la plataforma, sube el logo/favicon, crea sucursales y gestiona roles.',
    bullets: [
      '6 temas prediseñados que aplican al portal, login y panel de todo el equipo',
      'Gestión de sucursales, horarios, correos y rol opcional de Recepcionista',
    ],
  },
  {
    id: 'login',
    label: 'Acceso Demo',
    icon: Store,
    url: 'https://salon.tedelpa.com/login',
    image: '/images/atenea/login-preview.png',
    title: 'Acceso seguro por roles en 1 clic',
    summary:
      'Superadmin Global, Admin de Sucursal, Recepcionista, Caja y Colaboradores con vistas y permisos adaptados a cada puesto.',
    bullets: [
      'Prueba los 4 roles al instante desde la pantalla de acceso demo',
      'Diseño responsivo optimizado para escritorio, tablet y móvil',
    ],
  },
];

const FAQS = [
  {
    q: '¿Puedo manejar varias sucursales y diferentes negocios?',
    a: 'Sí. Atenea es multi-negocio y multi-sucursal: puedes administrar distintas sedes, horarios, inventarios y equipos desde una sola cuenta, e incluso asignar un dominio propio a cada negocio.',
  },
  {
    q: '¿Cómo funciona el tiempo real entre recepción, cabina y caja?',
    a: 'Utilizamos Laravel Reverb (WebSockets) para sincronizar citas nuevas, cambios en los tableros Kanban, sesiones Spa y cobros en Caja al instante, con alertas visuales y sonoras.',
  },
  {
    q: '¿Necesito instalar algo en mis computadoras o celulares?',
    a: 'No. Funciona 100% en la nube desde cualquier navegador moderno en Windows, Mac, tablet o teléfono móvil con interfaz adaptada tipo app nativa.',
  },
  {
    q: '¿Hay plazos forzosos o penalizaciones al cancelar?',
    a: 'Ninguno. Todos nuestros planes son sin permanencia y puedes cambiar de plan o cancelar en cualquier momento con un clic.',
  },
];

export default function AteneaLandingPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [annual, setAnnual] = useState(true);
  const [activeModId, setActiveModId] = useState<string>('portal');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const demoUrl = 'https://salon.tedelpa.com';
  const demoLoginUrl = 'https://salon.tedelpa.com/login';

  const activeMod = MODULE_SHOWCASE.find((m) => m.id === activeModId) || MODULE_SHOWCASE[0];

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

      gsap.from('.workflow-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.6,
        stagger: 0.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#flujo',
          start: 'top 82%',
          once: true,
        },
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

  const workflowSteps = [
    {
      step: '01',
      title: 'Reserva online o Walk-in',
      desc: 'El cliente agenda desde tu portal web 24/7 o lo registras al instante si llega sin cita viendo quién está libre.',
    },
    {
      step: '02',
      title: 'Atención en Kanban en vivo',
      desc: 'Recepción y estilistas mueven las tarjetas con Drag & Drop desde Por Confirmar hasta En Atención.',
    },
    {
      step: '03',
      title: 'Sesiones Spa y extras',
      desc: 'Registra sesiones de paquetes, adjunta fotos de avance y envía productos o servicios extra directo a Caja.',
    },
    {
      step: '04',
      title: 'Cobro FIFO y Comisiones',
      desc: 'Caja cobra en orden de llegada, descuenta stock, suma puntos de lealtad y abona la comisión al especialista.',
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
            <button type="button" onClick={() => scrollTo('#capturas')} className="hover:text-[#2a1820] cursor-pointer">
              Módulos en vivo
            </button>
            <button type="button" onClick={() => scrollTo('#flujo')} className="hover:text-[#2a1820] cursor-pointer">
              Cómo funciona
            </button>
            <button type="button" onClick={() => scrollTo('#modulos')} className="hover:text-[#2a1820] cursor-pointer">
              Capacidades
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

          <div className="hero-reveal grid grid-cols-2 md:grid-cols-4 gap-3 pt-8 max-w-4xl mx-auto">
            <CountUpStat target={120} suffix="+" label="Negocios activos" />
            <CountUpStat target={45} suffix="s" label="Reserva promedio online" />
            <CountUpStat target={8} label="Módulos integrados" />
            <CountUpStat target={100} suffix="%" label="Sincronizado en tiempo real" />
          </div>
        </div>
      </section>

      {/* INTERACTIVE MODULE GALLERY (ALL 8 REAL SCREENSHOTS FROM salon.tedelpa.com) */}
      <section id="capturas" className="max-w-6xl mx-auto px-4 py-16 md:py-20 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#fdf2f7] border border-[#f3d4e2] text-[11px] font-semibold text-[#6b1d3e]">
            <Radio className="w-3 h-3 text-[#d86b95]" /> Capturas reales de salon.tedelpa.com
          </div>
          <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">
            Explora cada módulo del sistema
          </h2>
          <p className="text-[14px] text-[#7c5667] max-w-2xl mx-auto">
            Selecciona cualquier módulo para ver su interfaz real en producción y cómo simplifica la operación diaria.
          </p>

          <div className="flex flex-wrap justify-center gap-1.5 pt-2">
            {MODULE_SHOWCASE.map((mod) => {
              const Icon = mod.icon;
              const active = mod.id === activeModId;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModId(mod.id)}
                  className={`px-3.5 py-2 rounded-full text-[12px] font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-all ${
                    active
                      ? 'bg-[#b84a76] text-white border-[#b84a76] shadow-sm'
                      : 'bg-white text-[#7c5667] border-[#f3d4e2] hover:border-[#d86b95]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {mod.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Screenshot Frame */}
          <div className="lg:col-span-8 rounded-[26px] border border-[#f3d4e2] bg-white p-3 md:p-4 shadow-xl">
            <div className="flex items-center justify-between px-2 pb-2.5 border-b border-[#f3d4e2] mb-3">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#fda4af]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#fcd34d]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#86efac]" />
              </div>
              <div className="text-[11px] font-medium text-[#7c5667] bg-[#fdf2f7] px-3 py-0.5 rounded-full truncate max-w-[260px] sm:max-w-none">
                {activeMod.url}
              </div>
              <a
                href={activeMod.url}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-[#b84a76] hover:underline inline-flex items-center gap-1 shrink-0"
              >
                Abrir <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <AnimatePresence mode="wait">
              <motion.img
                key={activeMod.id}
                initial={{ opacity: 0.35, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0.35, y: -6 }}
                transition={springPresets.snappy}
                src={activeMod.image}
                alt={activeMod.title}
                className="w-full rounded-2xl border border-[#f3d4e2] object-cover"
              />
            </AnimatePresence>
          </div>

          {/* Module Details Side Card */}
          <div className="lg:col-span-4 rounded-2xl border border-[#f3d4e2] bg-white p-6 space-y-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-[#fdf2f7] border border-[#f3d4e2] text-[#b84a76] flex items-center justify-center">
              <activeMod.icon className="w-5 h-5" />
            </div>
            <h3 className="text-[20px] font-bold tracking-tight text-[#2a1820]">{activeMod.title}</h3>
            <p className="text-[13px] text-[#7c5667] leading-relaxed">{activeMod.summary}</p>
            <ul className="space-y-2 pt-1">
              {activeMod.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-[#2a1820]">
                  <Check className="w-4 h-4 text-[#b84a76] shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <a
                href={activeMod.url}
                target="_blank"
                rel="noreferrer"
                className="w-full h-10 rounded-full bg-[#b84a76] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
              >
                Probar {activeMod.label} en vivo <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 4-STEP OPERATION WORKFLOW */}
      <section id="flujo" className="bg-white border-y border-[#f3d4e2] py-16 md:py-20">
        <div className="max-w-6xl mx-auto px-4 space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">
              Así fluye tu negocio con Atenea
            </h2>
            <p className="text-[14px] text-[#7c5667] max-w-xl mx-auto">
              Desde que el cliente reserva o entra por la puerta hasta que se liquida su ticket y la comisión del estilista.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {workflowSteps.map((w) => (
              <div
                key={w.step}
                className="workflow-reveal rounded-2xl border border-[#f3d4e2] bg-[#fdf6f9] p-5 space-y-2.5"
              >
                <span className="inline-flex px-2.5 py-0.5 rounded-full bg-[#fde2ee] text-[#6b1d3e] text-[11px] font-extrabold tabular-nums">
                  PASO {w.step}
                </span>
                <h3 className="text-[16px] font-bold text-[#2a1820]">{w.title}</h3>
                <p className="text-[13px] text-[#7c5667] leading-relaxed">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES GRID WITH SPOTLIGHT CARDS */}
      <section id="modulos" className="bg-[#fdf2f7] border-b border-[#f3d4e2] py-16 md:py-20">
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

      {/* PRICING SECTION (REFERENCE STRUCTURE + PASTEL ROSE SYSTEM PALETTE) */}
      <section id="precios" className="max-w-5xl mx-auto px-4 py-16 md:py-24">
        <div className="text-center space-y-2 mb-8">
          <h2 className="text-[28px] md:text-[36px] font-bold tracking-tight">Planes transparentes para crecer</h2>
          <p className="text-[14px] text-[#7c5667]">Elige el plan ideal para tu estudio, barbería o cadena de salones.</p>
        </div>

        <div className="rounded-[30px] border border-[#f3d4e2] bg-white p-6 sm:p-10 shadow-xl space-y-8">
          {/* Top Billing Toggle */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className={`text-[15px] font-bold ${!annual ? 'text-[#6b1d3e]' : 'text-[#7c5667]'}`}>
              Mensual
            </span>

            <button
              type="button"
              onClick={() => setAnnual((a) => !a)}
              aria-label="Cambiar facturación mensual o anual"
              className="relative w-16 h-8 rounded-full border border-[#d86b95] bg-[#d86b95] p-1 cursor-pointer flex items-center shadow-inner"
            >
              <motion.span
                layout
                transition={springPresets.snappy}
                className={`w-6 h-6 rounded-full bg-white shadow-sm ${annual ? 'ml-auto' : 'mr-auto'}`}
              />
            </button>

            <span className={`text-[15px] font-bold ${annual ? 'text-[#6b1d3e]' : 'text-[#7c5667]'}`}>
              Anual
            </span>

            <span className="text-[14px] font-bold text-[#b84a76] line-through">-17%</span>

            <span className="px-3.5 py-1 rounded-full bg-[#fde2ee] border border-[#f3d4e2] text-[#6b1d3e] text-[12px] font-extrabold tracking-wide uppercase">
              2 MESES GRATIS
            </span>
          </div>

          {/* 3-Column Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch pt-2">
            {/* BÁSICO */}
            <div className="pricing-reveal rounded-2xl border border-[#f3d4e2] bg-[#fdf6f9] p-6 flex flex-col justify-between text-center space-y-6">
              <div className="space-y-4">
                <div className="text-[17px] font-extrabold tracking-wide uppercase text-[#6b1d3e]">BÁSICO</div>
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
                  <span className="block text-[#b84a76]">SOLO</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-semibold text-[#7c5667]">
                  <X className="w-4 h-4 text-[#d86b95]" />
                  <span className="line-through">Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-full border border-[#f3d4e2] bg-white hover:bg-[#fdf2f7] text-[#6b1d3e] font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center transition-colors"
              >
                EMPEZAR
              </a>
            </div>

            {/* PRO (MOST CHOSEN) */}
            <div className="pricing-reveal relative rounded-2xl border-2 border-[#b84a76] bg-gradient-to-b from-[#fdf2f7] to-white p-6 pt-8 flex flex-col justify-between text-center space-y-5 shadow-lg">
              <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#b84a76] text-white text-[11px] font-extrabold tracking-wider uppercase whitespace-nowrap shadow-sm">
                EL MÁS ELEGIDO
              </span>

              <div className="space-y-3.5">
                <div className="text-[17px] font-extrabold tracking-wide uppercase text-[#6b1d3e]">PRO</div>
                <div>
                  <div className="text-[38px] font-extrabold tracking-tight text-[#b84a76] tabular-nums leading-none">
                    {annual ? '790 €' : '79 €'}
                  </div>
                  <div className="text-[12px] font-bold uppercase text-[#7c5667] mt-1">
                    {annual ? '/AÑO' : '/MES'}
                  </div>
                </div>

                <div className="inline-block px-3.5 py-1 rounded-full bg-[#fde2ee] border border-[#f3d4e2] text-[#6b1d3e] text-[12px] font-extrabold uppercase tracking-wide">
                  AHORRAS {annual ? '158 €' : '15 €'}
                </div>

                <div className="text-[14px] font-extrabold uppercase leading-snug text-[#2a1820]">
                  PARA EQUIPOS
                  <span className="block text-[#b84a76]">DE HASTA 5</span>
                </div>

                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-bold text-[#2a1820]">
                  <Check className="w-4 h-4 text-[#b84a76]" strokeWidth={3} />
                  <span>Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-full bg-[#b84a76] hover:bg-[#9f3d64] text-white font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center shadow-md transition-colors"
              >
                EMPEZAR
              </a>
            </div>

            {/* EMPRESA */}
            <div className="pricing-reveal rounded-2xl border border-[#f3d4e2] bg-[#fdf6f9] p-6 flex flex-col justify-between text-center space-y-6">
              <div className="space-y-4">
                <div className="text-[17px] font-extrabold tracking-wide uppercase text-[#6b1d3e]">EMPRESA</div>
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
                  <span className="block text-[#b84a76]">DE MÁS DE 20</span>
                </div>
                <div className="inline-flex items-center justify-center gap-1.5 text-[14px] font-bold text-[#2a1820]">
                  <Check className="w-4 h-4 text-[#b84a76]" strokeWidth={3} />
                  <span>Informes</span>
                </div>
              </div>

              <a
                href={demoLoginUrl}
                className="h-11 rounded-full border border-[#f3d4e2] bg-white hover:bg-[#fdf2f7] text-[#6b1d3e] font-extrabold text-[13px] tracking-wider uppercase flex items-center justify-center transition-colors"
              >
                EMPEZAR
              </a>
            </div>
          </div>

          {/* Bottom Guarantee */}
          <div className="flex items-center justify-center gap-2 pt-2 text-[14px] font-bold text-[#6b1d3e]">
            <ShieldCheck className="w-5 h-5 text-[#d86b95]" />
            <span>Sin permanencia · Cancela en un clic</span>
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="max-w-3xl mx-auto px-4 pb-20 space-y-6">
        <h2 className="text-[26px] font-bold tracking-tight text-center">Preguntas frecuentes</h2>
        <div className="space-y-2.5">
          {FAQS.map((item, i) => {
            const isOpen = openFaq === i;
            return (
              <div key={i} className="rounded-2xl border border-[#f3d4e2] bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : i)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 font-semibold text-[14px] text-[#2a1820] cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#b84a76] transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-[13px] text-[#7c5667] leading-relaxed border-t border-[#fdf2f7] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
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
