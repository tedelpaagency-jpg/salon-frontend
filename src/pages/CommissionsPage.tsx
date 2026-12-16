import { Lock } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function CommissionsPage() {
  const { impersonating } = useAuth();
  const [data, setData] = useState<any>({ professionals: [], services: [], products: [], rules: [] });
  const [tab, setTab] = useState<'service' | 'product'>('service');
  const [editingCell, setEditingCell] = useState<any>(null);
  const [bulkItem, setBulkItem] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      setData(await api('/commissions'));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = tab === 'service' ? data.services : data.products;
  const getCell = (userId: number, item: any) => {
    const rule = data.rules.find((r: any) => r.user_id === userId && r.item_type === tab && r.item_id === item.id);
    return { pct: rule ? rule.percentage : item.default_commission_pct, isOverride: Boolean(rule) };
  };

  const saveCell = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/commissions/rule', {
        method: 'POST',
        body: { user_id: editingCell.user.id, item_type: tab, item_id: editingCell.item.id, percentage: Number(editingCell.pct) },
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
        body: { item_type: tab, item_id: bulkItem.item.id, percentage: Number(bulkItem.pct), overwrite_overrides: bulkItem.overwrite },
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
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Matrices de comisiones</h1>
          <p className="text-[13px] text-[#5f6672]">Servicios y Productos en pestañas separadas.</p>
        </div>
        <div className="inline-flex bg-[#f3f4f6] p-1 rounded-xl gap-1 self-start">
          <button onClick={() => setTab('service')} className={`px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${tab === 'service' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Servicios</button>
          <button onClick={() => setTab('product')} className={`px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${tab === 'product' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Productos</button>
        </div>
      </div>

      <div className="bg-white border border-[#e5e7eb] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-[#e5e7eb] text-[12px] text-[#5f6672]">
              <th className="py-3 px-4 font-medium">Profesional</th>
              {items.map((item: any) => (
                <th key={item.id} className="py-3 px-3 font-medium">
                  <button onClick={() => setBulkItem({ item, pct: String(item.default_commission_pct), overwrite: false })} className="text-left hover:text-[#b8336a] cursor-pointer">
                    <div className="text-[#111827] font-semibold">{item.name}</div>
                    <div className="text-[11px] tabular-nums">{formatMoney(item.price_cents)} · Base {item.default_commission_pct}%</div>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2f2f2] text-[13px]">
            {data.professionals.map((prof: any) => (
              <tr key={prof.id}>
                <td className="py-3 px-4 font-semibold">{prof.name}</td>
                {items.map((item: any) => {
                  const cell = getCell(prof.id, item);
                  return (
                    <td key={item.id} className="py-3 px-3">
                      <button
                        onClick={() => setEditingCell({ user: prof, item, pct: String(cell.pct) })}
                        className={`w-full text-left px-2.5 py-2 rounded-lg border text-[12px] tabular-nums cursor-pointer ${
                          cell.isOverride ? 'bg-[#fdf2f7] border-[#f8dbe8] text-[#6b1d3e]' : 'bg-[#f9fafb] border-[#e5e7eb]'
                        }`}
                      >
                        <div className="flex justify-between font-semibold">
                          <span>{cell.pct}%</span>
                          {cell.isOverride && <Lock className="w-3 h-3 text-[#b8336a]" />}
                        </div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <BottomSheet open={Boolean(editingCell)} onClose={() => setEditingCell(null)} title="Excepción individual">
        {editingCell && (
          <form onSubmit={saveCell} className="space-y-4">
            <input type="number" min="0" max="100" step="0.5" value={editingCell.pct} onChange={(e) => setEditingCell({ ...editingCell, pct: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-[#d1d5db] text-[15px] font-semibold" />
            <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar excepción</button>
          </form>
        )}
      </BottomSheet>

      <BottomSheet open={Boolean(bulkItem)} onClose={() => setBulkItem(null)} title="Actualizar porcentaje general">
        {bulkItem && (
          <form onSubmit={saveBulk} className="space-y-4">
            <input type="number" min="0" max="100" step="0.5" value={bulkItem.pct} onChange={(e) => setBulkItem({ ...bulkItem, pct: e.target.value })} className="w-full h-11 px-3 rounded-lg border border-[#d1d5db] text-[15px] font-semibold" />
            <label className="flex items-start gap-2 text-[12px]">
              <input type="checkbox" checked={bulkItem.overwrite} onChange={(e) => setBulkItem({ ...bulkItem, overwrite: e.target.checked })} />
              Sobrescribir excepciones personalizadas
            </label>
            <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Aplicar</button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
