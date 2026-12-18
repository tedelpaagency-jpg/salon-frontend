const API_URL = import.meta.env.VITE_API_URL || 'https://salon-api.tedelpa.com/api';

export function getToken(): string | null {
  return localStorage.getItem('salon_token');
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem('salon_token', token);
  else localStorage.removeItem('salon_token');
}

export function getImpersonatedAgencyId(): string | null {
  return localStorage.getItem('salon_agency_id');
}

export function setImpersonatedAgencyId(id: number | null) {
  if (id) localStorage.setItem('salon_agency_id', String(id));
  else localStorage.removeItem('salon_agency_id');
}

export function getCurrentBranchId(): string | null {
  return localStorage.getItem('salon_branch_id');
}

export function setCurrentBranchId(id: number | null) {
  if (id) localStorage.setItem('salon_branch_id', String(id));
  else localStorage.removeItem('salon_branch_id');
}

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: unknown } = {}
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const agencyId = getImpersonatedAgencyId();
  if (agencyId) headers['X-Agency-Id'] = agencyId;

  const branchId = getCurrentBranchId();
  if (branchId) headers['X-Branch-Id'] = branchId;

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Error en la petición');
  }
  return data as T;
}

export async function uploadImage(
  file: File,
  folder: 'avatars' | 'sessions' | 'branding' | 'portal' = 'portal'
): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('folder', folder);

  const headers: Record<string, string> = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const agencyId = getImpersonatedAgencyId();
  if (agencyId) headers['X-Agency-Id'] = agencyId;

  const res = await fetch(`${API_URL}/upload`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    throw new Error(data.message || 'No se pudo subir la imagen');
  }
  return data.url as string;
}

export async function publicUploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_URL}/public/upload`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    throw new Error(data.message || 'No se pudo subir el comprobante');
  }
  return data.url as string;
}
