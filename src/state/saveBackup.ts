import { repo } from '../db/repo';
import { getToday } from './today';

/** 모든 기록을 JSON 파일로 내려받는다. */
export async function saveBackupFile() {
  const blob = new Blob([JSON.stringify(await repo.exportBackup())], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `공부플래너-백업-${getToday()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
