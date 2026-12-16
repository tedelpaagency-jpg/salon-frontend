import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { springPresets } from '@/lib/format';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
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
    <div className="min-h-dvh bg-[#fbf7f8] flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm bg-white border border-[#e5e7eb] rounded-2xl p-6 space-y-5">
        <div className="text-center space-y-1">
          <div className="w-10 h-10 rounded-xl bg-[#b8336a] text-white font-bold text-sm flex items-center justify-center mx-auto">
            AC
          </div>
          <h1 className="text-[20px] font-bold tracking-tight pt-1">Atelier Cloud</h1>
          <p className="text-[13px] text-[#5f6672]">Inicia sesión en tu panel operativo</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">Correo electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@negocio.test"
              className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]"
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            transition={springPresets.snappy}
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] cursor-pointer disabled:opacity-50"
          >
            {loading ? 'Entrando...' : 'Iniciar sesión'}
          </motion.button>
        </form>

        <div className="pt-4 border-t border-[#f2f2f2]">
          <p className="text-[11px] font-medium text-[#5f6672] mb-2.5 text-center">
            Acceso rápido demo (contraseña: <code>password</code>)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Superadmin', email: 'superadmin@aura.test' },
              { label: 'Admin Sucursal', email: 'admin@aura.test' },
              { label: 'Caja', email: 'caja@aura.test' },
              { label: 'Colaborador (Ana)', email: 'ana@aura.test' },
            ].map((demo) => (
              <button
                key={demo.email}
                type="button"
                disabled={loading}
                onClick={() => void quickLogin(demo.email)}
                className="h-9 px-2.5 rounded-lg border border-[#e5e7eb] bg-[#f9fafb] hover:bg-[#f3f4f6] text-[12px] font-medium text-[#111827] cursor-pointer"
              >
                {demo.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center">
          <Link to="/" className="text-[12px] font-medium text-[#b8336a] hover:underline">
            ← Volver al portal de reservas
          </Link>
        </div>
      </div>
    </div>
  );
}
