import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(orientation: landscape)');
const subscribe = (fn: () => void) => {
  query.addEventListener('change', fn);
  return () => query.removeEventListener('change', fn);
};
/** 가로로 들고 있으면 두 장을 펼쳐 보여준다. */
export const useLandscape = () => useSyncExternalStore(subscribe, () => query.matches);

/** 설정에서 돌아갈 화면 */
let place = '/';
export const rememberPlace = (path: string) => { place = path; };
export const lastPlace = () => place;
