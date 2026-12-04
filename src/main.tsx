import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if ('serviceWorker' in navigator) {
  try {
    registerSW({
      immediate: true,
      onRegisterError() {
        // Ignore service worker registration errors inside restricted preview contexts
      },
    });
  } catch {
    // Ignore unsupported service worker environments
  }
}

createRoot(document.getElementById('root')!).render(<App />);
