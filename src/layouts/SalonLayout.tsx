import { motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  Columns3,
  CreditCard,
  ExternalLink,
  Layers,
  LayoutGrid,
  LogOut,
  Package,
  Percent,
  Settings,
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
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { createEchoClient } from '@/lib/echo';
import { roleLabels, springPresets } from '@/lib/format';
import { isSoundMuted, playNotificationSound, setSoundMuted } from '@/lib/sound';

function SpaFaceFoamIcon({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
    >
      {/* Face outline */}
      <path d="M12 3a8 8 0 0 0-8 8c0 5 3.6 9.5 8 10 4.4-.5 8-5 8-10a8 8 0 0 0-8-8Z" />
      {/* Closed serene eyes */}
      <path d="M8.5 10.5c.6.6 1.4.6 2 0" />
      <path d="M13.5 10.5c.6.6 1.4.6 2 0" />
      {/* Gentle smile */}
      <path d="M10.2 14.5c.9.7 2.7.7 3.6 0" />
      {/* Foam / spa bubbles */}
      <circle cx="6.2" cy="14" r="2.1" fill="currentColor" fillOpacity="0.15" />
      <circle cx="17.8" cy="14" r="2.1" fill="currentColor" fillOpacity="0.15" />
      <circle cx="8.4" cy="16.4" r="1.4" fill="currentColor" fillOpacity="0.15" />
      <circle cx="15.6" cy="16.4" r="1.4" fill="currentColor" fillOpacity="0.15" />
      <circle cx="17.2" cy="5.2" r="1.3" />
      <circle cx="19.8" cy="7.4" r="0.9" />
    </svg>
  );
}

interface LiveNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
}

