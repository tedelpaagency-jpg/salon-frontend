import { motion } from 'framer-motion';
import { Building2, Camera, Check, Clock3, Globe, Loader2, Lock, Palette, Plus, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api, uploadImage } from '@/lib/api';
import { roleLabels, springPresets } from '@/lib/format';
import { isSoundMuted, playNotificationSound, setSoundMuted } from '@/lib/sound';
import OperationsPage from '@/pages/OperationsPage';
import PortalAdminPage from '@/pages/PortalAdminPage';

export default function ConfiguracionPage() {
  const { user, refresh } = useAuth();
  const { theme, themes, setThemeId } = useTheme();
  const [tab, setTab] = useState<'theme' | 'business' | 'branches' | 'staff' | 'schedules'>('theme');
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [savingThemeId, setSavingThemeId] = useState<string | null>(null);
  const [taxRate, setTaxRate] = useState<string>(() => String(user?.agency?.tax_rate ?? 0));
  const [savingTax, setSavingTax] = useState(false);

  useEffect(() => {
    setTaxRate(String(user?.agency?.tax_rate ?? 0));
  }, [user?.agency?.tax_rate]);

  const [branches, setBranches] = useState<any[]>([]);
  const [branchModal, setBranchModal] = useState(false);
  const [branchForm, setBranchForm] = useState({
    name: '',
    address: '',
    phone: '',
    open_time: '09:00',
    close_time: '20:00',
  });

  const [staff, setStaff] = useState<any[]>([]);
  const [staffModal, setStaffModal] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: '',
    email: '',
    password: 'password',
    role: 'receptionist',
    specialty: '',
    avatar_url: '',
  });

  const canAdmin = user ? ['branch_superadmin', 'branch_admin'].includes(user.role) : false;

  const loadBranches = useCallback(async () => {
    if (!canAdmin) return;
    try {
      const res = await api<{ branches: any[] }>('/agency/branches');
      setBranches(res.branches || []);
    } catch {
      // ignore if not authorized
    }
  }, [canAdmin]);

  const loadStaff = useCallback(async () => {
    if (!canAdmin) return;
    try {
      const res = await api<{ staff: any[] }>('/agency/staff');
      setStaff(res.staff || []);
    } catch {
      // ignore if not authorized
    }
  }, [canAdmin]);

  useEffect(() => {
    if (tab === 'branches') {
      void loadBranches();
    } else if (tab === 'staff') {
      void loadStaff();
    }
  }, [tab, loadBranches, loadStaff]);

  const handleSelectTheme = async (id: string, name: string) => {
    if (!canAdmin) return;
    setSavingThemeId(id);
    try {
      await api<{ message: string; theme_id: string }>('/portal-admin/theme', {
        method: 'POST',
        body: { theme_id: id },
      });
      setThemeId(id);
      await refresh();
      toast.success(`Tema "${name}" guardado para todo el negocio y sus agentes`);
    } catch (err: any) {
      toast.error(err.message || 'No se pudo guardar el tema');
    } finally {
      setSavingThemeId(null);
    }
  };

  const createBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/agency/branches', {
        method: 'POST',
        body: branchForm,
      });
      toast.success(res.message);
      setBranchModal(false);
      setBranchForm({ name: '', address: '', phone: '', open_time: '09:00', close_time: '20:00' });
      await loadBranches();
      await refresh();
    } catch (err: any) {
      toast.error(err.message || 'No se pudo crear la sucursal');
    }
  };

  const createStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/agency/staff', {
        method: 'POST',
        body: staffForm,
      });
      toast.success(res.message);
      setStaffModal(false);
      setStaffForm({ name: '', email: '', password: 'password', role: 'receptionist', specialty: '', avatar_url: '' });
      await loadStaff();
    } catch (err: any) {
      toast.error(err.message || 'No se pudo crear el usuario');
    }
  };

  const handleUploadStaffPhoto = async (memberId: number, file: File) => {
    try {
      const url = await uploadImage(file, 'avatars');
      await api(`/agency/staff/${memberId}/avatar`, { method: 'POST', body: { avatar_url: url } });
      toast.success('Foto actualizada');
      await loadStaff();
      await refresh();
    } catch (err: any) {
      toast.error(err.message || 'No se pudo subir la foto');
    }
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playNotificationSound();
    toast.info(next ? 'Sonido de notificaciones silenciado' : 'Sonido de notificaciones activado');
  };

  const saveTaxRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdmin) return;
    setSavingTax(true);
    try {
      const res = await api<{ message: string }>('/portal-admin/tax', {
        method: 'POST',
        body: { tax_rate: Number(taxRate) || 0 },
      });
      await refresh();
      toast.success(res.message);
    } catch (err: any) {
      toast.error(err.message || 'No se pudo actualizar el impuesto');
    } finally {
      setSavingTax(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
            Configuración
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Administra el tema visual, datos del negocio, sucursales y horarios desde un solo lugar.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px] font-semibold self-start"
          style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
          Tema activo: {theme.name}
        </div>
      </div>

      {/* Unified Pill Tabs */}
      <div className="inline-flex flex-wrap p-1.5 rounded-2xl gap-1.5 border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
        {[
          { id: 'theme', label: 'Tema y Sonido', icon: Palette },
          { id: 'business', label: 'Datos del Negocio y Portal', icon: Globe },
          { id: 'branches', label: 'Sucursales', icon: Building2 },
          { id: 'staff', label: 'Equipo y Recepción', icon: Users },
          { id: 'schedules', label: 'Horarios y Correos', icon: Clock3 },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as any)}
              className="px-3.5 py-2 rounded-xl text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              style={
                active
                  ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' }
                  : { color: 'var(--theme-text-muted)' }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: THEME & SOUND */}
      {tab === 'theme' && (
        <div className="space-y-5">
          <section className="rounded-2xl border p-5 md:p-6 space-y-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-dark)' }}>
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold" style={{ color: 'var(--theme-text)' }}>
                  Temas de colores predefinidos
                </h2>
                <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                  {canAdmin
                    ? 'El tema elegido se guardará para tu negocio y lo verán todos tus agentes y clientes.'
                    : 'Solo el administrador del negocio puede modificar el tema visual.'}
                </p>
              </div>
            </div>

            {!canAdmin && (
              <div className="rounded-xl border px-4 py-3 text-[13px] flex items-center gap-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
                <Lock className="w-4 h-4 shrink-0" />
                Tu rol actual solo permite visualizar el tema configurado por el administrador del negocio.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-1">
              {themes.map((t) => {
                const active = t.id === theme.id;
                const saving = savingThemeId === t.id;
                return (
                  <motion.button
                    key={t.id}
                    type="button"
                    disabled={!canAdmin || savingThemeId !== null}
                    whileHover={canAdmin ? { y: -2 } : undefined}
                    whileTap={canAdmin ? { scale: 0.985 } : undefined}
                    transition={springPresets.snappy}
                    onClick={() => void handleSelectTheme(t.id, t.name)}
                    className="text-left rounded-2xl border p-4 transition-all cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed relative overflow-hidden"
                    style={{
                      backgroundColor: t.surface,
                      borderColor: active ? t.primary : t.border,
                      boxShadow: active ? `0 0 0 2px ${t.primaryLight}` : undefined,
                    }}
                  >
                    <div
                      className="h-20 rounded-xl mb-3 p-3 flex items-end justify-between border"
                      style={{ background: t.bgGradient, borderColor: t.border }}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.primary }} />
                        <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.primaryDeep }} />
                        <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.surfaceSoft }} />
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold text-white shadow-2xs" style={{ backgroundColor: t.primaryDark }}>
                        Reservar
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[14px] font-bold" style={{ color: t.text }}>{t.name}</div>
                        <p className="text-[12px] mt-0.5 leading-snug" style={{ color: t.textMuted }}>{t.description}</p>
                      </div>
                      <div
                        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border"
                        style={{
                          backgroundColor: active ? t.primary : t.surfaceSoft,
                          borderColor: active ? t.primary : t.border,
                          color: active ? '#ffffff' : t.primaryDark,
                        }}
                      >
                        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : active ? <Check className="w-3.5 h-3.5" /> : null}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <form onSubmit={saveTaxRate} className="rounded-2xl border p-5 flex flex-col justify-between gap-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
              <div className="space-y-1">
                <div className="text-[14px] font-semibold" style={{ color: 'var(--theme-text)' }}>
                  Impuestos de venta (IVA / Tax %)
                </div>
                <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                  Porcentaje de impuesto incluido en servicios y productos para el desglose en tickets y corte de caja.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  disabled={!canAdmin}
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value)}
                  className="w-28 h-9 px-3 rounded-xl border text-[13px] font-bold tabular-nums"
                  style={{ borderColor: 'var(--theme-border)' }}
                />
                <span className="text-[13px] font-bold" style={{ color: 'var(--theme-text-muted)' }}>%</span>
                {canAdmin && (
                  <button
                    type="submit"
                    disabled={savingTax}
                    className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white cursor-pointer ml-auto"
                    style={{ backgroundColor: 'var(--theme-primary-dark)' }}
                  >
                    {savingTax ? 'Guardando...' : 'Guardar impuesto'}
                  </button>
                )}
              </div>
            </form>

            <div className="rounded-2xl border p-5 flex flex-col justify-between gap-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
              <div className="space-y-1">
                <div className="text-[14px] font-semibold flex items-center gap-2" style={{ color: 'var(--theme-text)' }}>
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />}
                  Sonido de alertas en vivo
                </div>
                <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                  Reproduce un aviso sutil cuando entra una nueva cita o cobro en tiempo real.
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSound}
                className="h-9 px-4 rounded-xl text-[12px] font-semibold border cursor-pointer self-start"
                style={{
                  backgroundColor: muted ? 'var(--theme-surface-soft)' : 'var(--theme-primary-dark)',
                  borderColor: muted ? 'var(--theme-border)' : 'var(--theme-primary-dark)',
                  color: muted ? 'var(--theme-text)' : '#ffffff',
                }}
              >
                {muted ? 'Activar sonido' : 'Sonido activado'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BUSINESS & PORTAL */}
      {tab === 'business' && <PortalAdminPage />}

      {/* TAB 3: BRANCHES */}
      {tab === 'branches' && (
        <section className="rounded-2xl border p-5 space-y-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold" style={{ color: 'var(--theme-text)' }}>
                Sucursales de {user?.agency?.name || 'tu negocio'}
              </h2>
              <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                Gestiona las sedes disponibles para agenda, caja y portal de reservas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setBranchModal(true)}
              className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer self-start"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              <Plus className="w-4 h-4" /> Nueva sucursal
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {branches.map((b) => (
              <div key={b.id} className="rounded-xl border p-4 space-y-1.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold" style={{ color: 'var(--theme-text)' }}>{b.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                    {b.active ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>{b.address || 'Sin dirección registrada'}</p>
                <div className="text-[12px] tabular-nums" style={{ color: 'var(--theme-primary-deep)' }}>
                  Horario: {b.open_time || '09:00'} – {b.close_time || '20:00'} {b.phone ? `· ${b.phone}` : ''}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: STAFF & OPTIONAL RECEPTIONIST */}
      {tab === 'staff' && (
        <section className="rounded-2xl border p-5 space-y-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-bold" style={{ color: 'var(--theme-text)' }}>
                Equipo y Rol de Recepcionista (Opcional)
              </h2>
              <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                El administrador puede gestionar todo directamente o crear un usuario Recepcionista para agenda, Kanban y caja.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStaffModal(true)}
              className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer self-start"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              <Plus className="w-4 h-4" /> Agregar miembro
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {staff.map((m) => (
              <div key={m.id} className="rounded-xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {m.avatar_url ? (
                      <img src={m.avatar_url} alt={m.name} className="w-10 h-10 rounded-full object-cover border shrink-0" style={{ borderColor: 'var(--theme-border)' }} />
                    ) : (
                      <div className="w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                        {m.name.split(' ').map((n: string) => n[0]).slice(0, 2).join('').toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <span className="text-[14px] font-bold truncate block" style={{ color: 'var(--theme-text)' }}>{m.name}</span>
                      <span className="text-[11px] truncate block" style={{ color: 'var(--theme-text-muted)' }}>{m.email}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                    {roleLabels[m.role] || m.role}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] truncate" style={{ color: 'var(--theme-primary-deep)' }}>{m.specialty || 'Sin especialidad'}</span>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer shrink-0" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}>
                    <Camera className="w-3 h-3" /> Foto
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleUploadStaffPhoto(m.id, f); }} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: SCHEDULES & EMAILS */}
      {tab === 'schedules' && <OperationsPage />}

      {/* New Staff Modal */}
      <BottomSheet open={staffModal} onClose={() => setStaffModal(false)} title="Nuevo miembro del equipo" subtitle="Opcional: crea un Recepcionista, Cajero o Especialista">
        <form onSubmit={createStaff} className="space-y-3">
          <input type="text" required placeholder="Nombre completo *" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[14px]" />
          <input type="email" required placeholder="Correo electrónico *" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[14px]" />
          <div className="grid grid-cols-2 gap-2">
            <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]">
              <option value="receptionist">Recepcionista (Opcional)</option>
              <option value="collaborator">Especialista / Colaborador</option>
              <option value="cashier">Caja</option>
              <option value="branch_admin">Admin Sucursal</option>
            </select>
            <input type="password" placeholder="Contraseña (default: password)" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="h-10 px-3 rounded-xl border text-[13px]" />
          </div>
          <input type="text" placeholder="Especialidad o puesto (ej. Recepción y Citas)" value={staffForm.specialty} onChange={(e) => setStaffForm({ ...staffForm, specialty: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[14px]" />
          <div className="flex items-center gap-3">
            {staffForm.avatar_url && <img src={staffForm.avatar_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover border" />}
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[12px] font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
              <Camera className="w-3.5 h-3.5" /> Subir foto del agente
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  try {
                    const url = await uploadImage(f, 'avatars');
                    setStaffForm((p) => ({ ...p, avatar_url: url }));
                    toast.success('Foto lista');
                  } catch (err: any) {
                    toast.error(err.message);
                  }
                }}
              />
            </label>
          </div>
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Crear usuario
          </button>
        </form>
      </BottomSheet>

      {/* New Branch Modal */}
      <BottomSheet open={branchModal} onClose={() => setBranchModal(false)} title="Nueva sucursal">
        <form onSubmit={createBranch} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Nombre de la sucursal *"
            value={branchForm.name}
            onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
            className="w-full h-10 px-3 rounded-xl border text-[14px]"
          />
          <input
            type="text"
            placeholder="Dirección"
            value={branchForm.address}
            onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
            className="w-full h-10 px-3 rounded-xl border text-[14px]"
          />
          <input
            type="tel"
            placeholder="Teléfono"
            value={branchForm.phone}
            onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
            className="w-full h-10 px-3 rounded-xl border text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Apertura</label>
              <input
                type="time"
                value={branchForm.open_time}
                onChange={(e) => setBranchForm({ ...branchForm, open_time: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Cierre</label>
              <input
                type="time"
                value={branchForm.close_time}
                onChange={(e) => setBranchForm({ ...branchForm, close_time: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border text-[14px]"
              />
            </div>
          </div>
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Crear sucursal
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
