import { Download, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function ReportsPage() {
  const { user, impersonating } = useAuth();
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date().toISOString().split('T')[0]);
  const [branchId, setBranchId] = useState('all');
  const [data, setData] = useState<any>(null);
  const [iecOpen, setIecOpen] = useState(false);
  const [iecForm, setIecForm] = useState<any>({});

  const load = useCallback(async () => {
    try {
      const res = await api(`/reports?from=${from}&to=${to}&branch_id=${branchId}`);
      setData(res);
      setIecForm(res.iecConfig);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [from, to, branchId, impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const exportCsv = () => {
    if (!data?.iecRows) return;
    const headers = ['Colaborador', 'Especialidad', 'Citas Completadas', 'Ingresos ($)', 'Comisiones ($)', 'P%', 'V%', 'F%', 'C%', 'A%', 'IEC'];
    const rows = data.iecRows.map((r: any) => [
      r.name,
      r.specialty || '',
      r.completed_count,
      (r.revenue_cents / 100).toFixed(2),
      (r.commissions_cents / 100).toFixed(2),
      r.p,
      r.v,
      r.f,
      r.c,
      r.a,
      r.iec,
    ]);
    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-iec-${from}-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveIec = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/reports/iec-config', { method: 'POST', body: iecForm });
      toast.success(res.message);
      setIecOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  if (!data) return <div className="text-[13px] text-[#5f6672]">Cargando reportes...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Reportería Gerencial e IEC</h1>
          <p className="text-[13px] text-[#5f6672]">Consolidado multi-sucursal e Índice de Éxito del Colaborador.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="h-9 px-2.5 rounded-lg border border-[#e5e7eb] bg-white text-[12px]" />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="h-9 px-2.5 rounded-lg border border-[#e5e7eb] bg-white text-[12px]" />
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="h-9 px-2.5 rounded-lg border border-[#e5e7eb] bg-white text-[12px]">
            <option value="all">Todas las sucursales</option>
            {data.branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button onClick={exportCsv} className="h-9 px-3 rounded-lg border border-[#e5e7eb] bg-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> CSV / Excel
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Ingresos cobrados</div><div className="text-[22px] font-bold tabular-nums">{formatMoney(data.kpis.total_revenue_cents)}</div><div className="text-[11px] text-[#5f6672] mt-0.5 tabular-nums">{data.kpis.tickets_count} tickets</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Servicios vs Productos</div><div className="text-[16px] font-bold tabular-nums mt-1">{formatMoney(data.kpis.service_revenue_cents)} / {formatMoney(data.kpis.product_revenue_cents)}</div><div className="text-[11px] text-[#5f6672] mt-0.5">Ticket prom. {formatMoney(data.kpis.avg_ticket_cents)}</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Comisiones acreditadas</div><div className="text-[22px] font-bold text-[#6b1d3e] tabular-nums">{formatMoney(data.kpis.total_commissions_cents)}</div></div>
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-4"><div className="text-[12px] text-[#5f6672]">Citas del período</div><div className="text-[22px] font-bold tabular-nums">{data.kpis.appointments_total}</div><div className="text-[11px] text-[#5f6672] mt-0.5 tabular-nums">{data.kpis.appointments_paid} cobradas · {data.kpis.appointments_rejected} rechazadas</div></div>
      </div>

      {/* IEC Leaderboard */}
      <div className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-[#f2f2f2] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">Índice de Éxito del Colaborador (IEC)</h2>
            <p className="text-[11px] text-[#5f6672] tabular-nums">
              Fórmula vigente: {data.iecConfig.weight_p}% P + {data.iecConfig.weight_v}% V + {data.iecConfig.weight_f}% F + {data.iecConfig.weight_c}% C + {data.iecConfig.weight_a}% A
            </p>
          </div>
          {user?.role === 'branch_superadmin' && (
            <button onClick={() => setIecOpen(true)} className="h-8 px-3 rounded-lg border border-[#e5e7eb] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer">
              <SlidersHorizontal className="w-3.5 h-3.5" /> Editar pesos
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#e5e7eb] text-[12px] text-[#5f6672]">
                <th className="py-2.5 px-4 font-medium">Colaborador</th>
                <th className="py-2.5 px-3 font-medium text-right">Citas</th>
                <th className="py-2.5 px-3 font-medium text-right">Ingresos</th>
                <th className="py-2.5 px-2 font-medium text-right">P</th>
                <th className="py-2.5 px-2 font-medium text-right">V</th>
                <th className="py-2.5 px-2 font-medium text-right">F</th>
                <th className="py-2.5 px-2 font-medium text-right">C</th>
                <th className="py-2.5 px-2 font-medium text-right">A</th>
                <th className="py-2.5 px-4 font-medium text-right">IEC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f2f2] text-[13px] tabular-nums">
              {data.iecRows.map((r: any) => (
                <tr key={r.id}>
                  <td className="py-3 px-4"><div className="font-semibold">{r.name}</div><div className="text-[11px] text-[#5f6672]">{r.specialty}</div></td>
                  <td className="py-3 px-3 text-right">{r.completed_count}</td>
                  <td className="py-3 px-3 text-right font-medium">{formatMoney(r.revenue_cents)}</td>
                  <td className="py-3 px-2 text-right text-[#5f6672]">{r.p}</td>
                  <td className="py-3 px-2 text-right text-[#5f6672]">{r.v}</td>
                  <td className="py-3 px-2 text-right text-[#5f6672]">{r.f}</td>
                  <td className="py-3 px-2 text-right text-[#5f6672]">{r.c}</td>
                  <td className="py-3 px-2 text-right text-[#5f6672]">{r.a}</td>
                  <td className="py-3 px-4 text-right font-bold text-[#6b1d3e]">{r.iec}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <BottomSheet open={iecOpen} onClose={() => setIecOpen(false)} title="Ponderaciones IEC (deben sumar 100%)">
        <form onSubmit={saveIec} className="space-y-3">
          <div className="grid grid-cols-5 gap-2">
            {(['weight_p', 'weight_v', 'weight_f', 'weight_c', 'weight_a'] as const).map((k) => (
              <div key={k}>
                <label className="block text-[11px] font-semibold uppercase mb-1">{k.replace('weight_', '')} %</label>
                <input type="number" min="0" max="100" value={iecForm[k] ?? 0} onChange={(e) => setIecForm({ ...iecForm, [k]: Number(e.target.value) })} className="w-full h-10 px-2 rounded-lg border border-[#d1d5db] text-center tabular-nums" />
              </div>
            ))}
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar fórmula</button>
        </form>
      </BottomSheet>
    </div>
  );
}
