import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CategoriesPage } from './pages/CategoriesPage';
import { DayPage } from './pages/DayPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatePage } from './pages/TemplatePage';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<DayPage />} />
        <Route path="/day/:date" element={<DayPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/categories" element={<CategoriesPage />} />
        <Route path="/settings/template" element={<TemplatePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
