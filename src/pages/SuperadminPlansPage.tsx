import { Check, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function SuperadminPlansPage() {
  const [data, setData] = useState<any>({ plans: [], agencies: [] });
  const [newPlanOpen, setNewPlanOpen] = useState(false);
  const [editSubTarget, setEditSubTarget] = useState<any>(null);
  const [subPlanId, setSubPlanId] = useState(0);
  const [subStatus, setSubStatus] = useState('active');
  const [planForm, setPlanForm] = useState({ name: '', price_dollars: '59', billing_cycle: 'monthly', max_branches: 3, max_professionals: 10, features_text: 'Agenda diaria\nPortal web\nCaja y comisiones' });

  const load = useCallback(async () => {
    try {
      setData(await api('/superadmin/plans'));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/superadmin/plans', {
        method: 'POST',
        body: { ...planForm, price_cents: Math.round((parseFloat(planForm.price_dollars) || 0) * 100) },
      });
      toast.success(res.message);
      setNewPlanOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveSub = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>(`/superadmin/subscriptions/${editSubTarget.id}`, {
        method: 'POST',
        body: { plan_id: subPlanId, status: subStatus },
      });
      toast.success(res.message);
      setEditSubTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Planes y Suscripciones</h1>
          <p className="text-[13px] text-[#5f6672]">Configura planes y asigna suscripciones por agencia.</p>
        </div>
        <button onClick={() => setNewPlanOpen(true)} className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start">
          <Plus className="w-4 h-4" /> Crear plan
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.plans.map((plan: any) => (
          <div key={plan.id} className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold">{plan.name}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fdf2f7] text-[#6b1d3e]">{plan.max_branches} suc</span>
            </div>
            <div className="text-[24px] font-bold tabular-nums">{formatMoney(plan.price_cents)}</div>
            <ul className="space-y-1 text-[12px] text-[#5f6672]">
              {(plan.features || []).map((f: string, i: number) => (
                <li key={i} className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-[#b8336a]" /> {f}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="bg-white border border-[#e5e7eb] rounded-xl divide-y divide-[#f2f2f2]">
        <div className="px-4 py-3 font-semibold text-[15px]">Suscripciones por agencia</div>
        {data.agencies.map((a: any) => (
          <div key={a.id} className="px-4 py-3.5 flex items-center justify-between text-[13px]">
            <div>
              <div className="font-semibold">{a.name}</div>
              <div className="text-[12px] text-[#5f6672]">Plan: {a.active_subscription?.plan?.name || 'Ninguno'}</div>
            </div>
            <button onClick={() => { setEditSubTarget(a); setSubPlanId(a.active_subscription?.plan_id || data.plans[0]?.id || 0); setSubStatus(a.active_subscription?.status || 'active'); }} className="h-8 px-3 rounded-lg border border-[#e5e7eb] text-[12px] font-medium cursor-pointer">
              Cambiar plan
            </button>
          </div>
        ))}
      </div>

      <BottomSheet open={newPlanOpen} onClose={() => setNewPlanOpen(false)} title="Nuevo plan">
        <form onSubmit={createPlan} className="space-y-3">
          <input type="text" required placeholder="Nombre" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="number" required placeholder="Precio ($)" value={planForm.price_dollars} onChange={(e) => setPlanForm({ ...planForm, price_dollars: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <textarea rows={3} value={planForm.features_text} onChange={(e) => setPlanForm({ ...planForm, features_text: e.target.value })} className="w-full p-2.5 rounded-lg border border-[#d1d5db] text-[13px]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar plan</button>
        </form>
      </BottomSheet>

      <BottomSheet open={Boolean(editSubTarget)} onClose={() => setEditSubTarget(null)} title="Cambiar suscripción" subtitle={editSubTarget?.name}>
        <form onSubmit={saveSub} className="space-y-3">
          <select value={subPlanId} onChange={(e) => setSubPlanId(Number(e.target.value))} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
            {data.plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.price_cents)})</option>)}
          </select>
          <select value={subStatus} onChange={(e) => setSubStatus(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
            <option value="active">Activa</option>
            <option value="trialing">En prueba</option>
            <option value="past_due">Pago pendiente</option>
            <option value="cancelled">Cancelada</option>
          </select>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Actualizar</button>
        </form>
      </BottomSheet>
    </div>
  );
}
