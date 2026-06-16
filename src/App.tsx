import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import Dashboard from '@/pages/Dashboard';
import QueuePage from '@/pages/QueuePage';
import QueueDisplay from '@/pages/QueueDisplay';
import SkipPage from '@/pages/SkipPage';
import StallsPage from '@/pages/StallsPage';
import SplitPage from '@/pages/SplitPage';
import RevenuePage from '@/pages/RevenuePage';
import SettlePage from '@/pages/SettlePage';
import SettingsPage from '@/pages/SettingsPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/queue/display" element={<QueueDisplay />} />
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/skip" element={<SkipPage />} />
          <Route path="/stalls" element={<StallsPage />} />
          <Route path="/split" element={<SplitPage />} />
          <Route path="/revenue" element={<RevenuePage />} />
          <Route path="/settle" element={<SettlePage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
