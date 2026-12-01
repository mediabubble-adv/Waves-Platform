import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { App } from './App';
import { bindRouter, syncFromHistory } from './router';
import './styles.css';
import './home-destination.css';
import './motion.css';
import './wave-transition';
import './transition';
import './effects';

// The app root owns the current path, so pages change without a full reload.
function Root() {
  const [pathname, setPathname] = useState(() => window.location.pathname + window.location.search);

  useEffect(() => {
    // flushSync makes the new page commit inside the View Transition, so the snapshot is correct.
    bindRouter(path => flushSync(() => setPathname(path)));
    const onPopState = () => syncFromHistory();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return <App pathname={pathname} />;
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode><Root /></React.StrictMode>,
);
