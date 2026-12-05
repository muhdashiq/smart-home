import React, { useEffect, useState } from 'react';

let pendingPrompt;
let installed = false;

// Capture the browser's one-time event even while Planner is loading or locked.
export function initializePrepareApp() {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pendingPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    pendingPrompt = undefined;
  });
  if (window.isSecureContext && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/prepare/sw.js').catch(error => {
      console.warn('Prepare offline support could not start.', error);
    });
  }
}

function isInstalled() {
  return installed || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

export default function PrepareInstall() {
  const [hidden, setHidden] = useState(isInstalled);
  const [instructions, setInstructions] = useState(false);
  useEffect(() => {
    const onInstalled = () => setHidden(true);
    window.addEventListener('appinstalled', onInstalled);
    return () => window.removeEventListener('appinstalled', onInstalled);
  }, []);

  async function install() {
    const prompt = pendingPrompt;
    if (!prompt) {
      setInstructions(!instructions);
      return;
    }
    pendingPrompt = undefined;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') setHidden(true);
    } catch {
      setInstructions(true);
    }
  }

  if (hidden) return null;
  return <div>
    <button type="button" onClick={install} aria-expanded={instructions}>Install Prepare</button>
    {instructions && <p role="status">{window.isSecureContext
      ? 'On iPhone or iPad, open Prepare in Safari and choose Share → Add to Home Screen. In other supported browsers, open the browser menu and choose Install app or Add to Home screen.'
      : 'Open Prepare over HTTPS or on localhost to install it.'}</p>}
  </div>;
}
