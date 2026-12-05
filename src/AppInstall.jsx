import React, { useEffect, useId, useState } from 'react';

let pendingPrompt;
let installed = false;

// Each document represents one app. Listen before its lazy-loaded sign-in UI mounts.
export function initializeInstall({ scope, registerWorker }) {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    pendingPrompt = undefined;
  });
  if (registerWorker && window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register(scope + 'sw.js', { scope }).catch(error => {
      console.warn('Offline support could not start.', error);
    });
  }
}

function isInstalled() {
  return installed || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function installInstructions(name) {
  if (!window.isSecureContext) return 'Open ' + name + ' over HTTPS or on localhost to install it.';
  const appleMobile = /iPhone|iPod|iPad/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (appleMobile) return 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if shown, then tap Add.';
  if (/Android/i.test(navigator.userAgent)) return 'In Chrome, open the browser menu. Tap Install and create shortcut, Add to Home screen, or Install app, then choose Install if prompted.';
  return 'In Chrome or Edge, open the browser menu and choose the option to install this page as an app. In Safari on Mac, choose File → Add to Dock.';
}

export default function AppInstall({ name }) {
  const [hidden, setHidden] = useState(isInstalled);
  const [instructions, setInstructions] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const instructionsId = useId();

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)');
    const sync = () => setHidden(isInstalled());
    window.addEventListener('appinstalled', sync);
    displayMode.addEventListener?.('change', sync);
    sync();
    return () => {
      window.removeEventListener('appinstalled', sync);
      displayMode.removeEventListener?.('change', sync);
    };
  }, []);

  async function install() {
    const prompt = pendingPrompt;
    if (!prompt) {
      setInstructions(open => !open);
      return;
    }
    pendingPrompt = undefined;
    setPrompting(true);
    setInstructions(false);
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setHidden(true);
    } catch {
      setInstructions(true);
    } finally {
      setPrompting(false);
    }
  }

  if (hidden) return null;
  return <div className="app-install">
    <button type="button" onClick={install} disabled={prompting} aria-expanded={instructions} aria-controls={instructionsId}>
      Install {name}
    </button>
    <p id={instructionsId} hidden={!instructions} role="status">{instructions && installInstructions(name)}</p>
  </div>;
}
