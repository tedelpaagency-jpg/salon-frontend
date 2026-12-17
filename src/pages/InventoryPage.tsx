import { AlertTriangle, ArrowLeftRight, Package } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function InventoryPage() {
  const { currentBranch, impersonating } = useAuth();
  const [data, setData] = useState<any>({ items: [], transfers: [], branches: [], low_stock_count: 0 });
  const [adjustItem, setAdjustItem] = useState<any>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({ from_branch_id: 0, to_branch_id: 0, product_id: 0, quantity: 1, notes: '' });

  const load = useCallback(async () => {
    try {
      const res = await api('/inventory');
      setData(res);
      setTransferForm((p) => ({
        ...p,
        from_branch_id: p.from_branch_id || currentBranch?.id || res.branches?.[0]?.id || 0,
        to_branch_id: p.to_branch_id || res.branches?.[1]?.id || res.branches?.[0]?.id || 0,
        product_id: p.product_id || res.items?.[0]?.product_id || 0,
      }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void load();
    const onRealtime = () => void load();
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [load]);

  const saveAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/inventory/adjust', {
        method: 'POST',
        body: { product_id: adjustItem.product_id, quantity: Number(adjustItem.quantity), min_threshold: Number(adjustItem.min_threshold) },
      });
      toast.success(res.message);
      setAdjustItem(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const submitTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/inventory/transfer', { method: 'POST', body: transferForm });
      toast.success(res.message);
      setTransferOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Inventario por sucursal</h1>
          <p className="text-[13px] text-[#5f6672]">
            {currentBranch?.name} · {data.low_stock_count} productos bajo mínimo
          </p>
        </div>
        {data.branches.length > 1 && (
          <button onClick={() => setTransferOpen(true)} className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start">
            <ArrowLeftRight className="w-4 h-4" /> Transferir entre sucursales
          </button>
        )}
      </div>

      {data.low_stock_count > 0 && (
        <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-3.5 flex items-center gap-2.5 text-[13px] text-[#92400e]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Tienes <strong>{data.low_stock_count}</strong> producto(s) por debajo del umbral mínimo en {currentBranch?.name}.</span>
        </div>
      )}

      <div className="bg-white border border-[#e5e7eb] rounded-xl divide-y divide-[#f2f2f2]">
        {data.items.map((item: any) => (
          <div key={item.product_id} className="px-4 py-3 flex items-center justify-between gap-3 text-[13px]">
            <div className="flex items-center gap-3 min-w-0">
              <img src={item.image_url || '/images/demo/product-care.jpg'} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-[#e5e7eb] shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold truncate">{item.name}</div>
                <div className="text-[11px] text-[#5f6672] tabular-nums">{item.sku || 'Sin SKU'} · {formatMoney(item.price_cents)}</div>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right tabular-nums">
                <span className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${item.low_stock ? 'bg-[#ffedea] text-[#831c1e]' : 'bg-[#dcfce7] text-[#14532d]'}`}>
                  {item.quantity} uds (mín. {item.min_threshold})
                </span>
              </div>
              <button onClick={() => setAdjustItem({ ...item })} className="h-8 px-2.5 rounded-lg border border-[#e5e7eb] text-[12px] font-medium cursor-pointer">
                Ajustar
              </button>
            </div>
          </div>
        ))}
      </div>

      {data.transfers.length > 0 && (
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
          <h2 className="text-[15px] font-semibold flex items-center gap-1.5">
            <Package className="w-4 h-4 text-[#b8336a]" /> Transferencias recientes
          </h2>
          {data.transfers.map((t: any) => (
            <div key={t.id} className="py-2 border-b border-[#f2f2f2] flex justify-between text-[13px]">
              <span><strong>{t.quantity}×</strong> {t.product?.name} ({t.from_branch?.name} → {t.to_branch?.name})</span>
              <span className="text-[11px] text-[#247b50] font-medium">Completada</span>
            </div>
          ))}
        </div>
      )}

      <BottomSheet open={Boolean(adjustItem)} onClose={() => setAdjustItem(null)} title="Ajustar inventario" subtitle={adjustItem?.name}>
        {adjustItem && (
          <form onSubmit={saveAdjust} className="space-y-3">
            <div>
              <label className="block text-[12px] font-medium text-[#5f6672] mb-1">Existencias actuales</label>
              <input type="number" min="0" value={adjustItem.quantity} onChange={(e) => setAdjustItem({ ...adjustItem, quantity: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#5f6672] mb-1">Mínimo para alerta</label>
              <input type="number" min="0" value={adjustItem.min_threshold} onChange={(e) => setAdjustItem({ ...adjustItem, min_threshold: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
            </div>
            <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar</button>
          </form>
        )}
      </BottomSheet>

      <BottomSheet open={transferOpen} onClose={() => setTransferOpen(false)} title="Transferir entre sucursales">
        <form onSubmit={submitTransfer} className="space-y-3">
          <select value={transferForm.product_id} onChange={(e) => setTransferForm({ ...transferForm, product_id: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
            {data.items.map((i: any) => <option key={i.product_id} value={i.product_id}>{i.name} (disp: {i.quantity})</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select value={transferForm.from_branch_id} onChange={(e) => setTransferForm({ ...transferForm, from_branch_id: Number(e.target.value) })} className="h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
              {data.branches.map((b: any) => <option key={b.id} value={b.id}>Origen: {b.name}</option>)}
            </select>
            <select value={transferForm.to_branch_id} onChange={(e) => setTransferForm({ ...transferForm, to_branch_id: Number(e.target.value) })} className="h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
              {data.branches.map((b: any) => <option key={b.id} value={b.id}>Destino: {b.name}</option>)}
            </select>
          </div>
          <input type="number" min="1" value={transferForm.quantity} onChange={(e) => setTransferForm({ ...transferForm, quantity: Number(e.target.value) })} placeholder="Cantidad" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Ejecutar transferencia</button>
        </form>
      </BottomSheet>
    </div>
  );
}
