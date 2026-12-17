import { ArrowDownToLine, CheckCircle2, CreditCard, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function WalletPage() {
  const { impersonating } = useAuth();
  const [selectedUserId, setSelectedUserId] = useState<number>(0);
  const [data, setData] = useState<any>({ collaborators: [], summary: { pending_cents: 0, available_cents: 0, requested_cents: 0, settled_cents: 0 }, ledger: [], payoutRequests: [], canApprove: false });
  const [credits, setCredits] = useState<any[]>([]);
  const [requestOpen, setRequestOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  const [amountDollars, setAmountDollars] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'transfer' | 'cash'>('transfer');
  const [creditForm, setCreditForm] = useState({ kind: 'consumption_credit', amount_dollars: '30', notes: '' });

  const load = useCallback(async () => {
    try {
      const query = selectedUserId ? `?user_id=${selectedUserId}` : '';
      const [walletRes, creditsRes] = await Promise.all([api<any>(`/wallet${query}`), api<any>('/staff-credits')]);
      setData(walletRes);
      setCredits(creditsRes.credits || []);
      if (!selectedUserId && walletRes.selectedUserId) setSelectedUserId(walletRes.selectedUserId);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [selectedUserId, impersonating.agency_id]);

  useEffect(() => {
    void load();
    const onRealtime = () => void load();
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [load]);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/wallet/request', {
        method: 'POST',
        body: { amount_cents: Math.round((parseFloat(amountDollars || '0') || 0) * 100), payment_method: paymentMethod },
      });
      toast.success(res.message);
      setRequestOpen(false);
      setAmountDollars('');
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const settle = async (id: number) => {
    try {
      const res = await api<{ message: string }>(`/wallet/${id}/settle`, { method: 'POST' });
      toast.success(res.message);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const createCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/staff-credits', {
        method: 'POST',
        body: {
          user_id: selectedUserId,
          kind: creditForm.kind,
          amount_cents: Math.round((parseFloat(creditForm.amount_dollars || '0') || 0) * 100),
          notes: creditForm.notes,
        },
      });
      toast.success(res.message);
      setCreditOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const payCredit = async (credit: any) => {
    const remaining = credit.amount_cents - credit.paid_cents;
    if (remaining <= 0) return;
    try {
      const res = await api<{ message: string }>(`/staff-credits/${credit.id}/pay`, {
        method: 'POST',
        body: { amount_cents: remaining },
      });
      toast.success(res.message);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Wallet de colaborador</h1>
          <p className="text-[13px] text-[#5f6672]">Comisiones, liquidaciones, créditos de consumo y préstamos (separados de tu saldo).</p>
        </div>
        <div className="flex items-center gap-2">
          {data.collaborators.length > 1 && (
            <select value={selectedUserId} onChange={(e) => setSelectedUserId(Number(e.target.value))} className="h-9 px-3 rounded-lg border border-[#e5e7eb] bg-white text-[13px]">
              {data.collaborators.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <button onClick={() => setRequestOpen(true)} disabled={data.summary.available_cents <= 0} className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40">
            <ArrowDownToLine className="w-4 h-4" /> Solicitar retiro
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Disponible</div><div className="text-[22px] font-bold text-[#247b50] tabular-nums">{formatMoney(data.summary.available_cents)}</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Pendiente de cobro</div><div className="text-[22px] font-bold text-[#92400e] tabular-nums">{formatMoney(data.summary.pending_cents)}</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Solicitado</div><div className="text-[22px] font-bold tabular-nums">{formatMoney(data.summary.requested_cents)}</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Liquidado</div><div className="text-[22px] font-bold text-[#5f6672] tabular-nums">{formatMoney(data.summary.settled_cents)}</div></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
          <h2 className="text-[15px] font-semibold">Solicitudes de retiro</h2>
          {data.payoutRequests.map((req: any) => (
            <div key={req.id} className="py-2.5 border-b border-[#f2f2f2] flex items-center justify-between text-[13px]">
              <div>
                <div className="font-semibold">{req.user?.name} · {formatMoney(req.amount_cents)}</div>
                <div className="text-[11px] text-[#5f6672]">{req.payment_method}</div>
              </div>
              {req.status === 'settled' ? (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#14532d]">Liquidada</span>
              ) : data.canApprove ? (
                <button onClick={() => void settle(req.id)} className="h-8 px-3 rounded-lg bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Aprobar y pagar
                </button>
              ) : (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fffbeb] text-[#92400e]">Solicitada</span>
              )}
            </div>
          ))}
        </div>

        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-2">
          <h2 className="text-[15px] font-semibold">Movimientos</h2>
          {data.ledger.map((row: any) => (
            <div key={row.id} className="py-2 border-b border-[#f2f2f2] flex justify-between text-[13px]">
              <span className="truncate">{row.description}</span>
              <span className={`font-semibold tabular-nums ${row.amount_cents >= 0 ? 'text-[#247b50]' : 'text-[#c4242a]'}`}>
                {row.amount_cents >= 0 ? '+' : ''}{formatMoney(row.amount_cents)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Créditos de consumo y préstamos monetarios (no descuentan wallet) */}
      <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-[#b8336a]" /> Créditos de consumo y préstamos
            </h2>
            <p className="text-[12px] text-[#5f6672]">No descuentan automáticamente de tus comisiones; se recuperan manualmente en caja.</p>
          </div>
          {data.canApprove && (
            <button onClick={() => setCreditOpen(true)} className="h-8 px-3 rounded-lg border border-[#e5e7eb] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Registrar
            </button>
          )}
        </div>
        {credits.length === 0 ? (
          <p className="text-[13px] text-[#5f6672]">Sin créditos o préstamos activos.</p>
        ) : (
          <div className="divide-y divide-[#f2f2f2]">
            {credits.map((c) => {
              const balance = c.amount_cents - c.paid_cents;
              return (
                <div key={c.id} className="py-2.5 flex items-center justify-between gap-3 text-[13px]">
                  <div>
                    <div className="font-semibold">
                      {c.user?.name} · {c.kind === 'consumption_credit' ? 'Crédito de consumo' : 'Préstamo monetario'}
                    </div>
                    <div className="text-[11px] text-[#5f6672]">
                      {c.notes || '—'} · Pagado {formatMoney(c.paid_cents)} de {formatMoney(c.amount_cents)}
                    </div>
                  </div>
                  {c.status === 'settled' ? (
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#dcfce7] text-[#14532d]">Saldado</span>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-[12px] font-semibold text-[#c4242a] tabular-nums">Saldo: {formatMoney(balance)}</span>
                      {data.canApprove && (
                        <button onClick={() => void payCredit(c)} className="h-7 px-2.5 rounded-md bg-[#111827] text-white text-[11px] font-semibold cursor-pointer">
                          Liquidar
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <BottomSheet open={requestOpen} onClose={() => setRequestOpen(false)} title="Solicitar retiro">
        <form onSubmit={submitRequest} className="space-y-3">
          <input type="number" min="1" step="0.01" required value={amountDollars} onChange={(e) => setAmountDollars(e.target.value)} placeholder="Monto ($)" className="w-full h-11 px-3 rounded-lg border border-[#d1d5db] text-[15px]" />
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)} className="w-full h-11 px-3 rounded-lg border border-[#d1d5db] bg-white text-[14px]">
            <option value="transfer">Transferencia</option>
            <option value="cash">Efectivo</option>
          </select>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Enviar solicitud</button>
        </form>
      </BottomSheet>

      <BottomSheet open={creditOpen} onClose={() => setCreditOpen(false)} title="Nuevo crédito o préstamo">
        <form onSubmit={createCredit} className="space-y-3">
          <select value={creditForm.kind} onChange={(e) => setCreditForm({ ...creditForm, kind: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] bg-white text-[14px]">
            <option value="consumption_credit">Crédito interno de consumo</option>
            <option value="monetary_loan">Préstamo / anticipo monetario</option>
          </select>
          <input type="number" min="1" step="0.01" required value={creditForm.amount_dollars} onChange={(e) => setCreditForm({ ...creditForm, amount_dollars: e.target.value })} placeholder="Monto ($)" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="text" value={creditForm.notes} onChange={(e) => setCreditForm({ ...creditForm, notes: e.target.value })} placeholder="Motivo / detalle" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar</button>
        </form>
      </BottomSheet>
    </div>
  );
}
