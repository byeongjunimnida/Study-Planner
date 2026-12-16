import { HashRouter, Route, Routes } from 'react-router-dom';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="*" element={<p>공부 플래너</p>} />
      </Routes>
    </HashRouter>
  );
}
