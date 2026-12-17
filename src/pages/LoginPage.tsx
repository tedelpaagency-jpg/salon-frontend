import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Loader2, Scissors, Sparkles, SprayCan } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { springPresets } from '@/lib/format';

function SalonIllustration() {
  return (
    <div className="relative w-64 h-64 mx-auto flex items-center justify-center">
      {/* Soft pastel circle */}
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={springPresets.smooth}
        className="absolute inset-2 rounded-full bg-[#fdf2f7] border border-[#fbcfe8]"
      />

      {/* Floating Scissors */}
      <motion.div
        initial={{ opacity: 0, y: 16, rotate: -15 }}
        animate={{ opacity: 1, y: [0, -6, 0], rotate: [-8, -2, -8] }}
        transition={{
          opacity: { duration: 0.4 },
          y: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
          rotate: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="relative z-10 w-24 h-24 rounded-3xl bg-white border border-[#f8dbe8] shadow-sm flex items-center justify-center text-[#b8336a]"
      >
        <Scissors className="w-11 h-11" />
      </motion.div>

      {/* Floating Comb SVG */}
      <motion.div
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0, y: [0, 5, 0] }}
        transition={{
          opacity: { delay: 0.15, duration: 0.4 },
          y: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="absolute left-3 bottom-10 w-14 h-14 rounded-2xl bg-white border border-[#fbcfe8] shadow-sm flex items-center justify-center text-[#d66891]"
      >
        <svg viewBox="0 0 24 24" className="w-7 h-7 stroke-current fill-none stroke-[1.75]">
          <path strokeLinecap="round" d="M4 7h16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7Z" />
          <path strokeLinecap="round" d="M6 11v6M9 11v6M12 11v6M15 11v6M18 11v6" />
        </svg>
      </motion.div>

      {/* Floating Serum / Spray */}
      <motion.div
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0, y: [0, -5, 0] }}
        transition={{
          opacity: { delay: 0.25, duration: 0.4 },
          y: { duration: 3.8, repeat: Infinity, ease: 'easeInOut' },
        }}
        className="absolute right-4 top-8 w-14 h-14 rounded-2xl bg-white border border-[#fbcfe8] shadow-sm flex items-center justify-center text-[#b8336a]"
      >
        <SprayCan className="w-6 h-6" />
      </motion.div>

      {/* Floating Sparkle */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5 }}
        animate={{ opacity: 1, scale: [1, 1.15, 1] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute right-8 bottom-8 w-9 h-9 rounded-full bg-[#fce7f3] text-[#b8336a] flex items-center justify-center"
      >
        <Sparkles className="w-4 h-4" />
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const { theme } = useTheme();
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

  return (
    <div
      className="min-h-dvh relative overflow-hidden flex items-center justify-center p-4"
      style={{ background: theme.bgGradient }}
    >
      {/* Soft pastel ambient circles */}
      <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white/35 blur-2xl pointer-events-none" />
      <div className="absolute -bottom-28 -right-20 w-96 h-96 rounded-full bg-[#f472b6]/20 blur-2xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={springPresets.smooth}
        className="relative z-10 w-full max-w-[900px] bg-white rounded-[28px] shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]"
      >
        {/* LEFT: White Salon Illustration Panel (Desktop) + Compact Header (Mobile) */}
        <div className="md:col-span-6 bg-white p-6 md:p-9 flex flex-col justify-between relative">
          {/* Crest */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#fdf2f7] border border-[#fbcfe8] text-[#b8336a] flex items-center justify-center">
                <Scissors className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[15px] font-bold text-[#6b1d3e] leading-tight">Estudio Aura</div>
                <div className="text-[10px] tracking-widest uppercase text-[#9d4e6d]">Atelier Cloud</div>
              </div>
            </div>

            <Link to="/" className="md:hidden text-[12px] font-semibold text-[#b8336a]">
              Portal →
            </Link>
          </div>

          {/* Center Illustration */}
          <div className="my-4 md:my-0">
            <SalonIllustration />
          </div>

          <div className="hidden md:flex items-center justify-between text-[11px] text-[#9d4e6d]">
            <span>© {new Date().getFullYear()} Atelier Cloud</span>
            <Link to="/" className="font-semibold text-[#b8336a] hover:underline">
              ← Ir al portal de reservas
            </Link>
          </div>

          {/* Organic vertical wave divider into the right themed panel */}
          <svg
            viewBox="0 0 80 540"
            preserveAspectRatio="none"
            className="hidden md:block absolute top-0 -right-[1px] h-full w-16 pointer-events-none"
            style={{ color: theme.primary }}
          >
            <path
              fill="currentColor"
              d="M36,0 C74,110 8,210 46,320 C78,415 20,480 42,540 L80,540 L80,0 Z"
            />
          </svg>
        </div>

        {/* RIGHT: Themed Form Panel */}
        <div
          className="md:col-span-6 text-white p-7 md:p-10 flex flex-col justify-center relative"
          style={{ backgroundColor: theme.primary }}
        >
          <AnimatePresence mode="wait">
            {mode === 'login' ? (
              <motion.div
                key="login-panel"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={springPresets.snappy}
                className="space-y-5 max-w-sm w-full mx-auto"
              >
                <div className="text-center md:text-left">
                  <h1 className="text-[28px] font-bold tracking-tight">Iniciar sesión</h1>
                  <p className="text-[12px] text-white/85 mt-0.5">Ingresa a tu agenda, caja y portal</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <label htmlFor="p-email" className="block text-[12px] font-medium text-white/90 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      id="p-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="superadmin@aura.test"
                      className="w-full h-11 px-4 rounded-full border border-white/55 bg-white/15 text-white placeholder:text-white/65 text-[14px] focus:outline-none focus:bg-white/25 focus:border-white"
                    />
                  </div>

                  <div>
                    <label htmlFor="p-pass" className="block text-[12px] font-medium text-white/90 mb-1">
                      Contraseña
                    </label>
                    <input
                      id="p-pass"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-11 px-4 rounded-full border border-white/55 bg-white/15 text-white placeholder:text-white/65 text-[14px] focus:outline-none focus:bg-white/25 focus:border-white"
                    />
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-full bg-[#fce7f3] hover:bg-white text-[#6b1d3e] font-bold text-[14px] inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                    {loading ? 'Entrando...' : 'Entrar'}
                  </motion.button>
                </form>

                <div className="pt-2 text-center text-[12px] text-white/90">
                  ¿Quieres probar rápido?{' '}
                  <button
                    type="button"
                    onClick={() => setMode('demo')}
                    className="font-bold underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    Ver accesos demo
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="demo-panel"
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={springPresets.snappy}
                className="space-y-4 max-w-sm w-full mx-auto"
              >
                <div>
                  <h2 className="text-[24px] font-bold tracking-tight">Acceso Demo (1 clic)</h2>
                  <p className="text-[12px] text-white/85">Elige un rol para probar el sistema</p>
                </div>

                <div className="space-y-2">
                  {[
                    { label: 'Superadmin Global', desc: 'Agencias, planes y suplantación', email: 'superadmin@aura.test' },
                    { label: 'Admin Sucursal', desc: 'Agenda, inventario y portal', email: 'admin@aura.test' },
                    { label: 'Caja / Recepción', desc: 'Cobros POS y tickets', email: 'caja@aura.test' },
                    { label: 'Colaborador (Ana)', desc: 'Agenda propia y wallet', email: 'ana@aura.test' },
                  ].map((demo) => (
                    <motion.button
                      key={demo.email}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      disabled={loading}
                      onClick={() => void quickLogin(demo.email)}
                      className="w-full text-left px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/35 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                    >
                      <div>
                        <div className="text-[13px] font-semibold">{demo.label}</div>
                        <div className="text-[11px] text-white/80">{demo.desc}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </motion.button>
                  ))}
                </div>

                <div className="text-center text-[12px] text-white/90 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('login')}
                    className="font-bold underline underline-offset-2 hover:text-white cursor-pointer"
                  >
                    ← Volver a iniciar sesión
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
