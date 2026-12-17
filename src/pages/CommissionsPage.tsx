import { motion } from 'framer-motion';
import { Lock, Percent, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney, springPresets } from '@/lib/format';

export default function CommissionsPage() {
  const { impersonating } = useAuth();
  const [data, setData] = useState<any>({ professionals: [], services: [], products: [], rules: [] });
  const [tab, setTab] = useState<'service' | 'product'>('service');
  const [selectedProfId, setSelectedProfId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [editingCell, setEditingCell] = useState<any>(null);
  const [bulkItem, setBulkItem] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const res = await api<any>('/commissions');
      setData(res);
      setSelectedProfId((prev) => prev ?? res.professionals?.[0]?.id ?? null);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const professionals = data.professionals || [];
  const selectedProf = professionals.find((p: any) => p.id === selectedProfId) || professionals[0] || null;
  const items = tab === 'service' ? data.services || [] : data.products || [];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item: any) => item.name.toLowerCase().includes(q));
  }, [items, search]);

  const getCell = (userId: number, item: any) => {
    const rule = (data.rules || []).find((r: any) => r.user_id === userId && r.item_type === tab && r.item_id === item.id);
    return { pct: rule ? rule.percentage : item.default_commission_pct, isOverride: Boolean(rule) };
  };

  const countOverridesForProf = (userId: number) =>
    (data.rules || []).filter((r: any) => r.user_id === userId && r.item_type === tab).length;

  const saveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/commissions/rule', {
        method: 'POST',
        body: {
          user_id: editingCell.user.id,
          item_type: tab,
          item_id: editingCell.item.id,
          percentage: Number(editingCell.pct),
        },
      });
      toast.success(res.message);
      setEditingCell(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/commissions/bulk', {
        method: 'POST',
        body: {
          item_type: tab,
          item_id: bulkItem.item.id,
          percentage: Number(bulkItem.pct),
          overwrite_overrides: bulkItem.overwrite,
        },
      });
      toast.success(res.message);
      setBulkItem(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
            Comisiones por Agente
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Selecciona un profesional para ver y personalizar sus porcentajes en servicios o productos.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl gap-1 self-start border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <button
            type="button"
            onClick={() => setTab('service')}
            className="px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
            style={
              tab === 'service'
                ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' }
                : { color: 'var(--theme-text-muted)' }
            }
          >
            Servicios
          </button>
          <button
            type="button"
            onClick={() => setTab('product')}
            className="px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
            style={
              tab === 'product'
                ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' }
                : { color: 'var(--theme-text-muted)' }
            }
          >
            Productos
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT: Individual Agent Selector */}
        <aside
          className="lg:col-span-4 rounded-2xl border p-3 space-y-2"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
        >
          <div className="px-2 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--theme-text-muted)' }}>
            Profesionales ({professionals.length})
          </div>

          <div className="space-y-1.5">
            {professionals.map((prof: any) => {
              const active = selectedProf?.id === prof.id;
              const overrides = countOverridesForProf(prof.id);
              const initials = prof.name
                .split(' ')
                .map((n: string) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();

              return (
                <motion.button
                  key={prof.id}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  transition={springPresets.snappy}
                  onClick={() => setSelectedProfId(prof.id)}
                  className="w-full text-left rounded-xl p-3 border flex items-center justify-between gap-3 cursor-pointer transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--theme-surface-soft)' : 'transparent',
                    borderColor: active ? 'var(--theme-primary)' : 'transparent',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-full font-bold text-xs flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: active ? 'var(--theme-primary-dark)' : 'var(--theme-surface-soft)',
                        color: active ? '#ffffff' : 'var(--theme-primary-deep)',
                      }}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--theme-text)' }}>
                        {prof.name}
                      </div>
                      <div className="text-[11px] truncate" style={{ color: 'var(--theme-text-muted)' }}>
                        {prof.specialty || 'Especialista'}
                      </div>
                    </div>
                  </div>

                  {overrides > 0 && (
                    <span
                      className="px-2 py-0.5 rounded-full text-[11px] font-semibold shrink-0 tabular-nums"
                      style={{ backgroundColor: 'var(--theme-primary-light)', color: 'var(--theme-primary-deep)' }}
                    >
                      {overrides} pers.
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT: Selected Agent Commission Cards */}
        <section
          className="lg:col-span-8 rounded-2xl border p-4 md:p-5 space-y-4"
          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
        >
          {selectedProf ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b" style={{ borderColor: 'var(--theme-border)' }}>
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-dark)' }}
                  >
                    <Percent className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-[16px] font-bold" style={{ color: 'var(--theme-text)' }}>
                      Comisiones de {selectedProf.name}
                    </h2>
                    <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                      {countOverridesForProf(selectedProf.id)} reglas personalizadas en {tab === 'service' ? 'servicios' : 'productos'}
                    </p>
                  </div>
                </div>

                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--theme-text-muted)' }} />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Buscar ${tab === 'service' ? 'servicio' : 'producto'}...`}
                    className="w-full h-9 pl-8 pr-3 rounded-full border text-[12px] focus:outline-none"
                    style={{ backgroundColor: 'var(--theme-bg)', borderColor: 'var(--theme-border)', color: 'var(--theme-text)' }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredItems.map((item: any) => {
                  const cell = getCell(selectedProf.id, item);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors"
                      style={{
                        backgroundColor: cell.isOverride ? 'var(--theme-surface-soft)' : 'var(--theme-bg)',
                        borderColor: cell.isOverride ? 'var(--theme-primary)' : 'var(--theme-border)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold truncate" style={{ color: 'var(--theme-text)' }}>
                            {item.name}
                          </div>
                          <div className="text-[12px] tabular-nums mt-0.5" style={{ color: 'var(--theme-text-muted)' }}>
                            {formatMoney(item.price_cents)} · Base {item.default_commission_pct}%
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setBulkItem({ item, pct: String(item.default_commission_pct), overwrite: false })}
                          title="Editar % base global"
                          className="w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer hover:opacity-80"
                          style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-text-muted)' }}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{
                            backgroundColor: cell.isOverride ? 'var(--theme-primary-light)' : 'var(--theme-surface)',
                            color: cell.isOverride ? 'var(--theme-primary-deep)' : 'var(--theme-text-muted)',
                          }}
                        >
                          {cell.isOverride ? (
                            <>
                              <Lock className="w-3 h-3" /> Personalizada
                            </>
                          ) : (
                            <>
                              <Sparkles className="w-3 h-3" /> Heredada base
                            </>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => setEditingCell({ user: selectedProf, item, pct: String(cell.pct) })}
                          className="h-8 px-3.5 rounded-full text-[13px] font-bold tabular-nums text-white cursor-pointer shadow-2xs"
                          style={{ backgroundColor: cell.isOverride ? 'var(--theme-primary-dark)' : 'var(--theme-primary)' }}
                        >
                          {cell.pct}% · Editar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
              No hay profesionales registrados en esta sucursal.
            </div>
          )}
        </section>
      </div>

      <BottomSheet
        open={Boolean(editingCell)}
        onClose={() => setEditingCell(null)}
        title={editingCell ? `Comisión para ${editingCell.user.name}` : 'Excepción individual'}
        subtitle={editingCell?.item?.name}
      >
        {editingCell && (
          <form onSubmit={saveCell} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>
                Porcentaje individual (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={editingCell.pct}
                onChange={(e) => setEditingCell({ ...editingCell, pct: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border text-[16px] font-bold tabular-nums"
                style={{ borderColor: 'var(--theme-border)' }}
              />
            </div>
            <button
              type="submit"
              className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              Guardar porcentaje para {editingCell.user.name}
            </button>
          </form>
        )}
      </BottomSheet>

      <BottomSheet
        open={Boolean(bulkItem)}
        onClose={() => setBulkItem(null)}
        title="Porcentaje base global"
        subtitle={bulkItem?.item?.name}
      >
        {bulkItem && (
          <form onSubmit={saveBulk} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>
                Porcentaje base para todo el equipo (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={bulkItem.pct}
                onChange={(e) => setBulkItem({ ...bulkItem, pct: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border text-[16px] font-bold tabular-nums"
                style={{ borderColor: 'var(--theme-border)' }}
              />
            </div>
            <label className="flex items-start gap-2 text-[12px]">
              <input
                type="checkbox"
                checked={bulkItem.overwrite}
                onChange={(e) => setBulkItem({ ...bulkItem, overwrite: e.target.checked })}
              />
              Sobrescribir también las reglas personalizadas de los agentes
            </label>
            <button
              type="submit"
              className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer"
              style={{ backgroundColor: 'var(--theme-primary-dark)' }}
            >
              Aplicar a la base
            </button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
