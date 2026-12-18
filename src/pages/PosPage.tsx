import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  CreditCard,
  DollarSign,
  Globe,
  Plus,
  Receipt,
  Store,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'Efectivo',
  transfer: 'Transferencia bancaria',
  card: 'Tarjeta',
};

export default function PosPage() {
  const { currentBranch, impersonating } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  const [mainTab, setMainTab] = useState<'pos' | 'corte'>('pos');
  const [data, setData] = useState<any>({
    pendingAppointments: [],
    pendingSpaExtras: [],
    products: [],
    services: [],
    customers: [],
    recentSales: [],
  });
  const [mode, setMode] = useState<'appointment' | 'direct'>('appointment');
  const [selectedAptId, setSelectedAptId] = useState<number | null>(null);
  const [cartProducts, setCartProducts] = useState<{ product_id: number; quantity: number }[]>([]);
  const [discountDollars, setDiscountDollars] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'cash' | 'transfer'>('cash');
  const [useSplitPay, setUseSplitPay] = useState(false);
  const [secondaryMethod, setSecondaryMethod] = useState<'card' | 'cash' | 'transfer'>('transfer');
  const [secondaryDollars, setSecondaryDollars] = useState('0');

  // Corte de caja & date range report
  const [fromDate, setFromDate] = useState(todayStr);
  const [toDate, setToDate] = useState(todayStr);
  const [corte, setCorte] = useState<any>(null);
  const [corteTab, setCorteTab] = useState<'sales' | 'expenses' | 'incomes' | 'withdrawals' | 'payouts'>('sales');
  const [saleDetail, setSaleDetail] = useState<any>(null);

  const [movModal, setMovModal] = useState<null | 'opening_base' | 'expense' | 'income' | 'withdrawal' | 'closing'>(null);
  const [movForm, setMovForm] = useState({ amount_dollars: '', payment_method: 'cash', concept: '', notes: '' });

  const loadPos = useCallback(async () => {
    try {
      const res = await api('/pos');
      setData(res);
      setSelectedAptId((prev) => prev ?? res.pendingAppointments?.[0]?.id ?? null);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [currentBranch?.id, impersonating.agency_id]);

  const loadCorte = useCallback(async () => {
    try {
      const res = await api(`/pos/corte?from=${fromDate}&to=${toDate}`);
      setCorte(res);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [fromDate, toDate, currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void loadPos();
    void loadCorte();
    const onRealtime = () => {
      void loadPos();
      void loadCorte();
    };
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [loadPos, loadCorte]);

  const selectedApt = data.pendingAppointments.find((a: any) => a.id === selectedAptId) ?? null;
  const serviceCents = mode === 'appointment' && selectedApt ? selectedApt.service.price_cents : 0;
  const productsCents = cartProducts.reduce((acc, row) => {
    const p = data.products.find((x: any) => x.id === row.product_id);
    return acc + (p ? p.price_cents * row.quantity : 0);
  }, 0);
  const discountCents = Math.max(0, Math.round((parseFloat(discountDollars || '0') || 0) * 100));
  const totalCents = Math.max(0, serviceCents + productsCents - discountCents);
  const depositCents = mode === 'appointment' && selectedApt ? Math.min(selectedApt.deposit_cents || 0, totalCents) : 0;
  const balanceToCollectCents = Math.max(0, totalCents - depositCents);
  const secondaryCents = useSplitPay ? Math.min(balanceToCollectCents, Math.max(0, Math.round((parseFloat(secondaryDollars || '0') || 0) * 100))) : 0;

  const handleCheckout = async () => {
    try {
      const res = await api<{ message: string }>('/pos/checkout', {
        method: 'POST',
        body: {
          appointment_id: mode === 'appointment' ? selectedApt?.id : null,
          payment_method: paymentMethod,
          secondary_payment_method: useSplitPay && secondaryCents > 0 ? secondaryMethod : null,
          secondary_amount_cents: useSplitPay ? secondaryCents : 0,
          discount_cents: discountCents,
          products: cartProducts,
        },
      });
      toast.success(res.message);
      setCartProducts([]);
      setDiscountDollars('0');
      setUseSplitPay(false);
      setSecondaryDollars('0');
      await Promise.all([loadPos(), loadCorte()]);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movModal) return;
    const amountCents = Math.round((parseFloat(movForm.amount_dollars || '0') || 0) * 100);
    if (amountCents <= 0) {
      toast.error('Ingresa un monto mayor a 0');
      return;
    }
    try {
      const res = await api<{ message: string }>('/pos/movements', {
        method: 'POST',
        body: {
          type: movModal,
          payment_method: movForm.payment_method,
          amount_cents: amountCents,
          concept: movForm.concept || movModalLabel(movModal),
          notes: movForm.notes,
        },
      });
      toast.success(res.message);
      setMovModal(null);
      setMovForm({ amount_dollars: '', payment_method: 'cash', concept: '', notes: '' });
      await loadCorte();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const movModalLabel = (t: string | null) => {
    switch (t) {
      case 'opening_base':
        return 'Dinero base de apertura';
      case 'expense':
        return 'Registrar gasto';
      case 'income':
        return 'Ingreso a caja';
      case 'withdrawal':
        return 'Salida / Retiro de dinero';
      case 'closing':
        return 'Entrega / Corte de caja';
      default:
        return 'Movimiento';
    }
  };

  const comp = corte?.composition || {};
  const gross = Math.max(1, comp.total_gross_cents || 0);
  const pctOf = (v: number) => Math.round(((v || 0) / gross) * 100);

  return (
    <div className="space-y-5">
      {/* Top Header + Main Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
            Caja, Cobros y Corte Diario
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Cola en orden FIFO, abonos en cita, métodos mixtos y reporte de corte por fechas.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl gap-1 self-start border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <button
            type="button"
            onClick={() => setMainTab('pos')}
            className="px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
            style={mainTab === 'pos' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
          >
            Cobrar en Caja
          </button>
          <button
            type="button"
            onClick={() => {
              setMainTab('corte');
              void loadCorte();
            }}
            className="px-4 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
            style={mainTab === 'corte' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
          >
            Corte de Caja y Reporte
          </button>
        </div>
      </div>

      {mainTab === 'pos' ? (
        <div className="space-y-5">
          <div className="inline-flex p-1 rounded-xl gap-1 border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
            <button
              type="button"
              onClick={() => setMode('appointment')}
              className="px-3.5 py-1.5 text-[12px] font-semibold rounded-lg cursor-pointer"
              style={mode === 'appointment' ? { backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' } : { color: 'var(--theme-text-muted)' }}
            >
              Cobrar cita ({data.pendingAppointments.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('direct')}
              className="px-3.5 py-1.5 text-[12px] font-semibold rounded-lg cursor-pointer"
              style={mode === 'direct' ? { backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-primary-deep)' } : { color: 'var(--theme-text-muted)' }}
            >
              Venta directa
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-4">
              {mode === 'appointment' && (
                <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                  <h2 className="text-[14px] font-bold">Citas listas para cobro (orden de llegada)</h2>
                  {data.pendingAppointments.length === 0 ? (
                    <p className="text-[12px] py-4 text-center" style={{ color: 'var(--theme-text-muted)' }}>
                      No hay citas pendientes de cobro en esta sucursal.
                    </p>
                  ) : (
                    data.pendingAppointments.map((apt: any, idx: number) => (
                      <button
                        key={apt.id}
                        type="button"
                        onClick={() => setSelectedAptId(apt.id)}
                        className="w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selectedAptId === apt.id ? 'var(--theme-surface-soft)' : 'var(--theme-surface)',
                          borderColor: selectedAptId === apt.id ? 'var(--theme-primary)' : 'var(--theme-border)',
                        }}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--theme-primary-light)', color: 'var(--theme-primary-deep)' }}>
                            #{idx + 1}
                          </span>
                          <span
                            title={apt.source === 'public_booking' ? 'Reserva desde Portal Web' : 'Registrada en Recepción / Caja'}
                            className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0"
                            style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}
                          >
                            {apt.source === 'public_booking' ? <Globe className="w-3 h-3" /> : <Store className="w-3 h-3" />}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold truncate">{apt.customer.first_name} {apt.customer.last_name}</div>
                            <div className="text-[12px] truncate" style={{ color: 'var(--theme-text-muted)' }}>
                              {apt.service.name} · {apt.professional.name}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold tabular-nums text-[14px]">{formatMoney(apt.service.price_cents)}</div>
                          {(apt.deposit_cents ?? 0) > 0 && (
                            <div className="text-[10px] font-semibold text-emerald-700">
                              Abono: {formatMoney(apt.deposit_cents)}
                            </div>
                          )}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {(data.pendingSpaExtras || []).length > 0 && (
                <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                  <h2 className="text-[14px] font-bold">Extras de sesiones Spa por cobrar</h2>
                  {data.pendingSpaExtras.map((ses: any) => {
                    const extrasTotal = (ses.extra_items || []).reduce((sum: number, it: any) => sum + (it.unit_price_cents || 0) * (it.quantity || 1), 0);
                    return (
                      <div key={ses.id} className="p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                        <div className="space-y-0.5">
                          <div className="text-[13px] font-bold">
                            {ses.customer?.first_name} {ses.customer?.last_name} · Sesión #{ses.session_number}
                          </div>
                          <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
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
                              await loadPos();
                            }}
                            className="h-8 px-3 rounded-lg text-white text-[11px] font-semibold cursor-pointer"
                            style={{ backgroundColor: 'var(--theme-primary-dark)' }}
                          >
                            Cobrar extra
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="rounded-2xl border p-4 space-y-2.5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                <h2 className="text-[14px] font-bold">Productos adicionales</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {data.products.map((prod: any) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() =>
                        setCartProducts((prev) => {
                          const ex = prev.find((x) => x.product_id === prod.id);
                          return ex ? prev.map((x) => (x.product_id === prod.id ? { ...x, quantity: x.quantity + 1 } : x)) : [...prev, { product_id: prod.id, quantity: 1 }];
                        })
                      }
                      className="p-2.5 rounded-xl border flex justify-between items-center text-left cursor-pointer"
                      style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                    >
                      <div>
                        <div className="text-[13px] font-medium">{prod.name}</div>
                        <div className="text-[11px] tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>{formatMoney(prod.price_cents)}</div>
                      </div>
                      <Plus className="w-4 h-4" style={{ color: 'var(--theme-primary-dark)' }} />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ticket Checkout Panel */}
            <div className="lg:col-span-5 rounded-2xl border p-5 space-y-4 h-fit" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
              <h2 className="text-[16px] font-bold">Ticket de cobro</h2>
              <div className="space-y-2 text-[13px] border-b pb-3" style={{ borderColor: 'var(--theme-border)' }}>
                {mode === 'appointment' && selectedApt && (
                  <div className="flex justify-between">
                    <span>{selectedApt.service.name}</span>
                    <span className="font-semibold tabular-nums">{formatMoney(selectedApt.service.price_cents)}</span>
                  </div>
                )}
                {cartProducts.map((row) => {
                  const p = data.products.find((x: any) => x.id === row.product_id);
                  if (!p) return null;
                  return (
                    <div key={row.product_id} className="flex justify-between items-center">
                      <span>{p.name} × {row.quantity}</span>
                      <div className="flex items-center gap-2">
                        <span className="tabular-nums font-semibold">{formatMoney(p.price_cents * row.quantity)}</span>
                        <button type="button" onClick={() => setCartProducts((prev) => prev.filter((x) => x.product_id !== row.product_id))} className="text-[#c4242a] cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {depositCents > 0 && (
                <div className="rounded-xl p-2.5 text-[12px] flex justify-between items-center bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <span>Abono previo en cita ({selectedApt?.deposit_method === 'cash' ? 'Efectivo' : 'Transferencia'})</span>
                  <span className="font-bold tabular-nums">- {formatMoney(depositCents)}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>Descuento ($)</label>
                  <input type="number" min="0" step="0.01" value={discountDollars} onChange={(e) => setDiscountDollars(e.target.value)} className="w-full h-9 px-2.5 rounded-lg border text-[13px]" />
                </div>
                <div>
                  <label className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>Método principal</label>
                  <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)} className="w-full h-9 px-2 rounded-lg border text-[13px]">
                    <option value="cash">Efectivo</option>
                    <option value="transfer">Transferencia</option>
                    <option value="card">Tarjeta</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px]">
                <input type="checkbox" checked={useSplitPay} onChange={(e) => setUseSplitPay(e.target.checked)} />
                Dividir pago (ej. parte en Efectivo y parte Transferencia)
              </label>

              {useSplitPay && (
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                  <select value={secondaryMethod} onChange={(e) => setSecondaryMethod(e.target.value as any)} className="h-9 px-2 rounded-lg border text-[12px] bg-white">
                    <option value="transfer">Transferencia</option>
                    <option value="cash">Efectivo</option>
                    <option value="card">Tarjeta</option>
                  </select>
                  <input type="number" min="0" step="0.01" placeholder="Monto 2° método ($)" value={secondaryDollars} onChange={(e) => setSecondaryDollars(e.target.value)} className="h-9 px-2.5 rounded-lg border text-[12px] bg-white tabular-nums" />
                </div>
              )}

              <div className="space-y-1 pt-2 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                <div className="flex justify-between text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                  <span>Total venta</span>
                  <span className="tabular-nums">{formatMoney(totalCents)}</span>
                </div>
                <div className="flex justify-between text-[18px] font-bold">
                  <span>Saldo a cobrar</span>
                  <span className="tabular-nums" style={{ color: 'var(--theme-primary-deep)' }}>{formatMoney(balanceToCollectCents)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={totalCents === 0 && depositCents === 0}
                onClick={handleCheckout}
                className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer disabled:opacity-40"
                style={{ backgroundColor: 'var(--theme-primary-dark)' }}
              >
                Cobrar y acreditar comisiones
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: CORTE DE CAJA DIARIO & REPORTE POR FECHAS */
        <div className="space-y-5">
          {/* Quick Actions + Date Range Filter */}
          <div className="rounded-2xl border p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { setMovForm({ amount_dollars: '', payment_method: 'cash', concept: 'Base de apertura', notes: '' }); setMovModal('opening_base'); }} className="h-8 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
                <DollarSign className="w-3.5 h-3.5" /> Dinero base
              </button>
              <button type="button" onClick={() => { setMovForm({ amount_dollars: '', payment_method: 'cash', concept: '', notes: '' }); setMovModal('expense'); }} className="h-8 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" /> Registrar gasto
              </button>
              <button type="button" onClick={() => { setMovForm({ amount_dollars: '', payment_method: 'cash', concept: '', notes: '' }); setMovModal('income'); }} className="h-8 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-600" /> Ingreso a caja
              </button>
              <button type="button" onClick={() => { setMovForm({ amount_dollars: '', payment_method: 'cash', concept: '', notes: '' }); setMovModal('withdrawal'); }} className="h-8 px-3 rounded-full border text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}>
                <Wallet className="w-3.5 h-3.5" /> Retiro de dinero
              </button>
              <button type="button" onClick={() => { setMovForm({ amount_dollars: String(((corte?.cash_box?.total_in_cash_cents || 0) / 100).toFixed(2)), payment_method: 'cash', concept: 'Entrega / Corte de caja diario', notes: '' }); setMovModal('closing'); }} className="h-8 px-3.5 rounded-full text-[12px] font-semibold text-white inline-flex items-center gap-1 cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
                <Receipt className="w-3.5 h-3.5" /> Realizar corte
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-[12px]">
                <Calendar className="w-3.5 h-3.5" style={{ color: 'var(--theme-text-muted)' }} />
                <span>Desde:</span>
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="h-8 px-2.5 rounded-lg border text-[12px] tabular-nums" />
              </div>
              <div className="flex items-center gap-1.5 text-[12px]">
                <span>Hasta:</span>
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="h-8 px-2.5 rounded-lg border text-[12px] tabular-nums" />
              </div>
            </div>
          </div>

          {corte && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* LEFT SUMMARY PANEL */}
              <aside className="lg:col-span-4 rounded-2xl border p-5 space-y-5" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                <div>
                  <div className="text-[12px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Total en caja (Efectivo)</div>
                  <div className="text-[32px] font-extrabold tracking-tight tabular-nums" style={{ color: 'var(--theme-primary-deep)' }}>
                    {formatMoney(corte.cash_box?.total_in_cash_cents || 0)}
                  </div>
                </div>

                {/* Composición de ingresos */}
                <div className="space-y-2.5 pt-3 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                  <div className="flex justify-between text-[13px] font-bold">
                    <span>Composición de cobros</span>
                    <span className="tabular-nums">{formatMoney(comp.total_gross_cents || 0)}</span>
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden flex bg-[#f3f4f6]">
                    <div style={{ width: `${pctOf(comp.deposit_transfer_cents)}%`, backgroundColor: '#0f766e' }} />
                    <div style={{ width: `${pctOf(comp.deposit_cash_cents)}%`, backgroundColor: '#2563eb' }} />
                    <div style={{ width: `${pctOf(comp.cash_cents)}%`, backgroundColor: '#16a34a' }} />
                    <div style={{ width: `${pctOf(comp.transfer_cents)}%`, backgroundColor: '#d86b95' }} />
                    <div style={{ width: `${pctOf(comp.card_cents)}%`, backgroundColor: '#7c3aed' }} />
                  </div>
                  <div className="space-y-1 text-[12px]">
                    <div className="flex justify-between"><span>● Abono cita · Transferencia ({pctOf(comp.deposit_transfer_cents)}%)</span><span className="font-semibold tabular-nums">{formatMoney(comp.deposit_transfer_cents || 0)}</span></div>
                    <div className="flex justify-between"><span>● Abono cita · Efectivo ({pctOf(comp.deposit_cash_cents)}%)</span><span className="font-semibold tabular-nums">{formatMoney(comp.deposit_cash_cents || 0)}</span></div>
                    <div className="flex justify-between"><span>● Efectivo en caja ({pctOf(comp.cash_cents)}%)</span><span className="font-semibold tabular-nums">{formatMoney(comp.cash_cents || 0)}</span></div>
                    <div className="flex justify-between"><span>● Transferencia bancaria ({pctOf(comp.transfer_cents)}%)</span><span className="font-semibold tabular-nums">{formatMoney(comp.transfer_cents || 0)}</span></div>
                    <div className="flex justify-between"><span>● Tarjeta ({pctOf(comp.card_cents)}%)</span><span className="font-semibold tabular-nums">{formatMoney(comp.card_cents || 0)}</span></div>
                  </div>
                </div>

                {/* Ventas y Cantidades */}
                <div className="space-y-1.5 pt-3 border-t text-[12px]" style={{ borderColor: 'var(--theme-border)' }}>
                  <div className="font-bold text-[13px] mb-1">Ventas y Cantidades</div>
                  <div className="flex justify-between"><span>Facturado en servicios ({corte.breakdown?.services_count || 0})</span><span className="font-semibold tabular-nums">{formatMoney(corte.breakdown?.services_revenue_cents || 0)}</span></div>
                  <div className="flex justify-between"><span>Facturado en productos ({corte.breakdown?.products_count || 0})</span><span className="font-semibold tabular-nums">{formatMoney(corte.breakdown?.products_revenue_cents || 0)}</span></div>
                </div>

                {/* Cálculo de caja */}
                <div className="space-y-1.5 pt-3 border-t text-[12px]" style={{ borderColor: 'var(--theme-border)' }}>
                  <div className="font-bold text-[13px] mb-1">Cálculo de caja</div>
                  <div className="flex justify-between"><span>Dinero base</span><span className="tabular-nums">{formatMoney(corte.cash_box?.opening_base_cents || 0)}</span></div>
                  <div className="flex justify-between text-emerald-700"><span>+ Ventas y abonos en efectivo</span><span className="tabular-nums">{formatMoney(corte.cash_box?.cash_sales_cents || 0)}</span></div>
                  <div className="flex justify-between text-emerald-700"><span>+ Otros ingresos en efectivo</span><span className="tabular-nums">{formatMoney(corte.cash_box?.other_income_cash_cents || 0)}</span></div>
                  <div className="flex justify-between text-rose-700"><span>- Retiros de dinero</span><span className="tabular-nums">{formatMoney(corte.cash_box?.withdrawals_cents || 0)}</span></div>
                  <div className="flex justify-between text-rose-700"><span>- Gastos</span><span className="tabular-nums">{formatMoney(corte.cash_box?.expenses_cents || 0)}</span></div>
                  <div className="flex justify-between text-rose-700"><span>- Pago a colaboradores</span><span className="tabular-nums">{formatMoney(corte.cash_box?.payouts_cents || 0)}</span></div>
                  <div className="flex justify-between font-bold text-[14px] pt-2 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                    <span>Total en caja</span>
                    <span className="tabular-nums">{formatMoney(corte.cash_box?.total_in_cash_cents || 0)}</span>
                  </div>
                </div>
              </aside>

              {/* RIGHT MOVEMENTS & SALES LIST */}
              <section className="lg:col-span-8 rounded-2xl border p-4 md:p-5 space-y-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b" style={{ borderColor: 'var(--theme-border)' }}>
                  {[
                    { id: 'sales', label: `Ventas (${(corte.sales || []).length})` },
                    { id: 'expenses', label: `Gastos (${(corte.movements || []).filter((m: any) => m.type === 'expense').length})` },
                    { id: 'incomes', label: `Ingresos (${(corte.movements || []).filter((m: any) => m.type === 'income' || m.type === 'opening_base').length})` },
                    { id: 'withdrawals', label: `Retiros (${(corte.movements || []).filter((m: any) => m.type === 'withdrawal' || m.type === 'closing').length})` },
                    { id: 'payouts', label: `Comisiones pagadas (${(corte.payouts || []).length})` },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setCorteTab(t.id as any)}
                      className="px-3 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer"
                      style={corteTab === t.id ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { backgroundColor: 'var(--theme-surface-soft)', color: 'var(--theme-text-muted)' }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {corteTab === 'sales' && (
                  <div className="space-y-2.5">
                    {(corte.sales || []).length === 0 ? (
                      <p className="text-[13px] py-8 text-center" style={{ color: 'var(--theme-text-muted)' }}>Sin ventas en este rango de fechas.</p>
                    ) : (
                      corte.sales.map((s: any) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSaleDetail(s)}
                          className="w-full text-left rounded-xl border p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:shadow-xs transition-shadow"
                          style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}
                        >
                          <div className="min-w-0">
                            <div className="text-[14px] font-bold truncate">
                              {s.customer ? `${s.customer.first_name} ${s.customer.last_name}` : 'Venta directa'} · Ticket #{s.id}
                            </div>
                            <div className="text-[12px] truncate" style={{ color: 'var(--theme-text-muted)' }}>
                              {(s.items || []).map((i: any) => i.item_name).join(', ')} · {PAYMENT_LABELS[s.payment_method] || s.payment_method}
                              {(s.deposit_applied_cents ?? 0) > 0 ? ` · Abono ${formatMoney(s.deposit_applied_cents)}` : ''}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[15px] font-bold tabular-nums">{formatMoney(s.total_cents)}</div>
                            <div className="text-[11px]" style={{ color: 'var(--theme-primary-dark)' }}>Ver detalle →</div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {corteTab !== 'sales' && corteTab !== 'payouts' && (
                  <div className="space-y-2.5">
                    {(corte.movements || [])
                      .filter((m: any) =>
                        corteTab === 'expenses'
                          ? m.type === 'expense'
                          : corteTab === 'incomes'
                            ? m.type === 'income' || m.type === 'opening_base'
                            : m.type === 'withdrawal' || m.type === 'closing'
                      )
                      .map((m: any) => (
                        <div key={m.id} className="rounded-xl border p-3.5 flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                          <div>
                            <div className="text-[14px] font-semibold">{m.concept}</div>
                            <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                              {new Date(m.occurred_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })} · {PAYMENT_LABELS[m.payment_method] || m.payment_method} · {m.user?.name || ''}
                            </div>
                          </div>
                          <span className="text-[15px] font-bold tabular-nums">{formatMoney(m.amount_cents)}</span>
                        </div>
                      ))}
                  </div>
                )}

                {corteTab === 'payouts' && (
                  <div className="space-y-2.5">
                    {(corte.payouts || []).map((p: any) => (
                      <div key={p.id} className="rounded-xl border p-3.5 flex items-center justify-between gap-3" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                        <div>
                          <div className="text-[14px] font-semibold">{p.user?.name || 'Colaborador'}</div>
                          <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>Liquidación de comisiones</div>
                        </div>
                        <span className="text-[15px] font-bold tabular-nums">{formatMoney(p.amount_cents)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* Cash Movement Modal */}
      <BottomSheet open={Boolean(movModal)} onClose={() => setMovModal(null)} title={movModalLabel(movModal)}>
        <form onSubmit={handleSaveMovement} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Monto ($)</label>
              <input type="number" required min="0.01" step="0.01" value={movForm.amount_dollars} onChange={(e) => setMovForm({ ...movForm, amount_dollars: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[14px] font-bold tabular-nums" />
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Método</label>
              <select value={movForm.payment_method} onChange={(e) => setMovForm({ ...movForm, payment_method: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
                <option value="cash">Efectivo</option>
                <option value="transfer">Transferencia</option>
                <option value="card">Tarjeta</option>
              </select>
            </div>
          </div>
          <input type="text" required placeholder="Concepto *" value={movForm.concept} onChange={(e) => setMovForm({ ...movForm, concept: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
          <textarea rows={2} placeholder="Notas (opcional)" value={movForm.notes} onChange={(e) => setMovForm({ ...movForm, notes: e.target.value })} className="w-full p-3 rounded-xl border text-[13px]" />
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Guardar movimiento
          </button>
        </form>
      </BottomSheet>

      {/* Sale Ticket Detail Drawer */}
      <BottomSheet
        open={Boolean(saleDetail)}
        onClose={() => setSaleDetail(null)}
        title={saleDetail ? `Ticket #${saleDetail.id}` : 'Detalle de venta'}
        subtitle={saleDetail?.customer ? `${saleDetail.customer.first_name} ${saleDetail.customer.last_name}` : 'Venta directa'}
      >
        {saleDetail && (
          <div className="space-y-4">
            <div className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
              <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                {new Date(saleDetail.paid_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}
              </div>
              <div className="text-[24px] font-extrabold tabular-nums" style={{ color: 'var(--theme-primary-deep)' }}>
                {formatMoney(saleDetail.total_cents)}
              </div>
            </div>

            <div className="space-y-1.5 text-[13px]">
              <div className="font-bold">Ítems cobrados</div>
              {(saleDetail.items || []).map((it: any) => (
                <div key={it.id} className="flex justify-between py-1 border-b" style={{ borderColor: 'var(--theme-border)' }}>
                  <span>{it.item_name} × {it.quantity} {it.professional?.name ? `(${it.professional.name})` : ''}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(it.net_total_cents)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 text-[13px]">
              <div className="font-bold">Resumen de venta</div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--theme-text-muted)' }}>Valor neto</span>
                <span className="tabular-nums">{formatMoney(Math.max(0, (saleDetail.total_cents || 0) - (saleDetail.tax_cents || 0)))}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--theme-text-muted)' }}>Impuestos</span>
                <span className="tabular-nums">{formatMoney(saleDetail.tax_cents || 0)}</span>
              </div>
              <div className="flex justify-between font-bold pt-1 border-t" style={{ borderColor: 'var(--theme-border)' }}>
                <span>Total</span>
                <span className="tabular-nums">{formatMoney(saleDetail.total_cents || 0)}</span>
              </div>
            </div>

            <div className="space-y-1.5 text-[13px]">
              <div className="font-bold">Métodos de pago</div>
              {(saleDetail.deposit_applied_cents ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>Abono en cita ({saleDetail.deposit_method === 'cash' ? 'Efectivo' : 'Transferencia'})</span>
                  <span className="font-semibold tabular-nums">{formatMoney(saleDetail.deposit_applied_cents)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>{PAYMENT_LABELS[saleDetail.payment_method] || saleDetail.payment_method}</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(Math.max(0, (saleDetail.total_cents || 0) - (saleDetail.deposit_applied_cents || 0) - (saleDetail.secondary_amount_cents || 0)))}
                </span>
              </div>
              {(saleDetail.secondary_amount_cents ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>{PAYMENT_LABELS[saleDetail.secondary_payment_method] || saleDetail.secondary_payment_method}</span>
                  <span className="font-semibold tabular-nums">{formatMoney(saleDetail.secondary_amount_cents)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
