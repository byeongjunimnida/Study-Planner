import { Link } from 'react-router-dom';

export function SettingsPage() {
  return (
    <div className="settings">
      <header>
        <Link className="button" to="/">‹ 플래너</Link>
        <h1>설정</h1>
      </header>
      <nav className="settings-list">
        <Link to="/settings/categories">과목·색 관리</Link>
        <Link to="/settings/template">기본 템플릿 편집</Link>
      </nav>
    </div>
  );
}
