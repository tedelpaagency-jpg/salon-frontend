import { ExternalLink, Plus, Upload } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { BottomSheet } from '@/components/BottomSheet';
import { useAuth } from '@/context/AuthContext';
import { api, uploadImage } from '@/lib/api';
import { formatMoney } from '@/lib/format';

export default function PortalAdminPage() {
  const { impersonating, refresh } = useAuth();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState<'home' | 'catalog' | 'about' | 'contact' | 'domain'>('home');
  const [siteForm, setSiteForm] = useState<any>({});
  const [customDomain, setCustomDomain] = useState('');
  const [svcOpen, setSvcOpen] = useState(false);
  const [prodOpen, setProdOpen] = useState(false);
  const [svcForm, setSvcForm] = useState({ service_category_id: 0, name: '', duration_minutes: 45, price_dollars: '35', color_hex: '#b8336a' });
  const [prodForm, setProdForm] = useState({ name: '', sku: '', price_dollars: '24' });

  const load = useCallback(async () => {
    try {
      const res = await api('/portal-admin');
      setData(res);
      setSiteForm({
        ...res.site,
        about_highlights_text: (res.site?.about_highlights || []).join('\n'),
      });
      setCustomDomain(res.agency?.custom_domain || '');
      setSvcForm((p) => ({ ...p, service_category_id: res.categories?.[0]?.id || 0 }));
    } catch (err: any) {
      toast.error(err.message);
    }
  }, [impersonating.agency_id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) return <div className="text-[13px] text-[#5f6672]">Cargando...</div>;

  const saveSite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/portal-admin/site', { method: 'POST', body: siteForm });
      toast.success(res.message);
      await load();
      await refresh();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleUploadBrandFile = async (e: React.ChangeEvent<HTMLInputElement>, field: 'logo_url' | 'favicon_url' | 'hero_image_url') => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadImage(file, 'branding');
      setSiteForm((p: any) => ({ ...p, [field]: url }));
      toast.success('Imagen subida. Haz clic en Guardar para aplicar.');
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const saveDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/portal-admin/domain', {
        method: 'POST',
        body: { custom_domain: customDomain },
      });
      toast.success(res.message);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const createService = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/portal-admin/services', {
        method: 'POST',
        body: {
          ...svcForm,
          price_cents: Math.round((parseFloat(svcForm.price_dollars) || 0) * 100),
          professional_ids: data.professionals.map((p: any) => p.id),
        },
      });
      toast.success(res.message);
      setSvcOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const createProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api<{ message: string }>('/portal-admin/products', {
        method: 'POST',
        body: { ...prodForm, price_cents: Math.round((parseFloat(prodForm.price_dollars) || 0) * 100) },
      });
      toast.success(res.message);
      setProdOpen(false);
      await load();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] md:text-[28px] font-bold tracking-tight">Portal Web del Negocio</h1>
          <p className="text-[13px] text-[#5f6672]">Inicio, Servicios, Productos, Conócenos y Contáctanos de {data.agency.name}.</p>
        </div>
        <Link to={`/reservar/${data.agency.slug}`} className="h-9 px-3.5 rounded-lg border border-[#e5e7eb] bg-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start">
          Ver portal público <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="inline-flex flex-wrap bg-[#f3f4f6] p-1 rounded-xl gap-1">
        {[
          { id: 'home', label: 'Inicio y Banner' },
          { id: 'catalog', label: 'Servicios y Productos' },
          { id: 'about', label: 'Conócenos' },
          { id: 'contact', label: 'Contáctanos' },
          { id: 'domain', label: 'Dominio propio' },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)} className={`px-3.5 py-1.5 text-[13px] font-semibold rounded-lg cursor-pointer ${tab === t.id ? 'bg-white border border-[#e5e7eb]' : 'text-[#5f6672]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'domain' ? (
        <form onSubmit={saveDomain} className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4 max-w-2xl">
          <div>
            <h2 className="text-[16px] font-semibold">Dominio personalizado del negocio</h2>
            <p className="text-[13px] text-[#5f6672] mt-0.5">
              Conecta tu propio dominio o subdominio para que tus clientes reserven directamente bajo tu marca.
            </p>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-[#5f6672] mb-1">Dominio o subdominio</label>
            <input
              type="text"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="ej. citas.tunegocio.com"
              className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]"
            />
          </div>
          <div className="bg-[#f9fafb] border border-[#e5e7eb] rounded-lg p-3.5 text-[12px] text-[#5f6672] space-y-1.5">
            <div className="font-semibold text-[#111827]">Instrucciones DNS</div>
            <p>1. En el panel DNS de tu dominio, crea un registro <strong>CNAME</strong> apuntando hacia tu servidor principal (ej. <code>salon.tedelpa.com</code>).</p>
            <p>2. Agrega el dominio en las reglas de Traefik / proxy de tu VPS para emitir el certificado SSL automático.</p>
            <p>3. Enlace alternativo siempre activo: <code>/reservar/{data.agency.slug}</code></p>
          </div>
          <button type="submit" className="h-10 px-5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold cursor-pointer">
            Guardar dominio
          </button>
        </form>
      ) : tab !== 'catalog' ? (
        <form onSubmit={saveSite} className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4 max-w-3xl">
          {tab === 'home' && (
            <>
              <input type="text" value={siteForm.hero_badge || ''} onChange={(e) => setSiteForm({ ...siteForm, hero_badge: e.target.value })} placeholder="Badge" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              <input type="text" value={siteForm.hero_title || ''} onChange={(e) => setSiteForm({ ...siteForm, hero_title: e.target.value })} placeholder="Título principal" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              <textarea rows={3} value={siteForm.hero_subtitle || ''} onChange={(e) => setSiteForm({ ...siteForm, hero_subtitle: e.target.value })} placeholder="Subtítulo" className="w-full p-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              <input type="text" value={siteForm.hero_image_url || ''} onChange={(e) => setSiteForm({ ...siteForm, hero_image_url: e.target.value })} placeholder="URL de imagen del banner (ej. /images/demo/hero-salon.jpg)" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-[#e5e7eb] p-3 space-y-2">
                  <div className="text-[12px] font-semibold">Logo del negocio</div>
                  {siteForm.logo_url && <img src={siteForm.logo_url} alt="Logo" className="h-10 object-contain rounded" />}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e7eb] text-[12px] font-medium cursor-pointer bg-[#f9fafb]">
                    <Upload className="w-3.5 h-3.5" /> Subir logo
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleUploadBrandFile(e, 'logo_url')} />
                  </label>
                </div>

                <div className="rounded-xl border border-[#e5e7eb] p-3 space-y-2">
                  <div className="text-[12px] font-semibold">Favicon del navegador</div>
                  {siteForm.favicon_url && <img src={siteForm.favicon_url} alt="Favicon" className="w-8 h-8 object-contain rounded" />}
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e5e7eb] text-[12px] font-medium cursor-pointer bg-[#f9fafb]">
                    <Upload className="w-3.5 h-3.5" /> Subir favicon
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => void handleUploadBrandFile(e, 'favicon_url')} />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input type="color" value={siteForm.primary_color || '#b8336a'} onChange={(e) => setSiteForm({ ...siteForm, primary_color: e.target.value })} className="w-10 h-10 rounded-lg border border-[#d1d5db]" />
                <span className="text-[13px] text-[#5f6672]">Color de marca</span>
              </div>
            </>
          )}
          {tab === 'about' && (
            <>
              <input type="text" value={siteForm.about_title || ''} onChange={(e) => setSiteForm({ ...siteForm, about_title: e.target.value })} placeholder="Título Conócenos" className="w-full h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              <textarea rows={4} value={siteForm.about_content || ''} onChange={(e) => setSiteForm({ ...siteForm, about_content: e.target.value })} placeholder="Historia" className="w-full p-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              <textarea rows={3} value={siteForm.about_highlights_text || ''} onChange={(e) => setSiteForm({ ...siteForm, about_highlights_text: e.target.value })} placeholder="Diferenciales (1 por línea)" className="w-full p-3 rounded-lg border border-[#d1d5db] text-[14px]" />
            </>
          )}
          {tab === 'contact' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" value={siteForm.contact_address || ''} onChange={(e) => setSiteForm({ ...siteForm, contact_address: e.target.value })} placeholder="Dirección" className="sm:col-span-2 h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                <input type="text" value={siteForm.contact_phone || ''} onChange={(e) => setSiteForm({ ...siteForm, contact_phone: e.target.value })} placeholder="Teléfono" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                <input type="email" value={siteForm.contact_email || ''} onChange={(e) => setSiteForm({ ...siteForm, contact_email: e.target.value })} placeholder="Correo" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                <input type="text" value={siteForm.contact_hours || ''} onChange={(e) => setSiteForm({ ...siteForm, contact_hours: e.target.value })} placeholder="Horarios" className="sm:col-span-2 h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
              </div>

              <div className="pt-3 border-t border-[#e5e7eb] space-y-2.5">
                <div className="text-[13px] font-semibold">Redes Sociales (Footer del Portal)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input type="url" value={siteForm.instagram_url || ''} onChange={(e) => setSiteForm({ ...siteForm, instagram_url: e.target.value })} placeholder="Instagram URL (https://instagram.com/...)" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                  <input type="url" value={siteForm.facebook_url || ''} onChange={(e) => setSiteForm({ ...siteForm, facebook_url: e.target.value })} placeholder="Facebook URL (https://facebook.com/...)" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                  <input type="url" value={siteForm.tiktok_url || ''} onChange={(e) => setSiteForm({ ...siteForm, tiktok_url: e.target.value })} placeholder="TikTok URL (https://tiktok.com/@...)" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                  <input type="text" value={siteForm.whatsapp_number || ''} onChange={(e) => setSiteForm({ ...siteForm, whatsapp_number: e.target.value })} placeholder="WhatsApp (ej. +5215512345678)" className="h-10 px-3 rounded-lg border border-[#d1d5db] text-[14px]" />
                </div>
              </div>
            </div>
          )}
          <button type="submit" className="h-10 px-5 rounded-lg bg-[#111827] text-white text-[13px] font-semibold cursor-pointer">Guardar y publicar portal</button>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-[15px] font-semibold">Servicios ({data.services.length})</h2>
              <button onClick={() => setSvcOpen(true)} className="h-8 px-3 rounded-lg bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><Plus className="w-3.5 h-3.5" /> Agregar</button>
            </div>
            {data.services.map((s: any) => (
              <div key={s.id} className="py-2 border-b border-[#f2f2f2] flex justify-between items-center text-[13px]">
                <div className="flex items-center gap-2.5">
                  <img src={s.image_url || '/images/demo/service-hair.jpg'} alt={s.name} className="w-9 h-9 rounded-md object-cover border border-[#e5e7eb]" />
                  <span>{s.name} ({s.duration_minutes} min)</span>
                </div>
                <span className="font-semibold tabular-nums">{formatMoney(s.price_cents)}</span>
              </div>
            ))}
          </div>
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="text-[15px] font-semibold">Productos ({data.products.length})</h2>
              <button onClick={() => setProdOpen(true)} className="h-8 px-3 rounded-lg bg-[#111827] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"><Plus className="w-3.5 h-3.5" /> Agregar</button>
            </div>
            {data.products.map((p: any) => (
              <div key={p.id} className="py-2 border-b border-[#f2f2f2] flex justify-between items-center text-[13px]">
                <div className="flex items-center gap-2.5">
                  <img src={p.image_url || '/images/demo/product-care.jpg'} alt={p.name} className="w-9 h-9 rounded-md object-cover border border-[#e5e7eb]" />
                  <span>{p.name}</span>
                </div>
                <span className="font-semibold tabular-nums">{formatMoney(p.price_cents)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <BottomSheet open={svcOpen} onClose={() => setSvcOpen(false)} title="Nuevo servicio">
        <form onSubmit={createService} className="space-y-3">
          <input type="text" required placeholder="Nombre" value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Minutos" value={svcForm.duration_minutes} onChange={(e) => setSvcForm({ ...svcForm, duration_minutes: Number(e.target.value) })} className="h-10 px-3 rounded-lg border border-[#d1d5db]" />
            <input type="number" placeholder="Precio ($)" value={svcForm.price_dollars} onChange={(e) => setSvcForm({ ...svcForm, price_dollars: e.target.value })} className="h-10 px-3 rounded-lg border border-[#d1d5db]" />
          </div>
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar</button>
        </form>
      </BottomSheet>

      <BottomSheet open={prodOpen} onClose={() => setProdOpen(false)} title="Nuevo producto">
        <form onSubmit={createProduct} className="space-y-3">
          <input type="text" required placeholder="Nombre" value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <input type="number" placeholder="Precio ($)" value={prodForm.price_dollars} onChange={(e) => setProdForm({ ...prodForm, price_dollars: e.target.value })} className="w-full h-10 px-3 rounded-lg border border-[#d1d5db]" />
          <button type="submit" className="w-full h-11 rounded-xl bg-[#111827] text-white font-semibold cursor-pointer">Guardar</button>
        </form>
      </BottomSheet>
    </div>
  );
}
