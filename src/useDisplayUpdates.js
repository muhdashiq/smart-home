import { useEffect } from 'react';

const buildMeta = 'meta[name="home-display-build"]';
const checkInterval = 60_000;

export function useDisplayUpdates() {
  useEffect(() => {
    const currentBuild = document.querySelector(buildMeta)?.content;
    if (!currentBuild) return undefined;

    let pending;
    function checkForUpdate() {
      if (pending) return;

      const request = new XMLHttpRequest();
      pending = request;
      request.open('GET', window.location.pathname + window.location.search);
      request.setRequestHeader('Cache-Control', 'no-cache');
      request.responseType = 'document';
      request.timeout = 10_000;
      request.onload = () => {
        if (request.status < 200 || request.status >= 300) return;
        const availableBuild = request.response?.querySelector(buildMeta)?.content;
        if (availableBuild && availableBuild !== currentBuild) window.location.reload();
      };
      request.onloadend = () => { pending = undefined; };
      request.send();
    }

    const timer = window.setInterval(checkForUpdate, checkInterval);
    window.addEventListener('focus', checkForUpdate);
    window.addEventListener('online', checkForUpdate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', checkForUpdate);
      window.removeEventListener('online', checkForUpdate);
      pending?.abort();
    };
  }, []);
}
