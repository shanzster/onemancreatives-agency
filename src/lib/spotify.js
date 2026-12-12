// Spotify, from the browser only: Authorization Code with PKCE (no server, no client secret), then "what is playing
// right now" polled every few seconds for the record player on the desk. The client id is Sean's own, pasted once in
// the Music view and kept in localStorage with the tokens.
import { useEffect, useState, useCallback } from 'react';

const KEY = 'seans-desk-spotify';
const SCOPES = 'user-read-currently-playing user-read-playback-state';
// Spotify accepts only https addresses or the loopback IP: a dev server on "localhost" is registered (and visited) as
// 127.0.0.1 instead. localStorage is per origin, so the client id travels across in the URL when we hop over.
const ON_LOCALHOST = window.location.hostname === 'localhost';
export const REDIRECT_URI = `${window.location.origin.replace('//localhost', '//127.0.0.1')}${window.location.pathname}`;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (patch) => { const next = { ...load(), ...patch }; localStorage.setItem(KEY, JSON.stringify(next)); return next; };
export const getClientId = () => load().clientId || '';
export const setClientId = (id) => save({ clientId: id.trim() });
export const isConnected = () => !!load().refresh;

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function challenge(verifier) { return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))); }
const randomString = (n) => b64url(crypto.getRandomValues(new Uint8Array(n)));

/** Send the browser to Spotify's consent page. Comes back to REDIRECT_URI with ?code=... */
export async function login() {
  const clientId = getClientId(); if (!clientId) throw new Error('no client id');
  if (ON_LOCALHOST) { window.location.assign(`${REDIRECT_URI}?cid=${encodeURIComponent(clientId)}#music`); return; }   // hop to 127.0.0.1 first
  const verifier = randomString(48); sessionStorage.setItem(`${KEY}-verifier`, verifier);
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, scope: SCOPES, code_challenge_method: 'S256', code_challenge: await challenge(verifier), redirect_uri: REDIRECT_URI });
  window.location.assign(`https://accounts.spotify.com/authorize?${q}`);
}
export function logout() { save({ access: null, refresh: null, exp: 0 }); }

async function tokenRequest(body) {
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body) });
  if (!r.ok) throw new Error(`token ${r.status}`);
  const j = await r.json();
  return save({ access: j.access_token, refresh: j.refresh_token || load().refresh, exp: Date.now() + (j.expires_in - 60) * 1000 });
}
/** On load: if Spotify sent us back with a code, trade it for tokens and clean the URL. */
export async function handleRedirect() {
  const q = new URLSearchParams(window.location.search), code = q.get('code'), cid = q.get('cid');
  if (cid && !code) { setClientId(cid); window.history.replaceState({}, '', REDIRECT_URI + '#music'); await login(); return false; }   // arrived from localhost: carry on
  if (!code) return false;
  const verifier = sessionStorage.getItem(`${KEY}-verifier`);
  window.history.replaceState({}, '', REDIRECT_URI + '#music');
  if (!verifier) return false;
  await tokenRequest({ client_id: getClientId(), grant_type: 'authorization_code', code, redirect_uri: REDIRECT_URI, code_verifier: verifier });
  return true;
}
async function accessToken() {
  const s = load();
  if (!s.refresh) return null;
  if (s.access && Date.now() < (s.exp || 0)) return s.access;
  return (await tokenRequest({ client_id: s.clientId, grant_type: 'refresh_token', refresh_token: s.refresh })).access;
}
/** What is playing: null when nothing is, else the track with its album art and play state. */
export async function nowPlaying() {
  const token = await accessToken(); if (!token) return null;
  const r = await fetch('https://api.spotify.com/v1/me/player/currently-playing', { headers: { Authorization: `Bearer ${token}` } });
  if (r.status === 204 || r.status === 404) return null;
  if (r.status === 401) { logout(); throw new Error('signed out'); }
  if (!r.ok) throw new Error(`spotify ${r.status}`);
  const j = await r.json(); const it = j.item; if (!it) return null;
  const album = it.album || it.show || {};
  return { id: it.id, title: it.name, artist: (it.artists || [{ name: album.publisher || '' }]).map((a) => a.name).join(', '), album: album.name || '', art: (album.images || [])[0]?.url || null, artSmall: (album.images || []).slice(-1)[0]?.url || null, isPlaying: !!j.is_playing, progress: j.progress_ms || 0, duration: it.duration_ms || 0, url: it.external_urls?.spotify || '' };
}

/** The desk's view of Spotify: connected or not, the current track (polled), and the controls the Music view needs. */
export function useSpotify() {
  const [clientId, setClient] = useState(getClientId());
  const [connected, setConnected] = useState(isConnected());
  const [track, setTrack] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(!!new URLSearchParams(window.location.search).get('code'));
  useEffect(() => { handleRedirect().then((ok) => { if (ok) setConnected(true); }).catch((e) => setError(e.message)).finally(() => setBusy(false)); }, []);
  useEffect(() => {
    if (!connected) { setTrack(null); return; }
    let alive = true, timer = 0;
    const tick = async () => {
      try { const t = await nowPlaying(); if (alive) { setTrack(t); setError(null); } }
      catch (e) { if (alive) { setError(e.message); if (!isConnected()) setConnected(false); } }
      if (alive) timer = setTimeout(tick, document.hidden ? 20000 : 5000);
    };
    tick();
    return () => { alive = false; clearTimeout(timer); };
  }, [connected]);
  const saveClient = useCallback((id) => { setClientId(id); setClient(id.trim()); }, []);
  const disconnect = useCallback(() => { logout(); setConnected(false); setTrack(null); }, []);
  return { clientId, setClientId: saveClient, connected, track, error, busy, login, logout: disconnect, redirectUri: REDIRECT_URI };
}
