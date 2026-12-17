import { motion } from 'framer-motion';
import {
  BarChart3,
  Building2,
  CalendarDays,
  Clock3,
  CreditCard,
  ExternalLink,
  Globe,
  Layers,
  LogOut,
  Package,
  Percent,
  ShieldAlert,
  Store,
  Users,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { createEchoClient } from '@/lib/echo';
import { roleLabels, springPresets } from '@/lib/format';
import { isSoundMuted, playNotificationSound, setSoundMuted } from '@/lib/sound';

export default function SalonLayout() {
  const { user, branches, currentBranch, impersonating, switchBranch, stopImpersonating, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [muted, setMuted] = useState(() => isSoundMuted());

  useEffect(() => {
    if (!user?.agency_id) return;
    const echo = createEchoClient();
    if (!echo) return;

    const channel = echo.private(`agency.${user.agency_id}`);
    channel.listen('.salon.event', (payload: { type: string; title: string; message: string; actorUserId?: number | null }) => {
      window.dispatchEvent(new CustomEvent('salon:realtime', { detail: payload }));
      if (payload.actorUserId && payload.actorUserId === user.id) {
        return;
      }
      playNotificationSound();
      toast.info(payload.title, { description: payload.message });
    });

    return () => {
      echo.leave(`agency.${user.agency_id}`);
      echo.disconnect();
    };
  }, [user?.agency_id]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playNotificationSound();
  };

  if (!user) return null;

  const isSuperadmin = user.role === 'branch_superadmin';
  const canCashier = ['branch_superadmin', 'branch_admin', 'cashier'].includes(user.role);
  const canAdmin = ['branch_superadmin', 'branch_admin'].includes(user.role);

  const navItems = [
    { label: 'Agenda', href: '/agenda', icon: CalendarDays, show: true },
    { label: 'Clientes', href: '/clientes', icon: Users, show: true },
    { label: 'Caja', href: '/caja', icon: CreditCard, show: canCashier },
    { label: 'Comisiones', href: '/comisiones', icon: Percent, show: canAdmin },
    { label: 'Wallet', href: '/wallet', icon: Wallet, show: true },
  ].filter((i) => i.show);

  const adminItems = [
    { label: 'Inventario', href: '/inventario', icon: Package, show: canAdmin },
    { label: 'Reportes e IEC', href: '/reportes', icon: BarChart3, show: canAdmin },
    { label: 'Horarios y Correos', href: '/operaciones', icon: Clock3, show: canAdmin },
    { label: 'Portal Web', href: '/portal-admin', icon: Globe, show: canAdmin },
    { label: 'Negocios', href: '/superadmin/negocios', icon: Store, show: isSuperadmin },
    { label: 'Planes', href: '/superadmin/planes', icon: Layers, show: isSuperadmin },
  ].filter((i) => i.show);

  const isActive = (href: string) => location.pathname.startsWith(href);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleStopImpersonating = async () => {
    await stopImpersonating();
    navigate('/superadmin/negocios');
  };

  return (
    <div className="min-h-dvh bg-[#f9fafb] text-[#111827] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-[230px] md:shrink-0 md:flex-col md:border-r md:border-[#e5e7eb] md:bg-[#f9fafb] md:px-3 md:py-5">
        <div className="px-2 mb-5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[#b8336a] flex items-center justify-center text-white font-semibold text-xs">
            {user.agency?.name?.slice(0, 2).toUpperCase() || 'EA'}
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-semibold text-[#111827] truncate">
              {user.agency?.name || 'Estudio Aura'}
            </div>
            <div className="text-[11px] text-[#5f6672] truncate">Atelier Cloud</div>
          </div>
        </div>

        {branches.length > 0 && (
          <div className="px-1 mb-5">
            <label className="block text-[11px] font-medium text-[#5f6672] px-1.5 mb-1">Sucursal activa</label>
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 text-[#5f6672] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={currentBranch?.id ?? ''}
                onChange={(e) => void switchBranch(Number(e.target.value))}
                className="w-full h-8 pl-8 pr-2 text-[13px] font-medium bg-white border border-[#e5e7eb] rounded-md text-[#111827] focus:outline-none focus:border-[#b8336a] cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={`flex items-center gap-2.5 h-8 px-2.5 rounded-md text-[14px] transition-colors ${
                  active ? 'bg-[#fdf2f7] text-[#6b1d3e] font-medium' : 'text-[#5f6672] hover:bg-[#f3f4f6] hover:text-[#111827]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#b8336a]' : 'text-[#5f6672]'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {adminItems.length > 0 && (
            <div className="pt-4 mt-4 border-t border-[#e5e7eb] space-y-1">
              <div className="px-2.5 pb-1 text-[11px] font-medium text-[#5f6672]">Administración</div>
              {adminItems.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`flex items-center gap-2.5 h-8 px-2.5 rounded-md text-[14px] transition-colors ${
                      active
                        ? 'bg-[#fdf2f7] text-[#6b1d3e] font-medium'
                        : 'text-[#5f6672] hover:bg-[#f3f4f6] hover:text-[#111827]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#b8336a]' : 'text-[#5f6672]'}`} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="pt-4 mt-4 border-t border-[#e5e7eb]">
            <Link
              to={`/reservar/${user.agency?.slug || 'estudio-aura'}`}
              className="flex items-center justify-between h-8 px-2.5 rounded-md text-[13px] text-[#5f6672] hover:bg-[#f3f4f6] hover:text-[#111827]"
            >
              <span>Ver portal público</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </nav>

        <div className="pt-3 border-t border-[#e5e7eb] px-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[#111827] truncate">{user.name}</div>
            <div className="text-[11px] text-[#5f6672] truncate">{roleLabels[user.role] || user.role}</div>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggleSound}
              title={muted ? 'Activar sonido' : 'Silenciar notificaciones'}
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#5f6672] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-[#b8336a]" />}
            </button>
            <button
              onClick={() => void handleLogout()}
              title="Cerrar sesión"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#5f6672] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="md:hidden sticky top-0 z-30 h-12 bg-white/95 backdrop-blur-sm border-b border-[#e5e7eb] px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-md bg-[#b8336a] flex items-center justify-center text-white font-semibold text-[11px] shrink-0">
            {user.agency?.name?.slice(0, 2).toUpperCase() || 'EA'}
          </div>
          {branches.length > 1 ? (
            <select
              value={currentBranch?.id ?? ''}
              onChange={(e) => void switchBranch(Number(e.target.value))}
              className="text-[13px] font-semibold text-[#111827] bg-transparent focus:outline-none truncate"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-[13px] font-semibold text-[#111827] truncate">
              {currentBranch?.name || user.agency?.name}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isSuperadmin && (
            <Link to="/superadmin/negocios" className="text-[11px] px-2 py-1 rounded-md bg-[#f3f4f6] text-[#111827] font-medium">
              Negocios
            </Link>
          )}
          {canAdmin && (
            <Link to="/portal-admin" className="text-[11px] px-2 py-1 rounded-md bg-[#fdf2f7] text-[#6b1d3e] font-medium">
              Portal
            </Link>
          )}
          <button
            onClick={() => void handleLogout()}
            aria-label="Cerrar sesión"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#5f6672]"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 min-w-0 flex flex-col">
        {impersonating.active && (
          <div className="bg-[#6b1d3e] text-white px-4 py-2 text-[13px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="truncate">
                Suplantando negocio: <strong>{impersonating.agency_name}</strong>
              </span>
            </div>
            <button
              onClick={() => void handleStopImpersonating()}
              className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white text-[12px] font-semibold shrink-0 cursor-pointer"
            >
              Salir de suplantación
            </button>
          </div>
        )}

        <main className="flex-1 px-4 py-5 md:px-8 md:py-7 pb-24 md:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#e5e7eb] pb-[env(safe-area-inset-bottom)]">
        <div className="flex items-center justify-around h-14 px-2">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                className="relative flex flex-col items-center justify-center min-w-[56px] h-11 rounded-xl px-2"
              >
                {active && (
                  <motion.div
                    layoutId="mobile-nav-pill"
                    transition={springPresets.snappy}
                    className="absolute inset-x-1 inset-y-1 bg-[#fdf2f7] rounded-xl -z-10"
                  />
                )}
                <Icon className={`w-4 h-4 ${active ? 'text-[#b8336a]' : 'text-[#5f6672]'}`} />
                <span
                  className={`text-[10px] mt-0.5 leading-none ${
                    active ? 'text-[#6b1d3e] font-semibold' : 'text-[#5f6672] font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
