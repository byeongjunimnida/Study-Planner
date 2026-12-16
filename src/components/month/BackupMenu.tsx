import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { repo } from '../../db/repo';
import { db } from '../../db/schema';
import { BackupError, parseBackup, type Backup } from '../../domain/backup';
import { toDateKey } from '../../domain/date';
import { clearHistory } from '../../state/history';
import { getToday } from '../../state/today';
import { loadTools } from '../../state/tools';
import { ConfirmDialog, Dialog } from '../common/Dialog';
import { Popover } from '../common/Popover';

async function saveFile() {
  const blob = new Blob([JSON.stringify(await repo.exportBackup())], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `공부플래너-백업-${getToday()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** ⋯ 메뉴: 설정, 백업 내보내기·가져오기 */
export function BackupMenu({ x, y, onClose }: { x: number; y: number; onClose: () => void }) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [notice, setNotice] = useState<{ title: string; text: string } | null>(null);

  const read = async (file: File | undefined) => {
    if (!file) return;
    try {
      setBackup(parseBackup(await file.text(), db.verno));
    } catch (e) {
      setNotice({ title: '가져오지 못했어요', text: e instanceof BackupError ? e.message : '파일을 여는 중 문제가 생겼어요.' });
    }
  };
  const restore = async (b: Backup) => {
    setNotice({ title: '가져오는 중이에요', text: '잠시만 기다려 주세요.' });
    try {
      await repo.importBackup(b);
      clearHistory();
      await loadTools();
      setNotice({ title: '가져오기 완료', text: '백업한 내용으로 모두 바꾸었어요.' });
    } catch {
      setNotice({ title: '가져오지 못했어요', text: '저장하는 중 문제가 생겨서 원래 데이터를 그대로 두었어요.' });
    }
  };
  const exportNow = () => {
    saveFile().then(onClose, () => setNotice({ title: '내보내지 못했어요', text: '백업 파일을 만드는 중 문제가 생겼어요.' }));
  };

  if (notice) {
    return (
      <Dialog title={notice.title} onClose={onClose}>
        <p>{notice.text}</p>
        <div className="dialog-actions"><button type="button" className="primary" onClick={onClose}>확인</button></div>
      </Dialog>
    );
  }
  if (backup) {
    const made = new Date(backup.exportedAt);
    const when = Number.isNaN(made.getTime()) ? '' : `${toDateKey(made)}에 만든 `;
    return (
      <ConfirmDialog
        title="백업 가져오기"
        message={`지금 이 기기의 기록을 모두 지우고 ${when}백업(하루 페이지 ${backup.tables.days.length}일치)으로 바꿉니다. 되돌릴 수 없으니 필요하면 먼저 백업 내보내기를 해 주세요.`}
        confirmLabel="모두 바꾸기"
        onConfirm={() => void restore(backup)}
        onClose={() => setBackup(null)}
      />
    );
  }
  return (
    <Popover x={x} y={y} onClose={onClose}>
      <div className="menu">
        <button type="button" onClick={() => navigate('/settings')}>설정</button>
        <button type="button" onClick={exportNow}>백업 내보내기</button>
        <button type="button" onClick={() => input.current?.click()}>백업 가져오기</button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" hidden onChange={(e) => void read(e.target.files?.[0])} />
    </Popover>
  );
}
