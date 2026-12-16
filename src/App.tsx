import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CategoriesPage } from './pages/CategoriesPage';
import { DistractionsPage } from './pages/DistractionsPage';
import { LabelRulesPage } from './pages/LabelRulesPage';
import { MonthPage } from './pages/MonthPage';
import { PlannerPage } from './pages/PlannerPage';
import { QuotesPage } from './pages/QuotesPage';
import { SettingsPage } from './pages/SettingsPage';
import { TemplatePage } from './pages/TemplatePage';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<MonthPage />} />
        <Route path="/month/:month" element={<MonthPage />} />
        <Route path="/day/:date" element={<PlannerPage kind="day" />} />
        <Route path="/review/:date" element={<PlannerPage kind="review" />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/categories" element={<CategoriesPage />} />
        <Route path="/settings/template" element={<TemplatePage />} />
        <Route path="/settings/distractions" element={<DistractionsPage />} />
        <Route path="/settings/quotes" element={<QuotesPage />} />
        <Route path="/settings/labels" element={<LabelRulesPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
