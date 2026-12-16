import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installPalmGuard } from './input/palm';
import { installZoomGuard } from './input/zoomGuard';
import { watchToday } from './state/today';
import { loadTools } from './state/tools';
import './styles/app.css';
import { applyTokens } from './styles/tokens';

applyTokens();
installPalmGuard();
installZoomGuard();
watchToday();
void loadTools();
// 브라우저가 저장 공간을 임의로 비우지 않도록 요청한다(https에서만 동작).
void navigator.storage?.persist?.();

// 길게 누르기에 브라우저 메뉴가 뜨지 않게 한다. 글 입력칸은 제외.
document.addEventListener('contextmenu', (e) => {
  if (!(e.target as Element).closest?.('input, textarea')) e.preventDefault();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
