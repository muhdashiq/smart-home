import { createClient, processLock } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { sessionStorage } from './secure-session.mjs';

// Supabase's PKCE flow uses WebCrypto. Hermes versions with partial
// WebCrypto support get secure randomness and SHA-256 from the native module.
globalThis.crypto ??= {};
globalThis.crypto.getRandomValues ??= Crypto.getRandomValues;
globalThis.crypto.subtle ??= { digest: Crypto.digest };

const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const storage = sessionStorage({
  get: (key) => SecureStore.getItemAsync(key, options),
  set: (key, value) => SecureStore.setItemAsync(key, value, options),
  remove: (key) => SecureStore.deleteItemAsync(key, options),
}, Crypto.randomUUID);

export const regions = [
  { id: 'EU', name: 'European Union', url: process.env.EXPO_PUBLIC_EU_URL,
    key: process.env.EXPO_PUBLIC_EU_PUBLISHABLE_KEY, providers: process.env.EXPO_PUBLIC_EU_PROVIDERS },
  { id: 'US', name: 'United States', url: process.env.EXPO_PUBLIC_US_URL,
    key: process.env.EXPO_PUBLIC_US_PUBLISHABLE_KEY, providers: process.env.EXPO_PUBLIC_US_PROVIDERS },
].filter((item) => item.url && item.key);

export function regionalClient(region) {
  const endpoint = new URL(region.url);
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || endpoint.pathname !== '/') {
    throw new Error('Configure the HTTPS origin of the regional project.');
  }
  if (!region.key.startsWith('sb_publishable_')) throw new Error('Configure the publishable project key.');
  const key = 'home-display.' + region.id + '.' + endpoint.hostname + '.' + (endpoint.port || '443');
  return createClient(endpoint.origin, region.key, {
    auth: { storage, storageKey: key, flowType: 'pkce', persistSession: true,
      autoRefreshToken: true, detectSessionInUrl: false, lock: processLock },
    db: { schema: 'home_display' },
  });
}

export async function providerSignIn(client, provider) {
  const redirectTo = 'homedisplaycompanion://auth/callback';
  const { data, error } = await client.auth.signInWithOAuth({
    provider, options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  const outcome = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (outcome.type !== 'success') return;
  const callback = new URL(outcome.url);
  if (callback.protocol !== 'homedisplaycompanion:' || callback.host !== 'auth' || callback.pathname !== '/callback') {
    throw new Error('The sign-in response did not match this Companion.');
  }
  const code = callback.searchParams.get('code');
  if (!code) throw new Error('The provider did not complete sign-in. Try again.');
  const exchange = await client.auth.exchangeCodeForSession(code);
  if (exchange.error) throw exchange.error;
}
