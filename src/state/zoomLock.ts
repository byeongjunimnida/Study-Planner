import { createStore } from './store';

/** 플래너 종이의 확대 잠금. 앱을 열 때마다 잠긴 채로 시작한다. */
const store = createStore(true);
export const useZoomLock = store.use;
export const toggleZoomLock = () => store.set(!store.get());