export default function SalonLayout() {
  const { user, branches, currentBranch, impersonating, refresh, switchBranch, stopImpersonating, logout } = useAuth();
  const { setThemeId } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [notifications, setNotifications] = useState<LiveNotification[]>(() => {
    try {
      const raw = localStorage.getItem('salon_live_notifications');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    try {
      localStorage.setItem('salon_live_notifications', JSON.stringify(notifications.slice(0, 30)));
    } catch {
      // ignore
    }
  }, [notifications]);

  const openNotifications = () => {
    setNotifOpen(true);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const triggerTestNotification = () => {
    const item: LiveNotification = {
      id: `${Date.now()}`,
      type: 'test',
      title: 'Prueba de notificación en vivo',
      message: 'Las alertas en tiempo real y el sonido están funcionando correctamente.',
      time: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
      read: true,
    };
    setNotifications((prev) => [item, ...prev].slice(0, 30));
    if (!muted) playNotificationSound();
    toast.info(item.title, { description: item.message });
  };

  useEffect(() => {
    if (user?.agency?.theme_id) {
      setThemeId(user.agency.theme_id);
    }
  }, [user?.agency?.theme_id]);

  useEffect(() => {
    if (!user?.agency?.favicon_url) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = user.agency.favicon_url;
  }, [user?.agency?.favicon_url]);

  useEffect(() => {
    if (!user?.agency_id) return;
    const echo = createEchoClient();
    if (!echo) return;

    const channel = echo.private(`agency.${user.agency_id}`);
    channel.listen('.salon.event', (payload: { type: string; title: string; message: string; actorUserId?: number | null }) => {
      window.dispatchEvent(new CustomEvent('salon:realtime', { detail: payload }));
      if (payload.type === 'theme.updated') {
        void refresh();
      }
      if (payload.actorUserId && payload.actorUserId === user.id) {
        return;
      }
      const item: LiveNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        time: new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }),
        read: false,
      };
      setNotifications((prev) => [item, ...prev].slice(0, 30));
      playNotificationSound();
      toast.info(payload.title, { description: payload.message });
    });

    return () => {
      echo.leave(`agency.${user.agency_id}`);
      echo.disconnect();
    };
  }, [user?.agency_id, user?.id]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playNotificationSound();
  };

  if (!user) return null;

  const isSuperadmin = user.role === 'branch_superadmin';
  const canCashier = ['branch_superadmin', 'branch_admin', 'cashier', 'receptionist'].includes(user.role);
  const canAdmin = ['branch_superadmin', 'branch_admin'].includes(user.role);

  const navItems = [
    { label: 'Agenda', href: '/agenda', icon: CalendarDays, show: true },
    { label: 'CRM y Atención', href: '/crm', icon: Columns3, show: true },
    { label: 'Spa y Tratamientos', href: '/spa', icon: SpaFaceFoamIcon, show: true },
    { label: 'Clientes', href: '/clientes', icon: Users, show: true },
    { label: 'Caja', href: '/caja', icon: CreditCard, show: canCashier },
    { label: 'Comisiones', href: '/comisiones', icon: Percent, show: canAdmin },
    { label: 'Wallet', href: '/wallet', icon: Wallet, show: true },
  ].filter((i) => i.show);

  const adminItems = [
    { label: 'Inventario', href: '/inventario', icon: Package, show: canAdmin },
    { label: 'Reportes e IEC', href: '/reportes', icon: BarChart3, show: canAdmin },
    { label: 'Configuración', href: '/configuracion', icon: Settings, show: canAdmin },
    { label: 'Negocios', href: '/superadmin/negocios', icon: Store, show: isSuperadmin },
    { label: 'Planes', href: '/superadmin/planes', icon: Layers, show: isSuperadmin },
  ].filter((i) => i.show);

  const allDockItems = [...navItems, ...adminItems];
  const isActive = (href: string) => location.pathname.startsWith(href);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleStopImpersonating = async () => {
    await stopImpersonating();
    navigate('/superadmin/negocios');
  };

  const initials = user.name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="salon-themed-admin min-h-dvh flex flex-col md:flex-row" style={{ backgroundColor: 'var(--theme-bg)', color: 'var(--theme-text)' }}>
      {/* Desktop Floating Vertical Dock */}
      <aside className="hidden md:flex md:w-[82px] md:shrink-0 md:flex-col md:items-center md:justify-between md:py-5 md:px-2 sticky top-0 h-dvh z-30">
        {/* Top Brand Mark */}
        <div className="flex flex-col items-center gap-3">
          <Link
            to="/agenda"
            title={user.agency?.name || 'Estudio Aura'}
            className="w-10 h-10 rounded-2xl text-white flex items-center justify-center font-bold text-xs shadow-sm overflow-hidden"
            style={{ backgroundColor: user.agency?.logo_url ? 'var(--theme-surface)' : 'var(--theme-primary-dark)' }}
          >
            {user.agency?.logo_url ? (
              <img src={user.agency.logo_url} alt={user.agency.name} className="w-full h-full object-cover" />
            ) : (
              user.agency?.name?.slice(0, 2).toUpperCase() || 'EA'
            )}
          </Link>

          <Link
            to={`/reservar/${user.agency?.slug || 'estudio-aura'}`}
            title="Abrir portal público"
            className="w-9 h-9 rounded-full border flex items-center justify-center shadow-2xs transition-colors"
            style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>

        {/* Center Floating Icon Dock Pill */}
        <nav
          className="backdrop-blur-md border rounded-2xl p-1.5 shadow-sm flex flex-col items-center gap-1 overflow-visible"
          style={{ backgroundColor: 'rgba(255,255,255,0.92)', borderColor: 'var(--theme-border)' }}
        >
          {allDockItems.map((item, idx) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            const showDivider = idx === navItems.length && adminItems.length > 0;
            return (
              <div key={item.href} className="flex flex-col items-center w-full">
                {showDivider && <div className="w-6 h-px my-1" style={{ backgroundColor: 'var(--theme-border)' }} />}
                <Link
                  to={item.href}
                  title={item.label}
                  className="group relative w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
                >
                  {active && (
                    <motion.div
                      layoutId="desktop-dock-pill"
                      transition={springPresets.snappy}
                      className="absolute inset-0 border rounded-xl -z-10"
                      style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                    />
                  )}
                  <Icon
                    className="w-[18px] h-[18px] transition-transform group-hover:scale-110"
                    style={{ color: active ? 'var(--theme-primary-dark)' : 'var(--theme-text-muted)' }}
                  />
                  {/* Floating tooltip label on hover */}
                  <span
                    className="pointer-events-none opacity-0 group-hover:opacity-100 translate-x-1 group-hover:translate-x-0 transition-all absolute left-12 px-2.5 py-1 rounded-lg text-white text-[11px] font-medium whitespace-nowrap shadow-sm z-50"
                    style={{ backgroundColor: 'var(--theme-primary-deep)' }}
                  >
                    {item.label}
                  </span>
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Bottom Floating Utility Pills */}
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={openNotifications}
            title="Notificaciones en vivo"
            className="relative w-10 h-10 rounded-full border flex items-center justify-center shadow-2xs cursor-pointer"
            style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
                style={{ backgroundColor: 'var(--theme-primary-dark)' }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="w-10 h-10 rounded-full border flex items-center justify-center shadow-2xs cursor-pointer"
            style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />}
          </button>

          <button
            type="button"
            onClick={() => void handleLogout()}
            title={`${user.name} (${roleLabels[user.role] || user.role}) · Cerrar sesión`}
            className="group relative w-10 h-10 rounded-full border font-bold text-xs flex items-center justify-center shadow-2xs cursor-pointer overflow-hidden"
            style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}
          >
            {user.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover group-hover:hidden" />
            ) : (
              <span className="group-hover:hidden">{initials}</span>
            )}
            <LogOut className="w-4 h-4 hidden group-hover:block text-[#c4242a]" />
          </button>
        </div>
      </aside>

      {/* Mobile Floating Top Pills (Avatar + Branch + Bell) */}
      <header className="md:hidden sticky top-0 z-30 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-1 flex items-center justify-between gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Menú de usuario"
          className="pointer-events-auto w-10 h-10 rounded-2xl border shadow-sm font-bold text-xs flex items-center justify-center cursor-pointer"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}
        >
          {initials}
        </button>

        {branches.length > 0 && (
          <div
            className="pointer-events-auto backdrop-blur-md border rounded-full px-3 h-8 flex items-center shadow-2xs max-w-[180px]"
            style={{ backgroundColor: 'rgba(255,255,255,0.92)', borderColor: 'var(--theme-border)' }}
          >
            {branches.length > 1 ? (
              <select
                value={currentBranch?.id ?? ''}
                onChange={(e) => void switchBranch(Number(e.target.value))}
                className="text-[12px] font-semibold bg-transparent focus:outline-none truncate"
                style={{ color: 'var(--theme-text)' }}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-[12px] font-semibold truncate" style={{ color: 'var(--theme-text)' }}>
                {currentBranch?.name || user.agency?.name}
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={openNotifications}
          aria-label="Notificaciones"
          className="pointer-events-auto relative w-10 h-10 rounded-2xl border shadow-sm flex items-center justify-center cursor-pointer"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span
              className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              {unreadCount}
            </span>
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {impersonating.active && (
          <div className="text-white px-4 py-2 text-[13px] flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--theme-primary-deep)' }}>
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

        {/* Desktop Compact Context Bar (Agency + Branch Switcher) */}
        <div className="hidden md:flex items-center justify-between px-8 pt-5 pb-1 max-w-7xl w-full mx-auto">
          <div className="flex items-center gap-2 text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            <span className="font-semibold" style={{ color: 'var(--theme-text)' }}>{user.agency?.name || 'Estudio Aura'}</span>
            <span>·</span>
            <span>{user.name} ({roleLabels[user.role] || user.role})</span>
          </div>

          {branches.length > 0 && (
            <div className="relative">
              <Building2 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--theme-text-muted)' }} />
              <select
                value={currentBranch?.id ?? ''}
                onChange={(e) => void switchBranch(Number(e.target.value))}
                className="h-8 pl-8 pr-3 text-[12px] font-medium border rounded-full focus:outline-none cursor-pointer"
                style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <main className="flex-1 px-4 py-4 md:px-8 md:py-5 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Centered Floating Icon Dock */}
      <nav
        className="md:hidden fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 backdrop-blur-md border rounded-2xl p-1.5 shadow-lg"
        style={{ backgroundColor: 'rgba(255,255,255,0.94)', borderColor: 'var(--theme-border)' }}
      >
        <div className="flex items-center gap-1">
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                aria-label={item.label}
                className="relative w-11 h-11 rounded-xl flex items-center justify-center"
              >
                {active && (
                  <motion.div
                    layoutId="mobile-nav-pill"
                    transition={springPresets.snappy}
                    className="absolute inset-0 border rounded-xl -z-10"
                    style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                  />
                )}
                <Icon className="w-[19px] h-[19px]" style={{ color: active ? 'var(--theme-primary-dark)' : 'var(--theme-text-muted)' }} />
              </Link>
            );
          })}

          {adminItems.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Más módulos"
              className="w-11 h-11 rounded-xl flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              <LayoutGrid className="w-[19px] h-[19px]" />
            </button>
          )}
        </div>
      </nav>

      {/* Notifications Feed Sheet */}
      <BottomSheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Centro de Notificaciones"
        subtitle="Alertas en tiempo real de citas, cobros y cambios del negocio"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={triggerTestNotification}
              className="h-8 px-3 rounded-full text-[12px] font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              Probar alerta
            </button>
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={() => setNotifications([])}
                className="h-8 px-3 rounded-full text-[12px] font-medium border cursor-pointer"
                style={{ borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
              >
                Limpiar historial
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div
              className="rounded-2xl border p-6 text-center space-y-2"
              style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
            >
              <Bell className="w-7 h-7 mx-auto" style={{ color: 'var(--theme-primary)' }} />
              <div className="text-[14px] font-semibold" style={{ color: 'var(--theme-text)' }}>
                Sin notificaciones recientes
              </div>
              <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                Aquí aparecerán al instante las nuevas citas del portal, cambios de estado y cobros en caja.
              </p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border p-3 flex items-start justify-between gap-3"
                  style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold" style={{ color: 'var(--theme-text)' }}>
                      {n.title}
                    </div>
                    <p className="text-[12px] mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>
                      {n.message}
                    </p>
                  </div>
                  <span className="text-[11px] tabular-nums shrink-0" style={{ color: 'var(--theme-text-muted)' }}>
                    {n.time}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </BottomSheet>

      {/* Mobile User & Admin Modules Sheet */}
      <BottomSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title={user.name}
        subtitle={`${user.agency?.name || 'Estudio Aura'} · ${roleLabels[user.role] || user.role}`}
      >
        <div className="space-y-4">
          {adminItems.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {adminItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 p-3 rounded-xl border border-[#e5e7eb] bg-[#f9fafb] text-[13px] font-medium text-[#111827]"
                  >
                    <Icon className="w-4 h-4 text-[#b8336a]" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="space-y-2 pt-2 border-t border-[#f2f2f2]">
            <Link
              to={`/reservar/${user.agency?.slug || 'estudio-aura'}`}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full h-11 px-4 rounded-xl border border-[#e5e7eb] flex items-center justify-between text-[13px] font-medium"
            >
              <span>Ver portal público</span>
              <ExternalLink className="w-4 h-4 text-[#5f6672]" />
            </Link>

            <button
              type="button"
              onClick={toggleSound}
              className="w-full h-11 px-4 rounded-xl border border-[#e5e7eb] flex items-center justify-between text-[13px] font-medium cursor-pointer"
            >
              <span>{muted ? 'Sonido silenciado' : 'Sonido de notificaciones activo'}</span>
              {muted ? <VolumeX className="w-4 h-4 text-[#5f6672]" /> : <Volume2 className="w-4 h-4 text-[#b8336a]" />}
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="w-full h-11 px-4 rounded-xl bg-[#ffedea] text-[#831c1e] font-semibold text-[13px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
