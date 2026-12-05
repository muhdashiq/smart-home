import React, { useEffect, useState } from 'react';
import { householdRequest } from './household';

export default function GuestNetworkSettings({ device }) {
  const endpoint = 'guest-wifi?device='+encodeURIComponent(device.id);
  const [configured,setConfigured] = useState(false);
  const [ssid,setSsid] = useState('');
  const [security,setSecurity] = useState('WPA');
  const [password,setPassword] = useState('');
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    let active=true;
    householdRequest(endpoint).then(result=>{if(active)setConfigured(result.configured);})
      .catch(error=>{if(active)setMessage(error.message);});
    return ()=>{active=false;};
  },[endpoint]);
  async function change(method) {
    setBusy(true);
    try {
      const result = await householdRequest(endpoint,method,method==='POST'?{ssid,security,password:security==='open'?'':password}:undefined);
      setConfigured(result.configured);
      setPassword('');
      setMessage(result.configured?'Network shared with '+device.name+'.':'Guest network removed.');
    } catch(error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <details><summary>Guest Wi-Fi</summary><form className="edit-form" onSubmit={e=>{e.preventDefault();change('POST');}}>
    <p>The Guest Wi-Fi widget on {device.name} shows a join code to anyone who can see this display.</p>
    <label>Guest network name<input required maxLength={32} value={ssid} autoComplete="off" onChange={e=>setSsid(e.target.value)}/></label>
    <label>Security<select value={security} onChange={e=>setSecurity(e.target.value)}><option value="WPA">WPA/WPA2 personal</option><option value="open">Open guest network</option></select></label>
    {security==='WPA' && <label>Guest network password<input required minLength={8} maxLength={64} type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}
    <button disabled={busy || !device.connected}>Share with {device.name}</button>
    {configured && <button type="button" disabled={busy} onClick={()=>change('DELETE')}>Remove guest network</button>}
    {message && <p role="status">{message}</p>}
  </form></details>;
}
