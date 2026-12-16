import { useState } from 'react';
import { repo } from '../../db/repo';
import { formatDate } from '../../domain/date';
import { formatMonth } from '../../domain/month';
import { resetScope, type ResetPeriod } from '../../domain/reset';
import { clearHistory } from '../../state/history';
import { useToday } from '../../state/today';
import { ConfirmDialog, Dialog } from '../common/Dialog';

const NAME = { week: '이번 주', month: '이번 달' } as const;

export function ResetSection() {
  const today = useToday();
  const [asking, setAsking] = useState<ResetPeriod | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const scope = asking && resetScope(asking, today);

  const run = async (period: ResetPeriod) => {
    clearHistory();
    try {
      await repo.reset(resetScope(period, today));
      setNotice(`${NAME[period]} 기록을 모두 지웠어요.`);
    } catch {
      setNotice('지우지 못했어요. 기록은 그대로 남아 있습니다.');
    }
  };

  return (
    <>
      <h2 className="group">초기화</h2>
      <ul className="settings-list">
        {(['week', 'month'] as const).map((p) => (
          <li key={p}>
            <span className="grow">{NAME[p]} 초기화<small>{p === 'week' ? '월요일부터 일요일까지' : '1일부터 말일까지'}</small></span>
            <button type="button" className="danger" onClick={() => setAsking(p)}>초기화</button>
          </li>
        ))}
      </ul>
      {asking && scope && (
        <ConfirmDialog
          title={`${NAME[asking]} 초기화`}
          message={`${scope.month ? formatMonth(scope.month) : `${formatDate(scope.from)} ~ ${formatDate(scope.to)}`}의 계획, 칠한 기록, 할 일, 손글씨, ${scope.month ? '총평, 월간 목표를' : '총평을'} 모두 지웁니다. 되돌릴 수 없으니 필요하면 먼저 백업해 주세요. 카테고리와 템플릿 같은 설정은 그대로 남아요.`}
          confirmLabel="모두 지우기"
          onConfirm={() => void run(asking)}
          onClose={() => setAsking(null)}
        />
      )}
      {notice && (
        <Dialog title="초기화" onClose={() => setNotice(null)}>
          <p>{notice}</p>
          <div className="dialog-actions"><button type="button" className="primary" onClick={() => setNotice(null)}>확인</button></div>
        </Dialog>
      )}
    </>
  );
}
