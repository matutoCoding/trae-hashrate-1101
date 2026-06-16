import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Users, AlertTriangle, Store, PieChart,
  TrendingUp, FileCheck, Settings, MonitorPlay, ChefHat
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: '首页仪表盘', Icon: LayoutDashboard },
  { to: '/queue', label: '排队叫号', Icon: Users },
  { to: '/queue/display', label: '叫号大屏', Icon: MonitorPlay },
  { to: '/skip', label: '过号处理', Icon: AlertTriangle },
  { to: '/stalls', label: '档口管理', Icon: Store },
  { to: '/split', label: '分账明细', Icon: PieChart },
  { to: '/revenue', label: '收入归集', Icon: TrendingUp },
  { to: '/settle', label: '对账结算', Icon: FileCheck },
  { to: '/settings', label: '系统设置', Icon: Settings },
];

export const Sidebar = () => {
  const location = useLocation();

  return (
    <aside className="w-64 h-screen flex flex-col bg-white border-r border-neutral2-200 shadow-sm sticky top-0">
      <div className="px-6 py-5 border-b border-neutral2-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30">
            <ChefHat className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-neutral2-800 leading-tight">美食汇</h1>
            <p className="text-xs text-neutral2-500">订餐取餐管理系统</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
        {NAV_ITEMS.map(({ to, label, Icon }) => {
          const isActive = location.pathname === to;
          return (
            <NavLink
              key={to}
              to={to}
              className={`sidebar-item ${isActive ? 'sidebar-item-active' : ''}`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="font-medium">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-neutral2-100">
        <div className="rounded-xl bg-gradient-to-br from-food-50 to-food-100 p-4">
          <p className="text-xs font-medium text-food-600 mb-1">系统提示</p>
          <p className="text-xs text-food-500 leading-relaxed">
            叫号超时时间 3 分钟，连续过号 3 次自动作废
          </p>
        </div>
      </div>
    </aside>
  );
};
