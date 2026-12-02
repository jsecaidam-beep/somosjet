import { createClient } from './vendor/supabase.js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storageKey: 'jet-ciberwrapped-auth-v1' },
  realtime: { params: { eventsPerSecond: 5 } }
});

const ROOM_KEY = 'jet-ciberwrapped-room-v1';
let activeRoom = localStorage.getItem(ROOM_KEY) || null;
let lastState = null;
let channel = null;
let channelRoom = null;
let pollTimer = null;
let refreshPromise = null;
let initialized = false;
let generation = 0;
let activeUser = null;
const listeners = new Set();
const authListeners = new Set();

function notifyConnection(status) {
  window.dispatchEvent(new CustomEvent('ciberwrapped:connection', { detail: { status, at: Date.now() } }));
}

function remember(state) {
  if (state?.room?.id) {
    activeRoom = state.room.id;
    localStorage.setItem(ROOM_KEY, activeRoom);
  }
  lastState = state;
  if (listeners.size) connectRealtime();
  return state;
}

function readableError(error, write = false) {
  if (!navigator.onLine) return new Error(write
    ? 'No hay conexión. Tu envío no está confirmado. Conserva lo que escribiste y vuelve a intentarlo al reconectar.'
    : 'Sin conexión. Los resultados pueden estar desactualizados.');
  const message = String(error?.message || error || 'No pudimos conectar.');
  if (/anonymous sign-ins are disabled/i.test(message)) return new Error('El ingreso sin registro todavía debe habilitarse en Supabase. Avísale a la facilitación.');
  if (/email address not authorized|email rate limit|over_email_send_rate_limit/i.test(message)) return new Error('El envío de enlaces por correo no está habilitado para esta dirección. Usa tu contraseña de facilitación o solicita ayuda a JET.');
  if (/invalid login credentials/i.test(message)) return new Error('Revisa tu correo y contraseña. El acceso de facilitación debe estar habilitado previamente.');
  if (/AbortError|timeout|timed out|fetch|NetworkError|Load failed/i.test(message)) return new Error(write
    ? 'No pudimos confirmar el envío. Revisa tus respuestas guardadas antes de volver a enviarlo.'
    : 'No pudimos actualizar. Intentaremos de nuevo cuando haya conexión.');
  return new Error(message.replace(/^ERROR:\s*/i, ''));
}

async function rpc(name, args, write = false, keepState = true) {
  const startedGeneration = generation;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    if (!navigator.onLine) throw new Error('NetworkError');
    const { data, error } = await client.rpc(name, args).abortSignal(controller.signal);
    if (startedGeneration !== generation) throw new Error('La sesión cambió. Actualiza para continuar.');
    if (error) throw error;
    notifyConnection('connected');
    return keepState ? remember(data) : data;
  } catch (error) {
    notifyConnection(navigator.onLine ? 'reconnecting' : 'offline');
    throw readableError(error, write);
  } finally { clearTimeout(timeout); }
}

async function currentState() {
  const { data: { session } } = await client.auth.getSession();
  if (!session) return remember({ role: 'guest', room: null, rooms: [], data: {}, counts: {} });
  const projection = /^#(pantalla|wrapped)(?:$|[?&/])/.test(location.hash);
  if (projection && activeRoom) return rpc('cw_projection', { room_id: activeRoom });
  return rpc('cw_state', { room_id: activeRoom });
}

async function refresh() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = currentState().then(state => {
    listeners.forEach(callback => callback(state));
    return state;
  }).catch(error => {
    window.dispatchEvent(new CustomEvent('ciberwrapped:error', { detail: { message: error.message } }));
  }).finally(() => { refreshPromise = null; });
  return refreshPromise;
}

