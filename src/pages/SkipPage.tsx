import { useEffect, useState, useMemo } from 'react';
import {
  AlertTriangle, RotateCcw, Trash2, Clock, Store, Users,
  Filter, XCircle, FileText, RefreshCw, History, Ban
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import {
  formatTicketNumber, formatTime, formatDateTime, formatDuration,
} from '@/utils/format';
import { STATUS_LABELS } from '../../shared/types';
import { Badge } from '@/components/ui/Badge';
import { useCurrentTime } from '@/hooks/useTimer';

export default function SkipPage() {
  const initData = useAppStore(s => s.initData);
  const tickets = useAppStore(s => s.tickets);
  const stalls = useAppStore(s => s.stalls);
  const config = useAppStore(s => s.config);
  const maxSkip = config.maxSkipCount;
  const requeue = useAppStore(s => s.requeue);
  const voidTicket = useAppStore(s => s.voidTicket);

  const now = useCurrentTime();
  const [filterStall, setFilterStall] = useState('');
  const [filterCount, setFilterCount] = useState<number | 'all'>('all');

  useEffect(() => { initData(); }, [initData]);

  const skippedList = useMemo(() => tickets
    .filter(t => t.status === 'skipped' || (t.status === 'voided' && t.skipCount >= maxSkip))
    .filter(t => !filterStall || t.stallId === filterStall)
    .filter(t => filterCount === 'all' || t.skipCount === filterCount)
    .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0))
  , [tickets, filterStall, filterCount, maxSkip]);

  const { pendingRequeue, voidedToday, todaySkipped, calledCount } = useMemo(() => {
    const pending = skippedList.filter(t => t.status === 'skipped');
    const voided = skippedList.filter(t => t.status === 'voided');
    const called = tickets.filter(t => t.calledAt).length;
    return {
      pendingRequeue: pending,
      voidedToday: voided,
      todaySkipped: skippedList.length,
      calledCount: called,
    };
  }, [skippedList, tickets]);

  const activeStalls = useMemo(() => stalls.filter(s => s.status === 'active'), [stalls]);

  const renderDots = (count: number) => {
    return (
      <div className="flex items-center gap-1">
        {Array.from({ length: maxSkip }).map((_, i) => (
          <span key={i} className={`w-2.5 h-2.5 rounded-full transition-all ${
            i < count ? 'bg-danger2-500 shadow-sm shadow-danger2-500/50' : 'bg-neutral2-200'
          }`} />
        ))}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-neutral2-800 mb-1">过号处理中心</h1>
        <p className="text-neutral2-500">管理过号订单、重排队列、作废处理</p>
      </div>

      <div className="p-6 rounded-2xl bg-gradient-to-r from-danger2-50 via-amber2-50 to-primary-50 border border-danger2-100">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-danger2-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6 text-danger2-500" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-neutral2-800 mb-2 flex items-center gap-2">
              过号规则说明
              <Badge variant="danger" size="sm">重要</Badge>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="p-4 rounded-xl bg-white/70 backdrop-blur-sm">
                <p className="font-semibold text-neutral2-700 mb-1 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary-500" /> 超时判定
                </p>
                <p className="text-neutral2-600">叫号后等待 <span className="font-bold text-primary-600">{config.callTimeoutSeconds} 秒</span> 未取餐，系统自动判定为过号</p>
              </div>
              <div className="p-4 rounded-xl bg-white/70 backdrop-blur-sm">
                <p className="font-semibold text-neutral2-700 mb-1 flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 text-amber2-500" /> 重排队尾
                </p>
                <p className="text-neutral2-600">每次过号自动重排到队尾，等待再次叫号，可手动立即重排</p>
              </div>
              <div className="p-4 rounded-xl bg-white/70 backdrop-blur-sm">
                <p className="font-semibold text-neutral2-700 mb-1 flex items-center gap-2">
                  <Ban className="w-4 h-4 text-danger2-500" /> 自动作废
                </p>
                <p className="text-neutral2-600">连续过号 <span className="font-bold text-danger2-600">{maxSkip} 次</span> 订单自动作废，不可恢复</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: '今日过号', value: todaySkipped, Icon: AlertTriangle, color: 'from-danger2-400 to-danger2-600' },
          { label: '待重排', value: pendingRequeue.length, Icon: RefreshCw, color: 'from-amber2-400 to-amber2-600' },
          { label: '已作废', value: voidedToday.length, Icon: XCircle, color: 'from-neutral2-500 to-neutral2-700' },
          { label: '平均过号率', value: `${Math.min(30, Math.round(todaySkipped / Math.max(1, calledCount) * 100))}%`, Icon: FileText, color: 'from-blue-500 to-blue-700' },
        ].map(({ label, value, Icon, color }) => (
          <div key={label} className="card !p-0 overflow-hidden">
            <div className={`p-4 bg-gradient-to-r ${color} text-white flex items-center justify-between`}>
              <p className="text-sm font-medium opacity-90">{label}</p>
              <Icon className="w-5 h-5 opacity-80" />
            </div>
            <div className="p-4">
              <p className="text-3xl font-bold number-display text-neutral2-800">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card !p-0 overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral2-100">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-danger2-400 to-danger2-600 flex items-center justify-center shadow-md shadow-danger2-500/30">
                  <Filter className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-neutral2-800">过号处理列表</h2>
                  <p className="text-xs text-neutral2-500">共 {skippedList.length} 条记录</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select value={filterStall} onChange={e => setFilterStall(e.target.value)}
                  className="input !py-2 !text-sm !w-44">
                  <option value="">全部档口</option>
                  {activeStalls.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={String(filterCount)} onChange={e => setFilterCount(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  className="input !py-2 !text-sm !w-36">
                  <option value="all">全部次数</option>
                  {Array.from({ length: maxSkip }, (_, i) => (
                    <option key={i + 1} value={i + 1}>过号 {i + 1} 次</option>
                  ))}
                </select>
                {(filterStall || filterCount !== 'all') && (
                  <button onClick={() => { setFilterStall(''); setFilterCount('all'); }}
                    className="btn-ghost !py-2 !px-3 text-xs flex items-center gap-1">
                    清除筛选
                  </button>
                )}
              </div>
            </div>
          </div>
          {skippedList.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-th">取餐号</th>
                    <th className="table-th">档口</th>
                    <th className="table-th">下单时间</th>
                    <th className="table-th">过号次数</th>
                    <th className="table-th">上次叫号</th>
                    <th className="table-th">等待时长</th>
                    <th className="table-th">状态</th>
                    <th className="table-th text-right pr-6">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {skippedList.map(t => {
                    const waitTotal = t.calledAt ? Math.floor((now - t.createdAt) / 1000) : 0;
                    const voided = t.status === 'voided';
                    const rowBg = t.skipCount >= 3 ? 'bg-danger2-50/40 hover:bg-danger2-50/60' :
                      t.skipCount === 2 ? 'bg-amber2-50/40 hover:bg-amber2-50/60' :
                      'bg-yellow-50/40 hover:bg-yellow-50/60';
                    return (
                      <tr key={t.id} className={`${rowBg} transition-colors`}>
                        <td className="table-td">
                          <span className={`font-bold text-lg number-display ${voided ? 'text-neutral2-400 line-through' : 'text-danger2-600'}`}>
                            {formatTicketNumber(t.prefix, t.number)}
                          </span>
                        </td>
                        <td className="table-td">
                          <div className="flex items-center gap-2">
                            <Store className="w-4 h-4 text-food-500" />
                            <span className="font-medium">{t.stallName}</span>
                          </div>
                        </td>
                        <td className="table-td text-neutral2-500 number-display text-sm">{formatDateTime(t.createdAt)}</td>
                        <td className="table-td">{renderDots(t.skipCount)}</td>
                        <td className="table-td text-neutral2-500 number-display text-sm">
                          {t.calledAt ? formatTime(t.calledAt) : '--:--'}
                        </td>
                        <td className="table-td text-neutral2-600 number-display text-sm">{formatDuration(waitTotal)}</td>
                        <td className="table-td">
                          <Badge variant={voided ? 'default' : 'danger'} size="sm">
                            {STATUS_LABELS[t.status]}
                          </Badge>
                        </td>
                        <td className="table-td">
                          <div className="flex items-center gap-2 justify-end pr-2">
                            {!voided && (
                              <button onClick={() => requeue(t.id)}
                                className="btn-outline !py-1.5 !px-3 text-xs flex items-center gap-1">
                                <RotateCcw className="w-3.5 h-3.5" /> 重排队尾
                              </button>
                            )}
                            <button onClick={() => voidTicket(t.id)}
                              disabled={voided}
                              className="btn-danger !py-1.5 !px-3 text-xs flex items-center gap-1 disabled:opacity-40">
                              <Trash2 className="w-3.5 h-3.5" /> {voided ? '已作废' : '作废'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-16 text-center text-neutral2-400">
              <AlertTriangle className="w-14 h-14 mx-auto mb-3 opacity-40" />
              <p>暂无过号记录</p>
            </div>
          )}
        </div>

        <div className="card !p-0 overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral2-100 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neutral2-500 to-neutral2-700 flex items-center justify-center shadow-md shadow-neutral2-500/30">
              <History className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral2-800">作废历史</h2>
              <p className="text-xs text-neutral2-500">因连续过号自动作废</p>
            </div>
          </div>
          <div className="p-4 space-y-3 max-h-[600px] overflow-auto scrollbar-thin">
            {voidedToday.length > 0 ? voidedToday.map(t => (
              <div key={t.id} className="p-4 rounded-xl bg-neutral2-50 border border-neutral2-100 hover:border-neutral2-200 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-bold number-display text-neutral2-400 line-through">
                    {formatTicketNumber(t.prefix, t.number)}
                  </span>
                  <Badge variant="default" size="sm">已作废</Badge>
                </div>
                <p className="text-sm font-medium text-neutral2-700 flex items-center gap-1 mb-1">
                  <Store className="w-3.5 h-3.5 text-neutral2-400" />
                  {t.stallName}
                </p>
                <div className="flex items-center justify-between text-xs text-neutral2-400">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {formatDateTime(t.createdAt)}
                  </span>
                  <span className="flex items-center gap-1 text-danger2-500 font-medium">
                    <XCircle className="w-3 h-3" /> 过号 {t.skipCount} 次
                  </span>
                </div>
              </div>
            )) : (
              <div className="py-12 text-center text-neutral2-400 text-sm">
                <Users className="w-10 h-10 mx-auto mb-2 opacity-40" />
                暂无作废记录
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
