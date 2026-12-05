import React, { useEffect, useState } from 'react';
import { householdRequest } from '../../household';
const escape = text=>text.replace(/[\\;,:"]/g,'\\$&');

export default function GuestWifi({ sampleTime, pairedDevice }) {
  const [code,setCode] = useState(null);
  const [status,setStatus] = useState('Checking guest network…');
  useEffect(()=>{
    setCode(null);
    if (sampleTime || !pairedDevice) return;
    let active=true;
    let timer;
    async function load() {
      try {
        const {network} = await householdRequest('guest-wifi?expected='+encodeURIComponent(pairedDevice));
        if (!active) return;
        if (network) {
          const {default:QR} = await import('qrcode');
          const payload='WIFI:T:'+(network.security==='open'?'nopass':'WPA')+';S:'+escape(network.ssid)+';P:'+escape(network.password)+';;';
          const image=await QR.toDataURL(payload,{width:400,margin:4});
          if (active) setCode({ssid:network.ssid,image});
        } else {
          setCode(null);
          setStatus('Share a guest network with this display from Companion.');
        }
      } catch {
        if(active){setCode(null);setStatus('Guest network unavailable.');}
      }
      if(active)timer=setTimeout(load,15000);
    }
    load();
    return ()=>{active=false;clearTimeout(timer);};
  },[sampleTime,pairedDevice]);
  return <section className="panel board-widget"><h2>Guest Wi-Fi</h2>{code && pairedDevice && !sampleTime
    ? <><img style={{objectFit:'contain',minHeight:0,maxWidth:'100%',flex:1}} src={code.image} alt={'Scan to join '+code.ssid}/><strong>{code.ssid}</strong></>
    : <p>{sampleTime || !pairedDevice?'The join code appears on the paired display.':status}</p>}</section>;
}
