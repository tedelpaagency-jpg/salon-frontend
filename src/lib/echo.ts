import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { getToken } from '@/lib/api';

declare global {
  interface Window {
    Pusher: typeof Pusher;
  }
}

window.Pusher = Pusher;

const API_URL = import.meta.env.VITE_API_URL || 'https://salon-api.tedelpa.com/api';

export function createEchoClient(): Echo<'reverb'> | null {
  const token = getToken();
  if (!token) return null;

  const scheme = import.meta.env.VITE_REVERB_SCHEME || 'https';
  const port = Number(import.meta.env.VITE_REVERB_PORT || (scheme === 'https' ? 443 : 8080));

  return new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY || 'salon-reverb-key',
    wsHost: import.meta.env.VITE_REVERB_HOST || 'salon-api.tedelpa.com',
    wsPort: port,
    wssPort: port,
    forceTLS: scheme === 'https',
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    },
  });
}
