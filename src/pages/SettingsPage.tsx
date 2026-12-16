import { Link } from 'react-router-dom';
import { NextIcon, PrevIcon } from '../components/common/Icons';
import { ResetSection } from '../components/settings/ResetSection';
import { lastPlace } from '../state/place';

export function SettingsPage() {
  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="돌아가기" to={lastPlace()}><PrevIcon /></Link>
        <h1>설정</h1>
      </header>
      <nav className="settings-list">
        <Link to="/settings/categories"><span className="grow">카테고리 관리<small>이름과 색을 미리 만들어 두어요</small></span><NextIcon /></Link>
        <Link to="/settings/template"><span className="grow">기본 템플릿 편집<small>하루 화면의 [가져오기]로 넣을 계획을 그려요</small></span><NextIcon /></Link>
        <Link to="/settings/distractions"><span className="grow">딴짓 항목 관리<small>빨간 펜으로 칠한 뒤 고르는 항목이에요</small></span><NextIcon /></Link>
        <Link to="/settings/quotes"><span className="grow">명언 관리<small>한 주 총평에 주마다 하나씩 나와요</small></span><NextIcon /></Link>
        <Link to="/settings/labels"><span className="grow">라벨 규칙<small>시간표에 이름이 보이는 방법이에요</small></span><NextIcon /></Link>
      </nav>
      <ResetSection />
    </div>
  );
}
