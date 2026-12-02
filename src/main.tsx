import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Dev: HMR parcial duplica singletons (EventBus, EraManager, windowStore) e deixa
// Phaser e React dessincronizados (ex.: pop-up sólido mas invisível). Recarrega tudo.
if (import.meta.hot) {
  import.meta.hot.on('vite:beforeUpdate', () => window.location.reload());
}

// Dev: acesso aos singletons reais para testes/capturas automatizadas (não existe no build de produção).
if (import.meta.env.DEV) {
  void Promise.all([import('./core/EraManager'), import('./core/EventBus')]).then(([era, bus]) => {
    (window as unknown as { __ERAS__: unknown }).__ERAS__ = { EraManager: era.EraManager, EventBus: bus.EventBus };
  });
}

// Dev no celular: Eruda mostra console/erros na própria tela (útil no iPhone, sem Mac para depurar o Safari).
// Só carrega em telas de toque no modo dev — nunca entra no build de produção.
if (import.meta.env.DEV && window.matchMedia('(pointer: coarse)').matches) {
  void import('eruda').then(({ default: eruda }) => eruda.init());
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
