import { toDateKey } from '../domain/date';
import { createStore } from './store';

const store = createStore(toDateKey(new Date()));
export const useToday = store.use;
export const getToday = () => toDateKey(new Date());

/** 1분마다, 그리고 앱이 다시 보일 때 날짜를 확인한다. */
export function watchToday() {
  const check = () => store.set(getToday());
  setInterval(check, 60_000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
  window.addEventListener('focus', check);
  window.addEventListener('pageshow', check);
}
