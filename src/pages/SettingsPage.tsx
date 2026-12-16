import { Link } from 'react-router-dom';
import { NextIcon, PrevIcon } from '../components/common/Icons';

export function SettingsPage() {
  return (
    <div className="settings">
      <header>
        <Link className="button icon-button" aria-label="플래너로" to="/"><PrevIcon /></Link>
        <h1>설정</h1>
      </header>
      <nav className="settings-list">
        <Link to="/settings/categories"><span className="grow">카테고리 관리<small>이름과 색을 미리 만들어 두어요</small></span><NextIcon /></Link>
        <Link to="/settings/template"><span className="grow">기본 템플릿 편집<small>새 날짜마다 들어갈 계획을 그려요</small></span><NextIcon /></Link>
      </nav>
    </div>
  );
}
