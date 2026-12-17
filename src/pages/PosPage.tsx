import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function PosPage() {
  const { currentBranch, impersonating } = useAuth();
  const [data, setData] = useState<any>({ pendingAppointments: [], pendingSpaExtras: [], products: [], services: [], customers: [], recentSales: [] });
  const [mode, setMode] = useState<'appointment' | 'direct'>('appointment');
  const [selectedAptId, setSelectedAptId] = useState<number | null>(null);
  const [cartProducts, setCartProducts] = useState<{ product_id: number; quantity: number }[]>([]);
  const [discountDollars, setDiscountDollars] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'transfer'>('card');

  const load = useCallback(async () => {
    try {
      const res = await api('/pos');
      setData(res);
      setSelectedAptId(res.pendingAppointments?.[0]?.id ?? null);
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

  const selectedApt = data.pendingAppointments.find((a: any) => a.id === selectedAptId) ?? null;
  const serviceCents = mode === 'appointment' && selectedApt ? selectedApt.service.price_cents : 0;
  const productsCents = cartProducts.reduce((acc, row) => {
    const p = data.products.find((x: any) => x.id === row.product_id);
    return acc + (p ? p.price_cents * row.quantity : 0);
  }, 0);
  const discountCents = Math.max(0, Math.round((parseFloat(discountDollars || '0') || 0) * 100));
  const totalCents = Math.max(0, serviceCents + productsCents - discountCents);

  const handleCheckout = async () => {
    try {
      const res = await api<{ message: string }>('/pos/checkout', {
        method: 'POST',
        body: {
          appointment_id: mode === 'appointment' ? selectedApt?.id : null,
          payment_method: paymentMethod,
          discount_cents: discountCents,
          products: cartProducts,
        },
      });
      toast.success(res.message);
      setCartProducts([]);
      setDiscountDollars('0');
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Caja y cobros</h1>
          <p className="text-[13px] text-[#5f6672]">Comisiones calculadas sobre neto cobrado.</p>
        </div>
        <div className="inline-flex bg-[#f3f4f6] p-1 rounded-xl gap-1 self-start">
          <button onClick={() => setMode('appointment')} className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${mode === 'appointment' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Cobrar cita</button>
          <button onClick={() => setMode('direct')} className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${mode === 'direct' ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>Venta directa</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          {mode === 'appointment' && (
            <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
              <h2 className="text-[14px] font-semibold">Citas listas para cobro</h2>
              {data.pendingAppointments.map((apt: any) => (
                <button
                  key={apt.id}
                  onClick={() => setSelectedAptId(apt.id)}
                  className={`w-full text-left p-3 rounded-lg border flex justify-between cursor-pointer ${
                    selectedAptId === apt.id ? 'border-[#b8336a] bg-[#fdf2f7]/50' : 'border-[#e5e7eb]'
                  }`}
                >
                  <div>
                    <div className="text-[14px] font-semibold">{apt.customer.first_name} {apt.customer.last_name}</div>
                    <div className="text-[12px] text-[#5f6672]">{apt.service.name} · {apt.professional.name}</div>
                  </div>
                  <span className="font-semibold tabular-nums">{formatMoney(apt.service.price_cents)}</span>
                </button>
              ))}
            </div>
          )}

          {(data.pendingSpaExtras || []).length > 0 && (
            <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2.5">
              <h2 className="text-[14px] font-semibold">Extras de sesiones Spa por cobrar</h2>
              {data.pendingSpaExtras.map((ses: any) => {
                const extrasTotal = (ses.extra_items || []).reduce((sum: number, it: any) => sum + (it.unit_price_cents || 0) * (it.quantity || 1), 0);
                return (
                  <div key={ses.id} className="p-3 rounded-xl border border-[#e5e7eb] bg-[#fdf2f7] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="text-[13px] font-bold">
                        {ses.customer?.first_name} {ses.customer?.last_name} · Sesión #{ses.session_number}
                      </div>
                      <div className="text-[11px] text-[#5f6672]">
                        {(ses.extra_items || []).map((it: any) => `${it.item_name} ×${it.quantity}`).join(', ')} · {ses.billing_status === 'pay_at_end' ? 'Acumulado al final' : 'Enviado a Caja'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[13px] font-bold tabular-nums">{formatMoney(extrasTotal)}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          const prodExtras = (ses.extra_items || [])
                            .filter((it: any) => it.item_type === 'product')
                            .map((it: any) => ({ product_id: it.item_id, quantity: it.quantity || 1 }));
                          if (prodExtras.length > 0) {
                            setCartProducts((prev) => [...prev, ...prodExtras]);
                          }
                          await api(`/spa/sessions/${ses.id}/mark-paid`, { method: 'POST' });
                          toast.success('Extras cargados / marcados como cobrados');
                          await load();
                        }}
                        className="h-8 px-3 rounded-lg bg-[#111827] text-white text-[11px] font-semibold cursor-pointer"
                      >
                        Cobrar extra
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
            <h2 className="text-[14px] font-semibold">Productos adicionales</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {data.products.map((prod: any) => (
                <button
                  key={prod.id}
                  onClick={() =>
                    setCartProducts((prev) => {
                      const ex = prev.find((x) => x.product_id === prod.id);
                      return ex ? prev.map((x) => (x.product_id === prod.id ? { ...x, quantity: x.quantity + 1 } : x)) : [...prev, { product_id: prod.id, quantity: 1 }];
                    })
                  }
                  className="text-left p-2.5 rounded-lg border border-[#e5e7eb] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img src={prod.image_url || '/images/demo/product-care.jpg'} alt={prod.name} className="w-9 h-9 rounded-md object-cover border border-[#e5e7eb] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">{prod.name}</div>
                      <div className="text-[12px] text-[#5f6672] tabular-nums">{formatMoney(prod.price_cents)}</div>
                    </div>
                  </div>
                  <Plus className="w-4 h-4 text-[#b8336a] shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4">
            <h2 className="text-[16px] font-semibold">Resumen del ticket</h2>
            {cartProducts.map((row) => {
              const p = data.products.find((x: any) => x.id === row.product_id);
              if (!p) return null;
              return (
                <div key={row.product_id} className="flex justify-between text-[13px]">
                  <span>{row.quantity}× {p.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums font-semibold">{formatMoney(p.price_cents * row.quantity)}</span>
                    <button onClick={() => setCartProducts((prev) => prev.filter((x) => x.product_id !== row.product_id))} className="text-[#c4242a] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              );
            })}
            <input type="number" min="0" value={discountDollars} onChange={(e) => setDiscountDollars(e.target.value)} placeholder="Descuento ($)" className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] text-[13px]" />
            <div className="grid grid-cols-3 gap-2">
              {(['card', 'cash', 'transfer'] as const).map((m) => (
                <button key={m} onClick={() => setPaymentMethod(m)} className={`h-9 rounded-lg border text-[12px] font-medium cursor-pointer ${paymentMethod === m ? 'border-[#b8336a] bg-[#fdf2f7] text-[#6b1d3e]' : 'border-[#e5e7eb]'}`}>
                  {m === 'card' ? 'Tarjeta' : m === 'cash' ? 'Efectivo' : 'Transf.'}
                </button>
              ))}
            </div>
            <div className="flex justify-between pt-2 border-t border-[#f2f2f2]">
              <span className="font-semibold">Total</span>
              <span className="text-[22px] font-bold tabular-nums">{formatMoney(totalCents)}</span>
            </div>
            <button onClick={() => void handleCheckout()} disabled={totalCents <= 0} className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold text-[14px] cursor-pointer disabled:opacity-40">
              Confirmar cobro
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