function connectRealtime() {
  if (!activeRoom || !listeners.size || channelRoom === activeRoom) return;
  if (channel) client.removeChannel(channel);
  channelRoom = activeRoom;
  channel = client.channel(`ciberwrapped-room-${activeRoom}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'cw_events', filter: `id=eq.${activeRoom}` }, refresh)
    .subscribe(status => {
      notifyConnection(status === 'SUBSCRIBED' ? 'connected' : status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' ? 'reconnecting' : 'connecting');
      if (status === 'SUBSCRIBED') refresh();
    });
}

const api = {
  async init() {
    const { data: { session }, error } = await client.auth.getSession();
    if (error) throw readableError(error);
    activeUser = session?.user?.id || null;
    if (!initialized) {
      initialized = true;
      client.auth.onAuthStateChange((event, nextSession) => {
        // Keep asynchronous API calls out of Supabase's auth callback lock.
        queueMicrotask(() => {
          const nextUser = nextSession?.user?.id || null;
          if (nextUser !== activeUser) {
            generation++;
            activeUser = nextUser;
            lastState = null;
          }
          authListeners.forEach(callback => callback(nextSession, event));
          if (listeners.size) refresh();
        });
      });
      window.addEventListener('online', () => { notifyConnection('reconnecting'); refresh(); });
      window.addEventListener('offline', () => notifyConnection('offline'));
      window.addEventListener('focus', () => { if (listeners.size) refresh(); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && listeners.size) refresh(); });
    }
    if (session && !session.user?.is_anonymous && new URLSearchParams(location.search).get('facilitar') === '1') {
      history.replaceState(null, '', `${location.pathname}#control`);
    }
    return session;
  },

  async session() {
    const { data: { session } } = await client.auth.getSession();
    return session;
  },

  async login(email, password) {
    const normalized = String(email || '').trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) throw new Error('Escribe un correo válido.');
    let result;
    if (password) {
      result = await client.auth.signInWithPassword({ email: normalized, password });
    } else {
      result = await client.auth.signInWithOtp({ email: normalized, options: {
        shouldCreateUser: false,
        emailRedirectTo: 'https://somosjet.me/ciberwrapped/?facilitar=1'
      } });
    }
    if (result.error) throw readableError(result.error);
    return result.data;
  },

  async logout() {
    generation++;
    activeUser = null;
    activeRoom = null; lastState = null;
    localStorage.removeItem(ROOM_KEY);
    if (channel) await client.removeChannel(channel);
    channel = null; channelRoom = null;
    activeRoom = null; lastState = null;
    localStorage.removeItem(ROOM_KEY);
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw readableError(error);
  },

  async join(payload) {
    if (!navigator.onLine) throw readableError(new Error('NetworkError'), true);
    const session = await api.session();
    if (!session) {
      const { error } = await client.auth.signInAnonymously();
      if (error) throw readableError(error);
    }
    return rpc('cw_join', { payload }, true);
  },

  async state() { return currentState(); },

  async selectRoom(id) {
    generation++;
    activeRoom = id || null;
    if (activeRoom) localStorage.setItem(ROOM_KEY, activeRoom);
    else localStorage.removeItem(ROOM_KEY);
    return currentState();
  },

  async act(action, payload = {}) {
    const state = await rpc('cw_act', { action, payload: { ...payload, room_id: activeRoom } }, true);
    listeners.forEach(callback => callback(state));
    return state;
  },

  async control(action, payload = {}) {
    const state = await rpc('cw_control', { action, payload: { ...payload, room_id: payload.room_id || activeRoom } }, true);
    listeners.forEach(callback => callback(state));
    return state;
  },

  subscribe(callback) {
    listeners.add(callback);
    connectRealtime();
    if (!pollTimer) pollTimer = setInterval(() => { if (!document.hidden && navigator.onLine && listeners.size) refresh(); }, 10000);
    return () => {
      listeners.delete(callback);
      if (!listeners.size) {
        if (channel) client.removeChannel(channel);
        channel = null; channelRoom = null;
        clearInterval(pollTimer); pollTimer = null;
      }
    };
  },

  onAuth(callback) { authListeners.add(callback); return () => authListeners.delete(callback); },
  async export() { return rpc('cw_control', { action: 'export', payload: { room_id: activeRoom } }, false, false); },
  getState() { return lastState; },
  get isOnline() { return navigator.onLine; }
};

export default api;
