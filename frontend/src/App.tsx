import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { Dashboard } from './pages/Dashboard';
import { PlaybookLibrary } from './pages/PlaybookLibrary';
import { SimulationWorkspace } from './pages/SimulationWorkspace';
import { DetectionCenter } from './pages/DetectionCenter';
import { AttackExplorer } from './pages/AttackExplorer';
import { SigmaRules } from './pages/SigmaRules';
import { Reports } from './pages/Reports';
import { Comparison } from './pages/Comparison';
import { SessionHistory } from './pages/SessionHistory';
import { Settings } from './pages/Settings';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/playbooks" element={<PlaybookLibrary />} />
          <Route path="/simulation" element={<SimulationWorkspace />} />
          <Route path="/simulation/:sessionId" element={<SimulationWorkspace />} />
          <Route path="/detection" element={<DetectionCenter />} />
          <Route path="/mitre" element={<AttackExplorer />} />
          <Route path="/sigma" element={<SigmaRules />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/:sessionId" element={<Reports />} />
          <Route path="/comparison" element={<Comparison />} />
          <Route path="/history" element={<SessionHistory />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  );
};

export default App;
