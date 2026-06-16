import { Bell, Search, UserCircle, UtensilsCrossed } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatDateTime } from '@/utils/format';
import { useCurrentTime } from '@/hooks/useTimer';

export const Header = () => {
  const config = useAppStore(s => s.config);
  const now = useCurrentTime();

  return (
    <header className="h-16 bg-white border-b border-neutral2-200 px-8 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-6">
        <div>
          <h2 className="text-xl font-bold text-neutral2-800 flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-primary-500" />
            {config.platformName}
          </h2>
        </div>
        <div className="hidden md:flex items-center px-4 py-2 bg-neutral2-50 rounded-xl border border-neutral2-200 w-80">
          <Search className="w-4 h-4 text-neutral2-400 mr-2" />
          <input
            type="text"
            placeholder="搜索订单号、档口名称..."
            className="bg-transparent outline-none text-sm flex-1 placeholder:text-neutral2-400"
          />
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="text-right hidden sm:block">
          <p className="text-sm text-neutral2-500 leading-none">当前时间</p>
          <p className="text-sm font-semibold text-neutral2-700 mt-1 number-display">
            {formatDateTime(now)}
          </p>
        </div>

        <button className="relative w-11 h-11 rounded-xl bg-neutral2-50 hover:bg-neutral2-100 flex items-center justify-center transition-colors">
          <Bell className="w-5 h-5 text-neutral2-500" />
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-danger2-400 animate-pulse" />
        </button>

        <div className="flex items-center gap-3 pl-5 border-l border-neutral2-200">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center">
            <UserCircle className="w-6 h-6 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-neutral2-800 leading-tight">管理员</p>
            <p className="text-xs text-neutral2-500">广场运营</p>
          </div>
        </div>
      </div>
    </header>
  );
};
