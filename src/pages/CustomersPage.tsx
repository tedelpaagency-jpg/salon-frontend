import { ChevronRight, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import { formatMoney, statusMeta } from '@/lib/format';

export default function CustomersPage() {
  const { impersonating } = useAuth();
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [taxId, setTaxId] = useState('');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await api<{ customers: any[] }>(`/customers?search=${encodeURIComponent(search)}`);
      setCustomers(res.customers);
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [search, impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCustomer = (c: any) => {
    setSelected(c);
    setTaxId(c.tax_id || '');
    setNotes(c.notes || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const res = await api<{ message: string }>(`/customers/${selected.id}`, {
        method: 'PATCH',
        body: { tax_id: taxId, notes },
      });
      toast.success(res.message);
      setSelected(null);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Clientes</h1>
          <p className="text-[13px] text-[#5f6672] tabular-nums">{customers.length} perfiles registrados</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#5f6672] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar nombre, teléfono o correo..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#e5e7eb] bg-white text-[13px]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#e5e7eb] rounded-xl divide-y divide-[#f2f2f2]">
        {customers.map((c) => (
          <button key={c.id} onClick={() => openCustomer(c)} className="w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#f9fafb] cursor-pointer">
            <div className="min-w-0">
              <div className="text-[14px] font-semibold truncate">{c.full_name}</div>
              <div className="text-[12px] text-[#5f6672] truncate">{c.phone} {c.email ? `· ${c.email}` : ''}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#fdf2f7] text-[#6b1d3e] tabular-nums">
                {c.loyalty_points ?? 0} bonos
              </span>
              <ChevronRight className="w-4 h-4 text-[#5f6672]" />
            </div>
          </button>
        ))}
      </div>

      <BottomSheet open={Boolean(selected)} onClose={() => setSelected(null)} title={selected?.full_name || 'Cliente'} subtitle="Expediente histórico">
        {selected && (
          <div className="space-y-4">
            <Link
              to={`/clientes/${selected.id}`}
              onClick={() => setSelected(null)}
              className="w-full h-10 rounded-xl bg-[#111827] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5"
            >
              Ver perfil completo (citas, productos y pagos) →
            </Link>
            <form onSubmit={handleSave} className="space-y-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-xl p-3.5">
              <input type="text" value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder="Cédula / RFC" className="w-full h-9 px-3 rounded-lg border border-[#d1d5db] bg-white text-[13px]" />
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notas técnicas..." className="w-full p-2.5 rounded-lg border border-[#d1d5db] bg-white text-[13px]" />
              <button type="submit" className="h-9 px-4 rounded-lg bg-[#111827] text-white text-[12px] font-semibold cursor-pointer">Guardar ficha</button>
            </form>
            <div className="space-y-2">
              {(selected.appointments || []).map((apt: any) => {
                const meta = statusMeta[apt.status] || statusMeta.pending;
                return (
                  <div key={apt.id} className="border border-[#e5e7eb] rounded-lg p-3 flex items-center justify-between text-[13px]">
                    <div>
                      <div className="font-semibold">{apt.service?.name}</div>
                      <div className="text-[11px] text-[#5f6672]">{apt.professional?.name} · {apt.branch?.name}</div>
                    </div>
                    <div className="text-right">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${meta.bg} ${meta.ink}`}>{meta.label}</span>
                      <div className="font-semibold tabular-nums mt-0.5">{formatMoney(apt.sale?.total_cents ?? apt.service?.price_cents ?? 0)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
