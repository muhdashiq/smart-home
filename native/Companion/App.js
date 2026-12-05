import React, { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, ScrollView, Text } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Action, Field, s } from './ui';
import { DisplaySettings } from './DisplaySettings';
import { providerSignIn, regionalClient, regions } from './client';

function Login({ client, region }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function perform(work) {
    setBusy(true);
    setMessage('');
    try { await work(); } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  function emailLogin() {
    return perform(async () => {
      const credentials = { email: email.trim(), password };
      const response = signup ? await client.auth.signUp(credentials) : await client.auth.signInWithPassword(credentials);
      if (response.error) throw response.error;
      if (signup && !response.data.session) {
        setPassword('');
        setSignup(false);
        setMessage('Check your email to confirm your account, then sign in.');
      }
    });
  }
  const providers = (region.providers || '').split(',').map((p) => p.trim());
  return <>
    <Text style={s.heading} accessibilityRole="header">{signup ? 'Create an account' : 'Sign in'}</Text>
    <Text style={s.detail}>{region.name}</Text>
    <Field label="Email" autoCapitalize="none" autoCorrect={false} autoComplete="email"
      keyboardType="email-address" value={email} onChangeText={setEmail} />
    <Field label="Password" secureTextEntry autoComplete={signup ? 'new-password' : 'current-password'}
      value={password} onChangeText={setPassword} />
    <Action title={signup ? 'Create account' : 'Sign in'} disabled={busy || !email.trim() || !password} onPress={emailLogin} />
    <Action title={signup ? 'Use an existing account' : 'Create an account'} secondary disabled={busy}
      onPress={() => { setSignup(!signup); setMessage(''); }} />
    {['apple', 'google'].filter((p) => providers.includes(p)).map((provider) =>
      <Action key={provider} secondary disabled={busy}
        title={provider === 'apple' ? 'Continue with Apple' : 'Continue with Google'}
        onPress={() => perform(() => providerSignIn(client, provider))} />)}
    {!!message && <Text accessibilityRole="alert" style={s.detail}>{message}</Text>}
  </>;
}

function Households({ client, region }) {
  const [homes, setHomes] = useState(null);
  const [selected, setSelected] = useState(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    client.from('households').select('id,name,region').order('name').then(({ data, error }) => {
      if (!active) return;
      if (error) setMessage(error.message);
      else { setHomes(data); setMessage(''); }
    });
    return () => { active = false; };
  }, [client, reload]);
  async function create() {
    setBusy(true);
    setMessage('');
    try {
      const result = await client.rpc('create_household', { name: name.trim(), region: region.id });
      if (result.error) throw result.error;
      setSelected({ id: result.data, name: name.trim() });
      setName('');
      setReload((n) => n + 1);
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <>
    <Text style={s.heading} accessibilityRole="header">{selected ? selected.name : 'Your households'}</Text>
    <Text style={s.detail}>{region.name}</Text>
    {selected ? <><DisplaySettings key={selected.id} client={client} household={selected.id} />
      <Action secondary title="Switch household" onPress={() => {
      setSelected(null); setReload((n) => n + 1);
    }} /></> : <>
      {homes === null && !message && <ActivityIndicator accessibilityLabel="Loading households" />}
      {homes?.map((home) => <Action key={home.id} secondary title={home.name} onPress={() => setSelected(home)} />)}
      <Field label="New household name" value={name} onChangeText={setName} />
      <Action title="Create household" onPress={create} disabled={busy || !name.trim()} />
    </>}
    {!!message && <><Text accessibilityRole="alert" style={s.detail}>{message}</Text>
      <Action secondary title="Reload households" onPress={() => setReload((n) => n + 1)} /></>}
  </>;
}

function RegionalScreen({ region, leave }) {
  const [configured] = useState(() => {
    try { return { client: regionalClient(region) }; } catch (error) { return { error: error.message }; }
  });
  const { client } = configured;
  const [session, setSession] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, current) => setSession(current));
    const refresh = (state) => {
      if (state === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    };
    refresh(AppState.currentState);
    const lifecycle = AppState.addEventListener('change', refresh);
    return () => { data.subscription.unsubscribe(); lifecycle.remove(); client.auth.stopAutoRefresh(); };
  }, [client]);
  async function signOut() {
    const response = await client.auth.signOut({ scope: 'local' });
    if (response.error) setError(response.error.message);
  }
  return <>
    {configured.error ? <Text accessibilityRole="alert">{configured.error}</Text>
      : session === undefined ? <ActivityIndicator accessibilityLabel="Restoring session" />
      : session ? <Households key={session.user.id} client={client} region={region} />
      : <Login client={client} region={region} />}
    {session && <Action secondary title="Sign out" onPress={signOut} />}
    {!!error && <Text accessibilityRole="alert">{error}</Text>}
    <Action secondary title="Choose region" onPress={leave} />
  </>;
}

export default function App() {
  const [region, setRegion] = useState(null);
  return <SafeAreaProvider><SafeAreaView style={s.screen}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {region ? <RegionalScreen key={region.id} region={region} leave={() => setRegion(null)} /> : <>
        <Text style={s.heading} accessibilityRole="header">Choose your household region</Text>
        <Text style={s.detail}>Sign in where your household is stored, or choose where to create one.</Text>
        {regions.map((item) => <Action title={item.name} key={item.id} onPress={() => setRegion(item)} />)}
        {!regions.length && <Text accessibilityRole="alert">No regional service is configured for this build.</Text>}
      </>}
    </ScrollView>
  </SafeAreaView></SafeAreaProvider>;
}
