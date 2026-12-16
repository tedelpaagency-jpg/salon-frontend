import { ExternalLink, LogIn, MapPin, Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function SuperadminAgenciesPage() {
  const { impersonate } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>({ agencies: [], plans: [] });
  const [newAgencyOpen, setNewAgencyOpen] = useState(false);
  const [branchTarget, setBranchTarget] = useState<any>(null);
  const [agencyForm, setAgencyForm] = useState({ name: '', branch_name: 'Sucursal Principal', branch_address: '', plan_id: 0, admin_name: '', admin_email: '' });
  const [branchForm, setBranchForm] = useState({ name: '', address: '', open_time: '09:00', close_time: '20:00' });

  const load = useCallback(async () => {
    try {
      const res = await api('/superadmin/agencies');
      setData(res);
      setAgencyForm((p) => ({ ...p, plan_id: p.plan_id || res.plans?.[0]?.id || 0 }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createAgency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/superadmin/agencies', { method: 'POST', body: agencyForm });
      toast.success(res.message);
      setNewAgencyOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const createBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>(`/superadmin/agencies/${branchTarget.id}/branches`, { method: 'POST', body: branchForm });
      toast.success(res.message);
      setBranchTarget(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleImpersonate = async (agencyId: number) => {
    await impersonate(agencyId);
    toast.success('Suplantando negocio seleccionado');
    navigate('/agenda');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Negocios y Sucursales</h1>
          <p className="text-[13px] text-[#5f6672]">{data.agencies.length} agencias activas · Crea negocios, sucursales o suplántalos.</p>
        </div>
        <button onClick={() => setNewAgencyOpen(true)} className="h-9 px-3.5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start">
          <Plus className="w-4 h-4" /> Nueva agencia
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.agencies.map((agency: any) => (
          <div key={agency.id} className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[16px] font-semibold">{agency.name}</div>
                  <div className="text-[12px] text-[#5f6672]">
                    /{agency.slug} {agency.custom_domain ? `· ${agency.custom_domain}` : ''}
                  </div>
                </div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#fdf2f7] text-[#6b1d3e]">
                  {agency.active_subscription?.plan?.name || 'Sin plan'}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#5f6672]">Sucursales ({agency.branches.length})</span>
                  <button onClick={() => setBranchTarget(agency)} className="text-[11px] font-semibold text-[#b8336a] cursor-pointer">+ Agregar sucursal</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {agency.branches.map((b: any) => (
                    <span key={b.id} className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-md bg-[#f9fafb] border border-[#e5e7eb]">
                      <MapPin className="w-3 h-3 text-[#5f6672]" /> {b.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t border-[#f2f2f2]">
              <button onClick={() => void handleImpersonate(agency.id)} className="flex-1 h-9 px-3 rounded-lg bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <LogIn className="w-3.5 h-3.5" /> Suplantar y administrar
              </button>
              <Link to={`/reservar/${agency.slug}`} className="h-9 px-3 rounded-lg border border-[#e5e7eb] text-[12px] font-medium inline-flex items-center gap-1">
                <ExternalLink className="w-3.5 h-3.5" /> Portal
              </Link>
            </div>
          </div>
        ))}
      </div>

      <BottomSheet open={newAgencyOpen} onClose={() => setNewAgencyOpen(false)} title="Nueva agencia / negocio">
        <form onSubmit={createAgency} className="space-y-3">
          <input type="text" required placeholder="Nombre del negocio" value={agencyForm.name} onChange={(e) => setAgencyForm({ ...agencyForm, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="text" required placeholder="Sucursal inicial" value={agencyForm.branch_name} onChange={(e) => setAgencyForm({ ...agencyForm, branch_name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <select value={agencyForm.plan_id} onChange={(e) => setAgencyForm({ ...agencyForm, plan_id: Number(e.target.value) })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] bg-white">
            {data.plans.map((p: any) => <option key={p.id} value={p.id}>{p.name} ({formatMoney(p.price_cents)})</option>)}
          </select>
          <input type="text" required placeholder="Nombre del administrador" value={agencyForm.admin_name} onChange={(e) => setAgencyForm({ ...agencyForm, admin_name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="email" required placeholder="Correo del administrador" value={agencyForm.admin_email} onChange={(e) => setAgencyForm({ ...agencyForm, admin_email: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Crear negocio</button>
        </form>
      </BottomSheet>

      <BottomSheet open={Boolean(branchTarget)} onClose={() => setBranchTarget(null)} title="Agregar sucursal" subtitle={branchTarget?.name}>
        <form onSubmit={createBranch} className="space-y-3">
          <input type="text" required placeholder="Nombre de la sucursal" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="text" placeholder="Dirección" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar sucursal</button>
        </form>
      </BottomSheet>
    </div>
  );
}
