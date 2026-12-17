import { motion } from 'framer-motion';
import { Check, Clock3, Globe, Loader2, Lock, Palette, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { api } from '@/lib/api';
import { springPresets } from '@/lib/format';
import { isSoundMuted, playNotificationSound, setSoundMuted } from '@/lib/sound';

export default function ConfiguracionPage() {
  const { user, refresh } = useAuth();
  const { theme, themes, setThemeId } = useTheme();
  const [muted, setMuted] = useState(() => isSoundMuted());
  const [savingThemeId, setSavingThemeId] = useState<string | null>(null);

  const canAdmin = user ? ['branch_superadmin', 'branch_admin'].includes(user.role) : false;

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

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playNotificationSound();
    toast.info(next ? 'Sonido de notificaciones silenciado' : 'Sonido de notificaciones activado');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
            Configuración de la Plataforma
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Personaliza la paleta de colores global para el login, el panel administrativo y el portal web.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12px] font-semibold" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
          <Sparkles className="w-3.5 h-3.5" style={{ color: 'var(--theme-primary)' }} />
          Tema activo: {theme.name}
        </div>
      </div>

      {/* Theme Selector Grid */}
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
                {/* Mini Preview Banner */}
                <div
                  className="h-20 rounded-xl mb-3 p-3 flex items-end justify-between border"
                  style={{ background: t.bgGradient, borderColor: t.border }}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.primary }} />
                    <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.primaryDeep }} />
                    <span className="w-5 h-5 rounded-full border border-white/70 shadow-2xs" style={{ backgroundColor: t.surfaceSoft }} />
                  </div>

                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-semibold text-white shadow-2xs"
                    style={{ backgroundColor: t.primaryDark }}
                  >
                    Reservar
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[14px] font-bold" style={{ color: t.text }}>
                      {t.name}
                    </div>
                    <p className="text-[12px] mt-0.5 leading-snug" style={{ color: t.textMuted }}>
                      {t.description}
                    </p>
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

      {/* Preferences & Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
              backgroundColor: muted ? 'var(--theme-surface-soft)' : 'var(--theme-primary)',
              borderColor: muted ? 'var(--theme-border)' : 'var(--theme-primary)',
              color: muted ? 'var(--theme-text)' : '#ffffff',
            }}
          >
            {muted ? 'Activar sonido' : 'Sonido activado'}
          </button>
        </div>

        <Link
          to="/portal-admin"
          className="rounded-2xl border p-5 flex flex-col justify-between gap-4 hover:shadow-sm transition-shadow"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
        >
          <div className="space-y-1">
            <div className="text-[14px] font-semibold flex items-center gap-2" style={{ color: 'var(--theme-text)' }}>
              <Globe className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />
              Portal Web y Dominio
            </div>
            <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
              Edita el banner principal, servicios, productos, sección Conócenos y dominio propio.
            </p>
          </div>
          <span className="text-[12px] font-semibold" style={{ color: 'var(--theme-primary-dark)' }}>
            Ir a Portal Web →
          </span>
        </Link>

        <Link
          to="/operaciones"
          className="rounded-2xl border p-5 flex flex-col justify-between gap-4 hover:shadow-sm transition-shadow"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
        >
          <div className="space-y-1">
            <div className="text-[14px] font-semibold flex items-center gap-2" style={{ color: 'var(--theme-text)' }}>
              <Clock3 className="w-4 h-4" style={{ color: 'var(--theme-primary)' }} />
              Horarios y Correos
            </div>
            <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
              Configura turnos, descansos, festivos y plantillas de recordatorio por correo.
            </p>
          </div>
          <span className="text-[12px] font-semibold" style={{ color: 'var(--theme-primary-dark)' }}>
            Ir a Horarios y Correos →
          </span>
        </Link>
      </div>
    </div>
  );
}
