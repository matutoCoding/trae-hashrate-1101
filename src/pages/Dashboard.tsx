import { useEffect, useMemo, useRef } from 'react';
import {
  ClipboardList, Users, DollarSign, BellOff, AlertTriangle,
  Megaphone, CheckCircle, XCircle, Store, Clock,
  TrendingUp, ArrowUpRight, ArrowDownRight, ChefHat
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import {
  formatMoney, formatTicketNumber, formatTime, formatDuration, isSameDay,
} from '@/utils/format';
import { STATUS_LABELS, STATUS_COLORS } from '../../shared/types';
import { Badge } from '@/components/ui/Badge';
import { useCountdown, useCurrentTime } from '@/hooks/useTimer';

export default function Dashboard() {
  const initData = useAppStore(s => s.initData);
  const config = useAppStore(s => s.config);
  const tickets = useAppStore(s => s.tickets);
  const orders = useAppStore(s => s.orders);
  const markTaken = useAppStore(s => s.markTaken);
  const markSkipped = useAppStore(s => s.markSkipped);
  const callNext = useAppStore(s => s.callNext);

  const now = useCurrentTime();

  const currentCalling = useMemo(() => {
    return tickets.find(t => t.status === 'calling') || null;
  }, [tickets]);

  const todayOrders = useMemo(() => {
    return tickets.filter(t => isSameDay(t.createdAt, now)).length;
  }, [tickets, now]);

  const waitingCount = useMemo(() => {
    return tickets.filter(t => t.status === 'waiting').length;
  }, [tickets]);

  const todayRevenue = useMemo(() => {
    const todayOrdersList = orders.filter(o => isSameDay(o.paidAt, now) && o.status !== 'refunded');
    return todayOrdersList.reduce((sum, o) => sum + o.totalAmount, 0);
  }, [orders, now]);

  const pendingTakeCount = useMemo(() => {
    return tickets.filter(t => t.status === 'calling' || t.status === 'waiting').length;
  }, [tickets]);

  const skippedCount = useMemo(() => {
    return tickets.filter(t =>
      (t.status === 'skipped' || t.status === 'voided') &&
      isSameDay(t.createdAt, now)
    ).length;
  }, [tickets, now]);

  const recentTickets = useMemo(() => {
    return tickets
      .filter(t => t.status !== 'waiting')
      .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0))
      .slice(0, 8);
  }, [tickets]);

  const markSkippedRef = useRef(markSkipped);
  markSkippedRef.current = markSkipped;
  const currentCallingRef = useRef(currentCalling);
  currentCallingRef.current = currentCalling;

  const { secondsLeft, start, reset, isDanger, isWarning, isRunning } = useCountdown(
    config.callTimeoutSeconds,
    () => {
      const cur = currentCallingRef.current;
      if (cur) markSkippedRef.current(cur.id);
    }
  );

  useEffect(() => {
    initData();
  }, [initData]);

  useEffect(() => {
    if (currentCalling?.calledAt) {
      const elapsed = Math.floor((Date.now() - currentCalling.calledAt) / 1000);
      const remain = Math.max(0, config.callTimeoutSeconds - elapsed);
      if (remain > 0 && !isRunning) {
        start(remain);
      } else if (remain <= 0) {
        reset(0);
      }
    } else {
      reset(config.callTimeoutSeconds);
    }
  }, [currentCalling?.id, currentCalling?.calledAt, config.callTimeoutSeconds, isRunning, start, reset]);

  const waitingQueue = useMemo(() => {
    return tickets
      .filter(t => t.status === 'waiting')
      .sort((a, b) => a.createdAt - b.createdAt)
      .slice(0, 8);
  }, [tickets]);

  const progress = currentCalling
    ? ((config.callTimeoutSeconds - secondsLeft) / config.callTimeoutSeconds) * 100
    : 0;

  const timerColor = isDanger ? 'text-danger2-500' : isWarning ? 'text-amber2-500' : 'text-primary-500';
  const ringColor = isDanger ? '#E63946' : isWarning ? '#FFC93C' : '#FF6B35';
  const ringBg = isDanger ? 'rgba(230,57,70,0.1)' : isWarning ? 'rgba(255,201,60,0.15)' : 'rgba(255,107,53,0.1)';

  const StatCards = [
    {
      label: '今日订单',
      value: todayOrders,
      unit: '单',
      icon: ClipboardList,
      gradient: 'from-primary-500 to-primary-700',
      shadow: 'shadow-primary-500/30',
      trend: 12,
    },
    {
      label: '排队中',
      value: waitingCount,
      unit: '人',
      icon: Users,
      gradient: 'from-amber2-400 to-amber2-600',
      shadow: 'shadow-amber2-400/30',
      trend: -3,
    },
    {
      label: '今日营收',
      value: formatMoney(todayRevenue).replace('¥', ''),
      unit: '¥',
      icon: DollarSign,
      gradient: 'from-food-400 to-food-600',
      shadow: 'shadow-food-400/30',
      trend: 18,
    },
    {
      label: '待取餐',
      value: pendingTakeCount,
      unit: '单',
      icon: BellOff,
      gradient: 'from-success2-400 to-success2-600',
      shadow: 'shadow-success2-400/30',
      trend: 5,
    },
    {
      label: '今日过号',
      value: skippedCount,
      unit: '单',
      icon: AlertTriangle,
      gradient: 'from-danger2-400 to-danger2-600',
      shadow: 'shadow-danger2-400/30',
      trend: -8,
    },
  ];

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">仪表盘</h1>
          <p className="text-neutral2-500">欢迎回到美食汇订餐取餐管理系统</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-4 py-2 bg-success2-50 border border-success2-200 rounded-xl">
            <span className="w-2 h-2 rounded-full bg-success2-500 animate-pulse" />
            <span className="text-sm font-medium text-success2-600">系统运行正常</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5">
        {StatCards.map((s) => {
          const Icon = s.icon;
          const up = s.trend >= 0;
          return (
            <div
              key={s.label}
              className={`stat-card bg-gradient-to-br ${s.gradient} shadow-lg ${s.shadow}`}
            >
              <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/10" />
              <div className="absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-white/5" />
              <div className="relative">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div
                    className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                      up ? 'bg-white/20' : 'bg-black/20'
                    }`}
                  >
                    {up ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    {Math.abs(s.trend)}%
                  </div>
                </div>
                <p className="text-white/80 text-sm mb-1">{s.label}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-white number-display tracking-tight">
                    {s.value}
                  </span>
                  <span className="text-white/70 text-sm">{s.unit}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card !p-0 overflow-hidden">
            <div className="px-6 py-5 bg-gradient-to-r from-primary-50 via-orange-50 to-amber2-50 border-b border-neutral2-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-md shadow-primary-500/30">
                  <Megaphone className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-neutral2-800">当前叫号</h2>
                  <p className="text-xs text-neutral2-500">请及时取餐，超时将自动过号</p>
                </div>
              </div>
              <button
                onClick={() => callNext()}
                disabled={!!currentCalling}
                className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                叫下一位
              </button>
            </div>

            {currentCalling ? (
              <div className="p-8 flex flex-col md:flex-row items-center justify-center gap-8">
                <div className="relative">
                  <div className="w-44 h-44 rounded-full flex items-center justify-center"
                    style={{ background: ringBg }}>
                    <svg className="absolute w-44 h-44 -rotate-90" viewBox="0 0 200 200">
                      <circle
                        cx="100" cy="100" r="88"
                        fill="none" stroke="#E5E7E1" strokeWidth="10"
                      />
                      <circle
                        cx="100" cy="100" r="88"
                        fill="none" stroke={ringColor} strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={552.9}
                        strokeDashoffset={552.9 * (1 - progress / 100)}
                        style={{ transition: 'stroke-dashoffset 0.3s, stroke 0.3s' }}
                      />
                    </svg>
                    <div className="text-center">
                      <p className="text-xs text-neutral2-400 font-medium mb-1">剩余时间</p>
                      <p className={`text-3xl font-bold number-display ${timerColor}`}>
                        {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center md:text-left flex-1">
                  <div className="flex items-center justify-center md:justify-start gap-3 mb-3">
                    <Store className="w-5 h-5 text-primary-500" />
                    <span className="text-lg font-semibold text-neutral2-700">
                      {currentCalling.stallName}
                    </span>
                  </div>
                  <p className={`text-8xl font-black number-display bg-clip-text text-transparent bg-gradient-to-br from-primary-500 via-primary-600 to-danger2-500 leading-none mb-3 animate-pulse-slow`}>
                    {formatTicketNumber(currentCalling.prefix, currentCalling.number)}
                  </p>
                  <p className="text-sm text-neutral2-500 mb-6 flex items-center gap-2 justify-center md:justify-start">
                    <Clock className="w-4 h-4" />
                    叫号时间：{currentCalling.calledAt ? formatTime(currentCalling.calledAt) : '--:--:--'}
                  </p>
                  <div className="flex flex-wrap gap-3 justify-center md:justify-start">
                    <button
                      onClick={() => {
                        markTaken(currentCalling!.id);
                      }}
                      className="btn-success flex items-center gap-2 !px-6 !py-3"
                    >
                      <CheckCircle className="w-5 h-5" />
                      确认取餐
                    </button>
                    <button
                      onClick={() => markSkipped(currentCalling!.id)}
                      className="btn-danger flex items-center gap-2 !px-6 !py-3"
                    >
                      <XCircle className="w-5 h-5" />
                      标记过号
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-16 flex flex-col items-center justify-center text-center">
                <div className="w-24 h-24 rounded-full bg-neutral2-100 flex items-center justify-center mb-4">
                  <ChefHat className="w-12 h-12 text-neutral2-400" />
                </div>
                <p className="text-lg font-semibold text-neutral2-600 mb-2">暂无正在叫号的订单</p>
                <p className="text-sm text-neutral2-400">点击「叫下一位」开始叫号</p>
              </div>
            )}
          </div>
        </div>

        <div className="card !p-0 overflow-hidden flex flex-col">
          <div className="px-6 py-5 border-b border-neutral2-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-food-400 to-food-600 flex items-center justify-center shadow-md shadow-food-400/30">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-neutral2-800">最近叫号</h2>
                <p className="text-xs text-neutral2-500">实时叫号记录</p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-auto scrollbar-thin max-h-[500px]">
            {recentTickets.length > 0 ? (
              <div className="relative pl-8 pr-6 py-5">
                <div className="absolute left-7 top-5 bottom-5 w-px bg-gradient-to-b from-primary-200 via-neutral2-200 to-transparent" />
                {recentTickets.map((t) => (
                  <div key={t.id} className="relative py-3 flex gap-4 items-start group">
                    <div className={`absolute -left-1 mt-2 w-4 h-4 rounded-full border-2 border-white z-10 shadow-sm ${
                      t.status === 'taken' ? 'bg-success2-500' :
                      t.status === 'voided' ? 'bg-neutral2-400' : 'bg-danger2-400'
                    }`} />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1 group-hover:bg-neutral2-50 -mx-2 px-2 py-1 rounded-lg transition-colors">
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-bold number-display ${
                            t.status === 'taken' ? 'text-success2-600' :
                            t.status === 'voided' ? 'text-neutral2-400' : 'text-danger2-500'
                          }`}>
                            {formatTicketNumber(t.prefix, t.number)}
                          </span>
                          <span className="text-xs text-neutral2-500">{t.stallName}</span>
                        </div>
                        <Badge
                          variant={
                            t.status === 'taken' ? 'success' :
                            t.status === 'voided' ? 'default' : 'danger'
                          }
                          size="sm"
                        >
                          {STATUS_LABELS[t.status]}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-neutral2-400">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {t.calledAt ? formatTime(t.calledAt) : '--:--'}
                        </span>
                        {t.takenAt && (
                          <span className="flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            用时 {Math.round((t.takenAt - (t.calledAt || 0)) / 1000)}秒
                          </span>
                        )}
                        {t.skipCount > 0 && (
                          <span className="flex items-center gap-1 text-danger2-500">
                            <AlertTriangle className="w-3 h-3" />
                            过号{t.skipCount}次
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-neutral2-400 text-sm">
                暂无叫号记录
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="px-6 py-5 border-b border-neutral2-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-md shadow-blue-500/30">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral2-800">排队队列预览</h2>
              <p className="text-xs text-neutral2-500">当前共有 {waitingCount} 位顾客在等待</p>
            </div>
          </div>
        </div>
        {waitingQueue.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th w-16">#</th>
                  <th className="table-th">取餐号</th>
                  <th className="table-th">档口</th>
                  <th className="table-th">取号时间</th>
                  <th className="table-th">已等待</th>
                  <th className="table-th">预计等待</th>
                  <th className="table-th">状态</th>
                </tr>
              </thead>
              <tbody>
                {waitingQueue.map((t, i) => {
                  const waitSec = Math.floor((now - t.createdAt) / 1000);
                  const longWait = waitSec > 600;
                  return (
                    <tr key={t.id} className={`hover:bg-neutral2-50 transition-colors ${longWait ? 'bg-amber2-50/40' : ''}`}>
                      <td className="table-td font-medium text-neutral2-400">{i + 1}</td>
                      <td className="table-td">
                        <span className="font-bold text-lg number-display text-primary-600">
                          {formatTicketNumber(t.prefix, t.number)}
                        </span>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center gap-2">
                          <Store className="w-4 h-4 text-food-500" />
                          <span className="font-medium">{t.stallName}</span>
                        </div>
                      </td>
                      <td className="table-td text-neutral2-500 number-display text-sm">{formatTime(t.createdAt)}</td>
                      <td className={`table-td font-medium number-display ${longWait ? 'text-danger2-500' : 'text-neutral2-600'}`}>
                        {formatDuration(waitSec)}
                      </td>
                      <td className="table-td text-neutral2-500 number-display text-sm">约 {t.estimatedWaitMin} 分钟</td>
                      <td className="table-td">
                        <Badge variant={longWait ? 'warning' : 'primary'} size="sm">
                          {STATUS_LABELS[t.status]}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-neutral2-400">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p>暂无排队订单</p>
          </div>
        )}
      </div>
    </div>
  );
}
