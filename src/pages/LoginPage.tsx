import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { springPresets } from '@/lib/format';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'demo'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/agenda');
    } catch (err: any) {
      toast.error(err.message || 'No se pudo iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string) => {
    setLoading(true);
    try {
      await login(demoEmail, 'password');
      navigate('/agenda');
    } catch (err: any) {
      toast.error(err.message || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="min-h-dvh bg-[#f5f5f7] flex flex-col items-center justify-center p-4">
      {/* Mobile Segmented Switcher */}
      <div className="md:hidden mb-4 inline-flex bg-white border border-[#e5e7eb] p-1 rounded-2xl shadow-2xs">
        {(
          [
            { id: 'login', label: 'Iniciar sesión' },
            { id: 'demo', label: 'Acceso Demo' },
          ] as const
        ).map((t) => {
          const active = mode === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`relative px-4 py-1.5 text-[13px] font-semibold rounded-xl z-10 cursor-pointer ${
                active ? 'text-white' : 'text-[#5f6672]'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="mobile-login-pill"
                  transition={springPresets.snappy}
                  className="absolute inset-0 bg-[#b8336a] rounded-xl -z-10"
                />
              )}
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Main Container */}
      <div className="relative w-full max-w-[880px] md:h-[540px] bg-white border border-[#e5e7eb] rounded-3xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* LEFT SLOT: Credentials Login Form */}
        <div
          className={`p-7 md:p-10 flex flex-col justify-center transition-opacity duration-300 ${
            isLogin ? 'opacity-100 pointer-events-auto' : 'hidden md:flex md:opacity-0 md:pointer-events-none'
          }`}
        >
          <div className="space-y-1 mb-6">
            <div className="inline-flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-xl bg-[#111827] text-white font-bold text-xs flex items-center justify-center">
                AC
              </div>
              <span className="text-[14px] font-semibold text-[#111827]">Atelier Cloud</span>
            </div>
            <h1 className="text-[24px] font-bold tracking-tight text-[#111827]">Iniciar sesión</h1>
            <p className="text-[13px] text-[#5f6672]">Ingresa con tu cuenta de sucursal o superadmin.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="login-email" className="block text-[12px] font-medium text-[#5f6672] mb-1">
                Correo electrónico
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="superadmin@aura.test"
                className="w-full h-11 px-3.5 rounded-xl border border-[#d1d5db] text-[14px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15"
              />
            </div>

            <div>
              <label htmlFor="login-pass" className="block text-[12px] font-medium text-[#5f6672] mb-1">
                Contraseña
              </label>
              <input
                id="login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full h-11 px-3.5 rounded-xl border border-[#d1d5db] text-[14px] focus:outline-none focus:border-[#b8336a] focus:ring-2 focus:ring-[#b8336a]/15"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#111827] hover:bg-[#1f2937] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Entrando...' : 'Entrar al panel'}
            </motion.button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#f2f2f2] flex items-center justify-between text-[12px]">
            <Link to="/" className="font-medium text-[#b8336a] hover:underline">
              ← Portal de reservas
            </Link>
            <button
              type="button"
              onClick={() => setMode('demo')}
              className="md:hidden font-semibold text-[#111827] cursor-pointer"
            >
              Probar demo →
            </button>
          </div>
        </div>

        {/* RIGHT SLOT: Quick Demo Roles */}
        <div
          className={`p-7 md:p-10 flex flex-col justify-center transition-opacity duration-300 ${
            !isLogin ? 'opacity-100 pointer-events-auto' : 'hidden md:flex md:opacity-0 md:pointer-events-none'
          }`}
        >
          <div className="space-y-1 mb-5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#fdf2f7] text-[#6b1d3e]">
              <Sparkles className="w-3 h-3" /> Demo Instantánea
            </span>
            <h2 className="text-[24px] font-bold tracking-tight text-[#111827] pt-1">Acceso por Rol</h2>
            <p className="text-[13px] text-[#5f6672]">
              Entra con 1 clic para probar permisos, agenda, caja, wallet o superadmin.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              { label: 'Superadmin Global', desc: 'Agencias, planes, suplantación e IEC', email: 'superadmin@aura.test' },
              { label: 'Admin Sucursal', desc: 'Agenda, inventario, comisiones y portal', email: 'admin@aura.test' },
              { label: 'Caja / Recepción', desc: 'Cobros POS, tickets y confirmaciones', email: 'caja@aura.test' },
              { label: 'Colaborador (Ana)', desc: 'Agenda propia, tiempos reales y wallet', email: 'ana@aura.test' },
            ].map((demo) => (
              <motion.button
                key={demo.email}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={loading}
                onClick={() => void quickLogin(demo.email)}
                className="w-full text-left p-3.5 rounded-xl border border-[#e5e7eb] hover:border-[#b8336a] bg-[#f9fafb] hover:bg-[#fdf2f7]/50 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-[13px] font-semibold text-[#111827]">{demo.label}</div>
                  <div className="text-[11px] text-[#5f6672]">{demo.desc}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#b8336a] shrink-0" />
              </motion.button>
            ))}
          </div>
        </div>

        {/* LIQUID OVERLAY PANEL THAT SWAPS SIDES (Desktop) */}
        <motion.div
          initial={false}
          animate={{
            x: isLogin ? '100%' : '0%',
            borderTopLeftRadius: isLogin ? '96px' : '24px',
            borderBottomLeftRadius: isLogin ? '64px' : '24px',
            borderTopRightRadius: isLogin ? '24px' : '96px',
            borderBottomRightRadius: isLogin ? '24px' : '64px',
          }}
          transition={{ type: 'spring', stiffness: 260, damping: 28, mass: 0.95 }}
          className="hidden md:flex absolute inset-y-0 left-0 w-1/2 z-20 bg-[#b8336a] text-white p-10 flex-col justify-between overflow-hidden shadow-xl"
        >
          {/* Subtle organic liquid SVG blob backdrop */}
          <motion.svg
            viewBox="0 0 400 400"
            animate={{ rotate: isLogin ? 0 : 180, scale: isLogin ? 1 : 1.12 }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="absolute -right-24 -top-24 w-96 h-96 text-white/10 pointer-events-none"
          >
            <path
              fill="currentColor"
              d="M326,253Q295,306,247,333Q199,360,141,337Q83,314,57,257Q31,200,61,145Q91,90,145,62Q199,34,255,61Q311,88,334,144Q357,200,326,253Z"
            />
          </motion.svg>
          <motion.svg
            viewBox="0 0 400 400"
            animate={{ rotate: isLogin ? 0 : -120 }}
            transition={{ type: 'spring', stiffness: 100, damping: 22 }}
            className="absolute -left-20 -bottom-24 w-80 h-80 text-black/15 pointer-events-none"
          >
            <path
              fill="currentColor"
              d="M312,248Q277,296,227,328Q177,360,124,327Q71,294,54,237Q37,180,71,128Q105,76,162,55Q219,34,274,66Q329,98,338,149Q347,200,312,248Z"
            />
          </motion.svg>

          <div className="relative z-10 flex items-center gap-2 text-white/90 text-[13px] font-semibold">
            <Sparkles className="w-4 h-4" />
            SaaS Peluquerías & Bienestar
          </div>

          <AnimatePresence mode="wait">
            {isLogin ? (
              <motion.div
                key="overlay-login"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={springPresets.snappy}
                className="relative z-10 space-y-4"
              >
                <h2 className="text-[28px] font-bold leading-tight">¿Quieres probarlo al instante?</h2>
                <p className="text-[14px] text-white/85 leading-relaxed">
                  Cambia de lado para entrar con un solo clic como Superadmin, Admin, Caja o Colaborador.
                </p>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setMode('demo')}
                  className="h-11 px-6 rounded-xl bg-white text-[#6b1d3e] font-semibold text-[14px] inline-flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  Ver accesos demo
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.div>
            ) : (
              <motion.div
                key="overlay-demo"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={springPresets.snappy}
                className="relative z-10 space-y-4"
              >
                <h2 className="text-[28px] font-bold leading-tight">¿Ya tienes tu cuenta?</h2>
                <p className="text-[14px] text-white/85 leading-relaxed">
                  Regresa al formulario para ingresar con tu correo y contraseña asignados.
                </p>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={() => setMode('login')}
                  className="h-11 px-6 rounded-xl bg-white text-[#6b1d3e] font-semibold text-[14px] inline-flex items-center gap-2 cursor-pointer shadow-sm"
                >
                  Ir a iniciar sesión
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative z-10 text-[12px] text-white/75">
            Estudio Aura · Atelier Cloud
          </div>
        </motion.div>
      </div>
    </div>
  );
}
