import { Calendar, Camera, CheckCircle2, ClipboardList, Package, Plus, Search, Sparkles, UserCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api, uploadImage } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function SpaTreatmentsPage() {
  const { user, currentBranch, impersonating } = useAuth();
  const [data, setData] = useState<any>({
    packages: [],
    customerPackages: [],
    services: [],
    products: [],
    customers: [],
    professionals: [],
    summary: { active_packages: 0, sessions_this_month: 0, catalog_count: 0 },
  });
  const [tab, setTab] = useState<'sessions' | 'catalog'>('sessions');
  const [search, setSearch] = useState('');

  const [sellOpen, setSellOpen] = useState(false);
  const [sellForm, setSellForm] = useState({
    customer_id: '',
    treatment_package_id: '',
    deliver_products: true,
    notes: '',
  });

  const [pkgOpen, setPkgOpen] = useState(false);
  const [pkgForm, setPkgForm] = useState({
    name: '',
    description: '',
    service_id: '',
    total_sessions: '5',
    price_dollars: '220',
    validity_days: '180',
  });
  const [pkgServices, setPkgServices] = useState<{ service_id: number; name: string; quantity: number }[]>([]);
  const [pkgProducts, setPkgProducts] = useState<{ product_id: number; name: string; quantity: number }[]>([]);
  const [pickSvcId, setPickSvcId] = useState('');
  const [pickProdId, setPickProdId] = useState('');

  const [consumeTarget, setConsumeTarget] = useState<any>(null);
  const [consumeForm, setConsumeForm] = useState({
    performed_by_user_id: '',
    clinical_notes: '',
    next_recommended_date: '',
    billing_status: 'send_to_pos' as 'send_to_pos' | 'pay_at_end',
  });
  const [sessionExtras, setSessionExtras] = useState<{ item_type: 'product' | 'service'; item_id: number; item_name: string; quantity: number; unit_price_cents: number }[]>([]);
  const [sessionImages, setSessionImages] = useState<string[]>([]);
  const [extraType, setExtraType] = useState<'product' | 'service'>('product');
  const [extraItemId, setExtraItemId] = useState('');

  const [historyTarget, setHistoryTarget] = useState<any>(null);

  const canAdmin = user ? ['branch_superadmin', 'branch_admin'].includes(user.role) : false;

  const load = useCallback(async () => {
    try {
      const res = await api<any>('/spa');
      setData(res);
      setSellForm((p) => ({
        ...p,
        customer_id: p.customer_id || String(res.customers?.[0]?.id || ''),
        treatment_package_id: p.treatment_package_id || String(res.packages?.[0]?.id || ''),
      }));
      setPkgForm((p) => ({
        ...p,
        service_id: p.service_id || String(res.services?.[0]?.id || ''),
      }));
      setConsumeForm((p) => ({
        ...p,
        performed_by_user_id: p.performed_by_user_id || String(res.professionals?.[0]?.id || ''),
      }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [currentBranch?.id, impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onRealtime = () => void load();
    window.addEventListener('salon:realtime', onRealtime);
    return () => window.removeEventListener('salon:realtime', onRealtime);
  }, [load]);

  const filteredCustomerPackages = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = data.customerPackages || [];
    if (!q) return list;
    return list.filter(
      (cp: any) =>
        `${cp.customer?.first_name || ''} ${cp.customer?.last_name || ''}`.toLowerCase().includes(q) ||
        cp.package?.name?.toLowerCase().includes(q)
    );
  }, [data.customerPackages, search]);

  const handleSell = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/spa/sell', {
        method: 'POST',
        body: {
          customer_id: Number(sellForm.customer_id),
          treatment_package_id: Number(sellForm.treatment_package_id),
          deliver_products: sellForm.deliver_products,
          notes: sellForm.notes,
        },
      });
      toast.success(res.message);
      setSellOpen(false);
      setSellForm((p) => ({ ...p, notes: '' }));
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/spa/packages', {
        method: 'POST',
        body: {
          name: pkgForm.name,
          description: pkgForm.description,
          service_id: pkgForm.service_id ? Number(pkgForm.service_id) : null,
          total_sessions: Number(pkgForm.total_sessions) || 1,
          price_cents: Math.round((parseFloat(pkgForm.price_dollars) || 0) * 100),
          validity_days: Number(pkgForm.validity_days) || 180,
          included_services: pkgServices,
          included_products: pkgProducts,
        },
      });
      toast.success(res.message);
      setPkgOpen(false);
      setPkgForm((p) => ({ ...p, name: '', description: '' }));
      setPkgServices([]);
      setPkgProducts([]);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleConsume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consumeTarget) return;
    try {
      const res = await api<{ message: string }>(`/spa/customer-packages/${consumeTarget.id}/consume`, {
        method: 'POST',
        body: {
          performed_by_user_id: consumeForm.performed_by_user_id ? Number(consumeForm.performed_by_user_id) : null,
          clinical_notes: consumeForm.clinical_notes,
          images: sessionImages,
          next_recommended_date: consumeForm.next_recommended_date || null,
          extra_items: sessionExtras,
          billing_status: sessionExtras.length > 0 ? consumeForm.billing_status : 'none',
        },
      });
      toast.success(res.message);
      setConsumeTarget(null);
      setConsumeForm((p) => ({ ...p, clinical_notes: '', next_recommended_date: '' }));
      setSessionExtras([]);
      setSessionImages([]);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const addPkgService = () => {
    const svc = (data.services || []).find((s: any) => String(s.id) === pickSvcId);
    if (!svc) return;
    setPkgServices((prev) => {
      const ex = prev.find((x) => x.service_id === svc.id);
      return ex ? prev.map((x) => (x.service_id === svc.id ? { ...x, quantity: x.quantity + 1 } : x)) : [...prev, { service_id: svc.id, name: svc.name, quantity: 1 }];
    });
  };

  const addPkgProduct = () => {
    const prod = (data.products || []).find((p: any) => String(p.id) === pickProdId);
    if (!prod) return;
    setPkgProducts((prev) => {
      const ex = prev.find((x) => x.product_id === prod.id);
      return ex ? prev.map((x) => (x.product_id === prod.id ? { ...x, quantity: x.quantity + 1 } : x)) : [...prev, { product_id: prod.id, name: prod.name, quantity: 1 }];
    });
  };

  const addSessionExtra = () => {
    const list = extraType === 'product' ? data.products || [] : data.services || [];
    const item = list.find((x: any) => String(x.id) === extraItemId);
    if (!item) return;
    setSessionExtras((prev) => {
      const ex = prev.find((x) => x.item_type === extraType && x.item_id === item.id);
      return ex
        ? prev.map((x) => (x.item_type === extraType && x.item_id === item.id ? { ...x, quantity: x.quantity + 1 } : x))
        : [...prev, { item_type: extraType, item_id: item.id, item_name: item.name, quantity: 1, unit_price_cents: item.price_cents || 0 }];
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight" style={{ color: 'var(--theme-text)' }}>
            Spa, Paquetes y Sesiones
          </h1>
          <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
            Control real de tratamientos multisesión, kits de productos entregados y bitácora clínica por cliente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl gap-1 border" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
            <button
              type="button"
              onClick={() => setTab('sessions')}
              className="px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
              style={tab === 'sessions' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
            >
              Control de Sesiones
            </button>
            <button
              type="button"
              onClick={() => setTab('catalog')}
              className="px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer transition-colors"
              style={tab === 'catalog' ? { backgroundColor: 'var(--theme-primary-dark)', color: '#ffffff' } : { color: 'var(--theme-text-muted)' }}
            >
              Catálogo de Paquetes
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSellOpen(true)}
            className="h-9 px-3.5 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: 'var(--theme-primary-dark)' }}
          >
            <Plus className="w-4 h-4" /> Asignar Paquete
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>Paquetes activos en clientes</div>
          <div className="text-[24px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
            {data.summary?.active_packages || 0}
          </div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>Sesiones realizadas este mes</div>
          <div className="text-[24px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
            {data.summary?.sessions_this_month || 0}
          </div>
        </div>
        <div className="rounded-2xl border p-4" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
          <div className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>Paquetes en catálogo</div>
          <div className="text-[24px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--theme-primary-deep)' }}>
            {data.summary?.catalog_count || 0}
          </div>
        </div>
      </div>

      {tab === 'sessions' ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--theme-text-muted)' }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o tratamiento..."
              className="w-full h-10 pl-9 pr-3 rounded-xl border text-[13px]"
              style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
            />
          </div>

          {filteredCustomerPackages.length === 0 ? (
            <div className="rounded-2xl border p-10 text-center space-y-2" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
              <Sparkles className="w-8 h-8 mx-auto" style={{ color: 'var(--theme-primary)' }} />
              <div className="text-[15px] font-bold">Sin paquetes asignados aún</div>
              <p className="text-[13px]" style={{ color: 'var(--theme-text-muted)' }}>
                Usa el botón <strong>+ Asignar Paquete</strong> para vender un bono de sesiones o tratamiento con kit de productos.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCustomerPackages.map((cp: any) => {
                const remaining = Math.max(0, cp.total_sessions - cp.sessions_used);
                const pct = Math.min(100, Math.round((cp.sessions_used / cp.total_sessions) * 100));
                const custName = `${cp.customer?.first_name || ''} ${cp.customer?.last_name || ''}`.trim() || 'Cliente';
                return (
                  <div
                    key={cp.id}
                    className="rounded-2xl border p-4 space-y-3"
                    style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          to={`/clientes/${cp.customer_id}`}
                          className="text-[15px] font-bold hover:underline block truncate"
                          style={{ color: 'var(--theme-text)' }}
                        >
                          {custName}
                        </Link>
                        <div className="text-[13px] font-semibold" style={{ color: 'var(--theme-primary-dark)' }}>
                          {cp.package?.name}
                        </div>
                      </div>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0"
                        style={{
                          backgroundColor: cp.status === 'completed' ? '#dcfce7' : 'var(--theme-surface-soft)',
                          color: cp.status === 'completed' ? '#166534' : 'var(--theme-primary-deep)',
                        }}
                      >
                        {cp.status === 'completed' ? 'Completado' : `Restan ${remaining}`}
                      </span>
                    </div>

                    {/* Visual Session Dots */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>
                        <span>Progreso: {cp.sessions_used} de {cp.total_sessions} sesiones</span>
                        <span className="tabular-nums">{pct}%</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.from({ length: cp.total_sessions }).map((_, idx) => {
                          const done = idx < cp.sessions_used;
                          return (
                            <span
                              key={idx}
                              className="w-7 h-7 rounded-full text-[11px] font-bold flex items-center justify-center border"
                              style={{
                                backgroundColor: done ? 'var(--theme-primary-dark)' : 'var(--theme-surface-soft)',
                                borderColor: done ? 'var(--theme-primary-dark)' : 'var(--theme-border)',
                                color: done ? '#ffffff' : 'var(--theme-text-muted)',
                              }}
                            >
                              {idx + 1}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                      {cp.expires_at && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> Vigencia: {cp.expires_at}
                        </span>
                      )}
                      {cp.products_delivered && (cp.package?.included_products || []).length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Package className="w-3 h-3" /> Kit entregado ({cp.package.included_products.map((p: any) => p.name).join(', ')})
                        </span>
                      )}
                    </div>

                    <div className="pt-1 flex items-center gap-2">
                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => setConsumeTarget(cp)}
                          className="flex-1 h-9 rounded-xl text-[12px] font-semibold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{ backgroundColor: 'var(--theme-primary-dark)' }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Registrar Sesión #{cp.sessions_used + 1}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(cp)}
                        className="h-9 px-3 rounded-xl border text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-deep)' }}
                      >
                        <ClipboardList className="w-3.5 h-3.5" /> Bitácora ({(cp.sessions || []).length})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* CATALOG TAB */
        <div className="space-y-4">
          {canAdmin && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setPkgOpen(true)}
                className="h-9 px-4 rounded-xl text-[12px] font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--theme-primary-dark)' }}
              >
                <Plus className="w-4 h-4" /> Nuevo Paquete Spa
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(data.packages || []).map((pkg: any) => (
              <div key={pkg.id} className="rounded-2xl border p-4 flex flex-col justify-between gap-3" style={{ backgroundColor: 'var(--theme-surface)', borderColor: 'var(--theme-border)' }}>
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[15px] font-bold" style={{ color: 'var(--theme-text)' }}>{pkg.name}</h3>
                    <span className="text-[15px] font-bold tabular-nums shrink-0" style={{ color: 'var(--theme-primary-dark)' }}>
                      {formatMoney(pkg.price_cents)}
                    </span>
                  </div>
                  <p className="text-[12px]" style={{ color: 'var(--theme-text-muted)' }}>
                    {pkg.description || 'Paquete de tratamiento multisesión.'}
                  </p>
                </div>

                <div className="space-y-1.5 pt-2 border-t text-[12px]" style={{ borderColor: 'var(--theme-border)' }}>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--theme-text-muted)' }}>Sesiones incluidas:</span>
                    <span className="font-bold">{pkg.total_sessions} sesiones</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: 'var(--theme-text-muted)' }}>Vigencia:</span>
                    <span className="font-semibold">{pkg.validity_days} días</span>
                  </div>
                  {(pkg.included_services || []).length > 0 && (
                    <div className="text-[11px] pt-1" style={{ color: 'var(--theme-primary-deep)' }}>
                      <strong>Servicios incluidos:</strong> {pkg.included_services.map((s: any) => `${s.name} ×${s.quantity || 1}`).join(', ')}
                    </div>
                  )}
                  {(pkg.included_products || []).length > 0 && (
                    <div className="text-[11px] pt-1" style={{ color: 'var(--theme-primary-deep)' }}>
                      <strong>Productos incluidos:</strong> {pkg.included_products.map((p: any) => `${p.name} ×${p.quantity || 1}`).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sell / Assign Package Modal */}
      <BottomSheet open={sellOpen} onClose={() => setSellOpen(false)} title="Asignar Paquete Spa a Cliente">
        <form onSubmit={handleSell} className="space-y-3">
          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>Cliente</label>
            <select value={sellForm.customer_id} onChange={(e) => setSellForm({ ...sellForm, customer_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
              {(data.customers || []).map((c: any) => (
                <option key={c.id} value={c.id}>{c.first_name} {c.last_name} {c.phone ? `· ${c.phone}` : ''}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>Paquete / Tratamiento</label>
            <select value={sellForm.treatment_package_id} onChange={(e) => setSellForm({ ...sellForm, treatment_package_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
              {(data.packages || []).map((p: any) => (
                <option key={p.id} value={p.id}>{p.name} ({p.total_sessions} ses.) · {formatMoney(p.price_cents)}</option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={sellForm.deliver_products} onChange={(e) => setSellForm({ ...sellForm, deliver_products: e.target.checked })} />
            Entregar kit de productos incluido (descuenta inventario)
          </label>
          <textarea rows={2} placeholder="Notas iniciales (alergias, tipo de piel, zona a tratar)..." value={sellForm.notes} onChange={(e) => setSellForm({ ...sellForm, notes: e.target.value })} className="w-full p-3 rounded-xl border text-[13px]" />
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Asignar paquete al cliente
          </button>
        </form>
      </BottomSheet>

      {/* New Package Modal */}
      <BottomSheet open={pkgOpen} onClose={() => setPkgOpen(false)} title="Nuevo Paquete Spa">
        <form onSubmit={handleCreatePackage} className="space-y-3">
          <input type="text" required placeholder="Nombre del paquete *" value={pkgForm.name} onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
          <textarea rows={2} placeholder="Descripción del protocolo..." value={pkgForm.description} onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })} className="w-full p-3 rounded-xl border text-[13px]" />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Sesiones</label>
              <input type="number" min="1" value={pkgForm.total_sessions} onChange={(e) => setPkgForm({ ...pkgForm, total_sessions: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Precio ($)</label>
              <input type="number" min="0" step="0.01" value={pkgForm.price_dollars} onChange={(e) => setPkgForm({ ...pkgForm, price_dollars: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
            </div>
            <div>
              <label className="block text-[11px] mb-1" style={{ color: 'var(--theme-text-muted)' }}>Vigencia (días)</label>
              <input type="number" min="7" value={pkgForm.validity_days} onChange={(e) => setPkgForm({ ...pkgForm, validity_days: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold" style={{ color: 'var(--theme-text-muted)' }}>Servicios individuales incluidos</label>
            <div className="flex gap-2">
              <select value={pickSvcId} onChange={(e) => setPickSvcId(e.target.value)} className="flex-1 h-9 px-2.5 rounded-xl border text-[12px]">
                <option value="">Selecciona servicio...</option>
                {(data.services || []).map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <button type="button" onClick={addPkgService} className="h-9 px-3 rounded-xl border text-[12px] font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                + Añadir
              </button>
            </div>
            {pkgServices.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pkgServices.map((s) => (
                  <span key={s.service_id} className="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                    {s.name} ×{s.quantity}
                    <button type="button" onClick={() => setPkgServices((p) => p.filter((x) => x.service_id !== s.service_id))} className="text-red-500 cursor-pointer">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold" style={{ color: 'var(--theme-text-muted)' }}>Productos incluidos en el kit</label>
            <div className="flex gap-2">
              <select value={pickProdId} onChange={(e) => setPickProdId(e.target.value)} className="flex-1 h-9 px-2.5 rounded-xl border text-[12px]">
                <option value="">Selecciona producto...</option>
                {(data.products || []).map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <button type="button" onClick={addPkgProduct} className="h-9 px-3 rounded-xl border text-[12px] font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                + Añadir
              </button>
            </div>
            {pkgProducts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {pkgProducts.map((p) => (
                  <span key={p.product_id} className="px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 border" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                    {p.name} ×{p.quantity}
                    <button type="button" onClick={() => setPkgProducts((prev) => prev.filter((x) => x.product_id !== p.product_id))} className="text-red-500 cursor-pointer">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
            Guardar paquete
          </button>
        </form>
      </BottomSheet>

      {/* Consume Session Modal */}
      <BottomSheet
        open={Boolean(consumeTarget)}
        onClose={() => setConsumeTarget(null)}
        title={consumeTarget ? `Registrar Sesión #${consumeTarget.sessions_used + 1}` : 'Registrar Sesión'}
        subtitle={consumeTarget?.package?.name}
      >
        {consumeTarget && (
          <form onSubmit={handleConsume} className="space-y-3">
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>Especialista que atiende</label>
              <select value={consumeForm.performed_by_user_id} onChange={(e) => setConsumeForm({ ...consumeForm, performed_by_user_id: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]">
                {(data.professionals || []).map((p: any) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>Evolución / Notas clínicas de la sesión</label>
              <textarea rows={3} placeholder="Ej. Piel hidratada, intensidad nivel 3, sin molestias..." value={consumeForm.clinical_notes} onChange={(e) => setConsumeForm({ ...consumeForm, clinical_notes: e.target.value })} className="w-full p-3 rounded-xl border text-[13px]" />
            </div>
            <div>
              <label className="block text-[12px] font-medium mb-1" style={{ color: 'var(--theme-text-muted)' }}>Próxima sesión recomendada (opcional)</label>
              <input type="date" value={consumeForm.next_recommended_date} onChange={(e) => setConsumeForm({ ...consumeForm, next_recommended_date: e.target.value })} className="w-full h-10 px-3 rounded-xl border text-[13px]" />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[12px] font-medium" style={{ color: 'var(--theme-text-muted)' }}>Fotos de la sesión (Antes / Después)</label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)', color: 'var(--theme-primary-dark)' }}>
                  <Camera className="w-3.5 h-3.5" /> Subir foto
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      for (const f of files) {
                        try {
                          const url = await uploadImage(f, 'sessions');
                          setSessionImages((p) => [...p, url]);
                        } catch (err: any) {
                          toast.error(err.message);
                        }
                      }
                    }}
                  />
                </label>
              </div>
              {sessionImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {sessionImages.map((url, idx) => (
                    <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border">
                      <img src={url} alt={`Sesión ${idx + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setSessionImages((p) => p.filter((_, i) => i !== idx))}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white text-[10px] flex items-center justify-center cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border p-3 space-y-2" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
              <div className="text-[12px] font-semibold" style={{ color: 'var(--theme-text)' }}>
                ¿Agregar producto o servicio extra en esta sesión?
              </div>
              <div className="flex gap-1.5">
                <select value={extraType} onChange={(e) => { setExtraType(e.target.value as any); setExtraItemId(''); }} className="h-9 px-2 rounded-xl border text-[12px] bg-white">
                  <option value="product">Producto</option>
                  <option value="service">Servicio</option>
                </select>
                <select value={extraItemId} onChange={(e) => setExtraItemId(e.target.value)} className="flex-1 h-9 px-2 rounded-xl border text-[12px] bg-white">
                  <option value="">Elegir...</option>
                  {(extraType === 'product' ? data.products || [] : data.services || []).map((x: any) => (
                    <option key={x.id} value={x.id}>{x.name} · {formatMoney(x.price_cents)}</option>
                  ))}
                </select>
                <button type="button" onClick={addSessionExtra} className="h-9 px-3 rounded-xl text-[12px] font-semibold text-white cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
                  +
                </button>
              </div>

              {sessionExtras.length > 0 && (
                <div className="space-y-2 pt-1">
                  {sessionExtras.map((ex, i) => (
                    <div key={i} className="flex items-center justify-between text-[12px] bg-white px-2.5 py-1.5 rounded-lg border">
                      <span>{ex.item_name} ×{ex.quantity}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold tabular-nums">{formatMoney(ex.unit_price_cents * ex.quantity)}</span>
                        <button type="button" onClick={() => setSessionExtras((p) => p.filter((_, idx) => idx !== i))} className="text-red-500 font-bold cursor-pointer">×</button>
                      </div>
                    </div>
                  ))}
                  <select
                    value={consumeForm.billing_status}
                    onChange={(e) => setConsumeForm({ ...consumeForm, billing_status: e.target.value as any })}
                    className="w-full h-9 px-2.5 rounded-xl border text-[12px] font-semibold bg-white"
                  >
                    <option value="send_to_pos">Enviar a Caja para cobrar ahora</option>
                    <option value="pay_at_end">Dejar acumulado para cobrar al final</option>
                  </select>
                </div>
              )}
            </div>

            <button type="submit" className="w-full h-11 rounded-xl text-white font-semibold cursor-pointer" style={{ backgroundColor: 'var(--theme-primary-dark)' }}>
              Confirmar sesión realizada
            </button>
          </form>
        )}
      </BottomSheet>

      {/* Clinical History Drawer */}
      <BottomSheet
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title="Bitácora de Sesiones"
        subtitle={historyTarget?.package?.name}
      >
        {historyTarget && (
          <div className="space-y-3">
            {historyTarget.notes && (
              <div className="rounded-xl border p-3 text-[12px]" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                <strong>Notas iniciales:</strong> {historyTarget.notes}
              </div>
            )}
            {(historyTarget.sessions || []).length === 0 ? (
              <p className="text-[13px] py-6 text-center" style={{ color: 'var(--theme-text-muted)' }}>
                Aún no se han registrado sesiones en este paquete.
              </p>
            ) : (
              <div className="space-y-2.5">
                {historyTarget.sessions.map((s: any) => (
                  <div key={s.id} className="rounded-xl border p-3 space-y-1" style={{ backgroundColor: 'var(--theme-surface-soft)', borderColor: 'var(--theme-border)' }}>
                    <div className="flex items-center justify-between text-[13px] font-bold">
                      <span>Sesión #{s.session_number}</span>
                      <span className="text-[11px] font-normal tabular-nums" style={{ color: 'var(--theme-text-muted)' }}>
                        {new Date(s.performed_at).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <div className="text-[12px] flex items-center gap-1" style={{ color: 'var(--theme-primary-dark)' }}>
                      <UserCheck className="w-3.5 h-3.5" /> {s.performer?.name || 'Especialista'}
                    </div>
                    {s.clinical_notes && <p className="text-[12px]">{s.clinical_notes}</p>}
                    {(s.images || []).length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {s.images.map((url: string, idx: number) => (
                          <a key={idx} href={url} target="_blank" rel="noreferrer" className="w-16 h-16 rounded-xl overflow-hidden border block">
                            <img src={url} alt={`Evidencia ${idx + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                    {(s.extra_items || []).length > 0 && (
                      <div className="pt-1.5 border-t text-[11px] space-y-1" style={{ borderColor: 'var(--theme-border)' }}>
                        <div className="flex items-center justify-between font-semibold">
                          <span>Extras añadidos:</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ backgroundColor: 'var(--theme-surface)', color: 'var(--theme-primary-deep)' }}>
                            {s.billing_status === 'paid' ? 'Cobrado' : s.billing_status === 'pay_at_end' ? 'Al final' : 'En Caja'}
                          </span>
                        </div>
                        {s.extra_items.map((ex: any, idx: number) => (
                          <div key={idx} className="flex justify-between">
                            <span>{ex.item_name} ×{ex.quantity}</span>
                            <span className="tabular-nums">{formatMoney((ex.unit_price_cents || 0) * (ex.quantity || 1))}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {s.next_recommended_date && (
                      <div className="text-[11px]" style={{ color: 'var(--theme-text-muted)' }}>
                        Próxima sugerida: {s.next_recommended_date}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
