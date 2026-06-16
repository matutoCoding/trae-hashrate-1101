import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useAppStore } from '@/stores/appStore';

export const AppLayout = () => {
  const initData = useAppStore(s => s.initData);
  const location = useLocation();
  const isDisplayPage = location.pathname === '/queue/display';

  useEffect(() => {
    initData();
  }, [initData]);

  if (isDisplayPage) {
    return <Outlet />;
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-8 overflow-auto scrollbar-thin">
          <div className="max-w-[1600px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
