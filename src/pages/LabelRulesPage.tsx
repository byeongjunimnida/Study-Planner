import { Link } from 'react-router-dom';
import { PrevIcon } from '../components/common/Icons';
import { cleanLabel } from '../domain/label';

const EXAMPLES = ['독해(23p)', '수학 문제집(1~3단원) 풀이', '단어 암기'];

export function LabelRulesPage() {
  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="설정으로" to="/settings"><PrevIcon /></Link>
        <h1>라벨 규칙</h1>
      </header>
      <div className="settings-text">
        <p>시간표의 계획 블록에는 이름(라벨)이 붙어요.</p>
        <h2>괄호 안의 내용은 빼고 보여요</h2>
        <ul>{EXAMPLES.map((t) => <li key={t}>{t} → <strong>{cleanLabel(t)}</strong></li>)}</ul>
        <h2>이름이 정해지는 방법</h2>
        <ul>
          <li>할 일을 끌어다 놓거나, 할 일을 골라 계획 펜으로 그리면 할 일의 내용이 들어가요.</li>
          <li>카테고리만 골라 그리면 카테고리 이름이 들어가요.</li>
          <li>생활이나 여가를 골라 그리면 식사, 친구처럼 무엇을 할지 고를 수 있어요. 그냥 닫으면 카테고리 이름이 들어가요.</li>
          <li>블록을 탭하면 이름을 고칠 수 있어요.</li>
        </ul>
        <h2>칸이 좁을 때</h2>
        <ul>
          <li>글씨를 조금 줄여서 보여주고, 그래도 안 들어가면 숨겨요. 블록을 탭하면 전체 이름이 보여요.</li>
          <li>블록이 여러 줄로 나뉘면 첫 줄에 보여요. 첫 줄에 안 들어갈 때만 다음 줄로 넘어가요.</li>
        </ul>
      </div>
    </div>
  );
}
