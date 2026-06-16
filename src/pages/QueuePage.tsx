import { useEffect, useState, useMemo, useRef } from 'react';
import {
  Plus, Minus, Megaphone, CheckCircle, XCircle, RotateCcw,
  Store, Clock, Users, CreditCard, QrCode, Wallet, Banknote,
  Ticket as TicketIcon, AlertTriangle, ListOrdered, HandCoins
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import {
  formatMoney, formatTicketNumber, formatTime, formatDuration, formatDateTime, isSameDay,
} from '@/utils/format';
import {
  STATUS_LABELS, STATUS_COLORS, PAY_METHOD_LABELS, type OrderItem, type PayMethod,
} from '../../shared/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useCountdown, useCurrentTime } from '@/hooks/useTimer';

const PAY_ICONS: Record<PayMethod, typeof CreditCard> = {
  wechat: QrCode,
  alipay: Wallet,
  cash: Banknote,
  card: CreditCard,
};

export default function QueuePage() {
  const initData = useAppStore(s => s.initData);
  const tickets = useAppStore(s => s.tickets);
  const allStalls = useAppStore(s => s.stalls);
  const config = useAppStore(s => s.config);
  const takeTicket = useAppStore(s => s.takeTicket);
  const callNext = useAppStore(s => s.callNext);
  const markTaken = useAppStore(s => s.markTaken);
  const markSkipped = useAppStore(s => s.markSkipped);
  const requeue = useAppStore(s => s.requeue);
  const voidTicket = useAppStore(s => s.voidTicket);
  const prioritize = useAppStore(s => s.prioritizeTicket);

  const now = useCurrentTime();
  const [showTakeModal, setShowTakeModal] = useState(false);
  const [selectedStallId, setSelectedStallId] = useState('');
  const [selectedItems, setSelectedItems] = useState<Record<string, number>>({});
  const [payMethod, setPayMethod] = useState<PayMethod>('wechat');

  useEffect(() => { initData(); }, [initData]);

  const stalls = useMemo(() => allStalls.filter(x => x.status === 'active'), [allStalls]);

  const currentCalling = useMemo(() =>
    tickets.find(t => t.status === 'calling') || null,
    [tickets]
  );
  const waitingList = useMemo(() =>
    tickets.filter(t => t.status === 'waiting').sort((a, b) => a.createdAt - b.createdAt),
    [tickets]
  );
  const historyList = useMemo(() =>
    tickets
      .filter(t => t.calledAt)
      .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0))
      .slice(0, 10),
    [tickets]
  );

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
    if (currentCalling?.calledAt) {
      const elapsed = Math.floor((Date.now() - currentCalling.calledAt) / 1000);
      const remain = Math.max(0, config.callTimeoutSeconds - elapsed);
      if (remain > 0 && !isRunning) start(remain);
      else if (remain <= 0) reset(0);
    } else {
      reset(config.callTimeoutSeconds);
    }
  }, [currentCalling?.id, currentCalling?.calledAt, config.callTimeoutSeconds, isRunning, start, reset]);

  const selectedStall = stalls.find(s => s.id === selectedStallId);
  const totalAmount = useMemo(() => {
    if (!selectedStall?.menuItems) return 0;
    return selectedStall.menuItems.reduce(
      (sum, m) => sum + m.price * (selectedItems[m.id] || 0), 0
    );
  }, [selectedStall, selectedItems]);

  const qtyCount = Object.values(selectedItems).reduce((s, n) => s + n, 0);

  const handleAddItem = (id: string) =>
    setSelectedItems(p => ({ ...p, [id]: (p[id] || 0) + 1 }));
  const handleSubItem = (id: string) =>
    setSelectedItems(p => {
      const n = { ...p };
      if ((n[id] || 0) > 0) n[id] -= 1;
      if (n[id] <= 0) delete n[id];
      return n;
    });

  const resetModal = () => {
    setSelectedStallId('');
    setSelectedItems({});
    setPayMethod('wechat');
  };

  const handleTakeTicket = () => {
    if (!selectedStallId || qtyCount === 0) return;
    const items: OrderItem[] = (selectedStall?.menuItems || [])
      .filter(m => (selectedItems[m.id] || 0) > 0)
      .map(m => ({ name: m.name, price: m.price, quantity: selectedItems[m.id] }));
    takeTicket(selectedStallId, items, payMethod, totalAmount);
    setShowTakeModal(false);
    resetModal();
  };

  const progress = currentCalling
    ? ((config.callTimeoutSeconds - secondsLeft) / config.callTimeoutSeconds) * 100 : 0;

  const timerColor = isDanger ? 'text-danger2-500' : isWarning ? 'text-amber2-500' : 'text-primary-500';
  const ringColor = isDanger ? '#E63946' : isWarning ? '#FFC93C' : '#FF6B35';

  const statWait = waitingList.length;
  const statCalled = useMemo(() => tickets.filter(t => t.status === 'calling').length, [tickets]);
  const statTaken = useMemo(() =>
    tickets.filter(t => t.status === 'taken' && isSameDay(t.createdAt, now)).length,
    [tickets, now]
  );
  const statSkip = useMemo(() =>
    tickets.filter(t => (t.status === 'skipped' || t.status === 'voided') && isSameDay(t.createdAt, now)).length,
    [tickets, now]
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">排队叫号管理</h1>
          <p className="text-neutral2-500">取号、叫号、排队管理一站式操作</p>
        </div>
        <button onClick={() => { resetModal(); setShowTakeModal(true); }}
          className="btn-primary flex items-center gap-2 !px-6 !py-3 text-base">
          <Plus className="w-5 h-5" /> 快速取号
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: '等待中', value: statWait, Icon: Users, color: 'bg-amber2-400/15 text-amber2-600' },
          { label: '叫号中', value: statCalled, Icon: Megaphone, color: 'bg-primary-100 text-primary-600' },
          { label: '今日已取餐', value: statTaken, Icon: CheckCircle, color: 'bg-success2-100 text-success2-600' },
          { label: '今日过号', value: statSkip, Icon: AlertTriangle, color: 'bg-danger2-100 text-danger2-500' },
        ].map(({ label, value, Icon, color }) => (
          <div key={label} className="card !p-5 flex items-center gap-4">
            <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center`}>
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-neutral2-500 mb-0.5">{label}</p>
              <p className="text-2xl font-bold number-display text-neutral2-800">{value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card !p-0 overflow-hidden">
        <div className="p-6 bg-gradient-to-r from-primary-50 to-amber2-50 border-b border-neutral2-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-md shadow-primary-500/30">
              <Megaphone className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-neutral2-800">叫号控制台</h2>
              <p className="text-xs text-neutral2-500">叫号超时时间：{config.callTimeoutSeconds} 秒</p>
            </div>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 flex items-center justify-center">
            {currentCalling ? (
              <div className="flex items-center gap-8">
                <div className="relative w-40 h-40 shrink-0">
                  <svg className="absolute w-40 h-40 -rotate-90" viewBox="0 0 200 200">
                    <circle cx="100" cy="100" r="88" fill="none" stroke="#E5E7E1" strokeWidth="10" />
                    <circle cx="100" cy="100" r="88" fill="none" stroke={ringColor} strokeWidth="10"
                      strokeLinecap="round" strokeDasharray={552.9}
                      strokeDashoffset={552.9 * (1 - progress / 100)}
                      style={{ transition: 'stroke-dashoffset 0.3s, stroke 0.3s' }} />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <p className="text-xs text-neutral2-400 mb-1">剩余</p>
                    <p className={`text-3xl font-bold number-display ${timerColor}`}>
                      {Math.floor(secondsLeft / 60)}:{(secondsLeft % 60).toString().padStart(2, '0')}
                    </p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="flex items-center gap-2 justify-center mb-2">
                    <Store className="w-5 h-5 text-primary-500" />
                    <span className="text-lg font-semibold text-neutral2-700">{currentCalling.stallName}</span>
                  </div>
                  <p className={`text-7xl font-black number-display bg-clip-text text-transparent bg-gradient-to-br from-primary-500 via-primary-600 to-danger2-500 leading-none mb-3 animate-pulse-slow`}>
                    {formatTicketNumber(currentCalling.prefix, currentCalling.number)}
                  </p>
                  <Badge variant="primary" size="md">{STATUS_LABELS[currentCalling.status]}</Badge>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-24 h-24 rounded-full bg-neutral2-100 flex items-center justify-center mx-auto mb-4">
                  <ListOrdered className="w-12 h-12 text-neutral2-400" />
                </div>
                <p className="text-lg font-semibold text-neutral2-600 mb-2">暂无正在叫号</p>
                <p className="text-sm text-neutral2-400 mb-4">还有 {waitingList.length} 位顾客等待中</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-3 flex flex-col gap-4 justify-center">
            <button
              onClick={() => callNext()}
              disabled={!!currentCalling || waitingList.length === 0}
              className="btn-primary !py-4 text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <Megaphone className="w-5 h-5" /> 叫下一位
            </button>
            <button
              onClick={() => currentCalling && markTaken(currentCalling.id)}
              disabled={!currentCalling}
              className="btn-success !py-4 text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <CheckCircle className="w-5 h-5" /> 确认取餐
            </button>
            <button
              onClick={() => currentCalling && markSkipped(currentCalling.id)}
              disabled={!currentCalling}
              className="btn-danger !py-4 text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <XCircle className="w-5 h-5" /> 标记过号
            </button>
          </div>

          <div className="lg:col-span-4">
            <h3 className="text-sm font-semibold text-neutral2-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" /> 最近叫号记录
            </h3>
            <div className="space-y-2 max-h-72 overflow-auto scrollbar-thin pr-2">
              {historyList.length > 0 ? historyList.map(t => (
                <div key={t.id} className="flex items-center gap-3 p-3 rounded-xl bg-neutral2-50 hover:bg-neutral2-100 transition-colors">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${
                    t.status === 'taken' ? 'bg-success2-500' :
                    t.status === 'voided' ? 'bg-neutral2-400' : 'bg-danger2-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold number-display text-neutral2-700">
                        {formatTicketNumber(t.prefix, t.number)}
                      </span>
                      <Badge variant={
                        t.status === 'taken' ? 'success' :
                        t.status === 'voided' ? 'default' : 'danger'
                      } size="sm">{STATUS_LABELS[t.status]}</Badge>
                    </div>
                    <div className="text-xs text-neutral2-500 truncate">{t.stallName}</div>
                  </div>
                  <span className="text-xs number-display text-neutral2-400 shrink-0">
                    {t.calledAt ? formatTime(t.calledAt) : '--'}
                  </span>
                </div>
              )) : (
                <p className="text-center py-8 text-neutral2-400 text-sm">暂无记录</p>
              )}
            </div>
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
              <h2 className="text-lg font-bold text-neutral2-800">排队队列</h2>
              <p className="text-xs text-neutral2-500">共 {waitingList.length} 位等待中</p>
            </div>
          </div>
        </div>
        {waitingList.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-th w-16">序号</th>
                  <th className="table-th">取餐号</th>
                  <th className="table-th">档口</th>
                  <th className="table-th">下单时间</th>
                  <th className="table-th">等待时长</th>
                  <th className="table-th">预计等待</th>
                  <th className="table-th">过号次数</th>
                  <th className="table-th">状态</th>
                  <th className="table-th text-right pr-6">操作</th>
                </tr>
              </thead>
              <tbody>
                {waitingList.map((t, i) => {
                  const waitSec = Math.floor((now - t.createdAt) / 1000);
                  const longWait = waitSec > 600;
                  return (
                    <tr key={t.id} className={`hover:bg-neutral2-50 transition-colors ${longWait ? 'bg-amber2-50/50' : ''}`}>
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
                      <td className="table-td text-neutral2-500 number-display text-sm">{formatDateTime(t.createdAt)}</td>
                      <td className={`table-td font-medium number-display ${longWait ? 'text-danger2-500' : 'text-neutral2-600'}`}>
                        {formatDuration(waitSec)}
                      </td>
                      <td className="table-td text-neutral2-500 number-display text-sm">约 {t.estimatedWaitMin} 分钟</td>
                      <td className="table-td">
                        {t.skipCount > 0 ? (
                          <Badge variant="warning" size="sm">过号 {t.skipCount} 次</Badge>
                        ) : (
                          <span className="text-neutral2-300 text-sm">—</span>
                        )}
                      </td>
                      <td className="table-td">
                        <Badge className={STATUS_COLORS[t.status]} size="sm">{STATUS_LABELS[t.status]}</Badge>
                      </td>
                      <td className="table-td">
                        <div className="flex items-center gap-2 justify-end pr-2">
                          {t.status === 'waiting' && !currentCalling && (
                            <button onClick={() => prioritize(t.id)}
                              className="btn-ghost !py-1.5 !px-3 text-xs">优先叫号</button>
                          )}
                          <button onClick={() => requeue(t.id)}
                            className="btn-outline !py-1.5 !px-3 text-xs flex items-center gap-1">
                            <RotateCcw className="w-3.5 h-3.5" /> 重排
                          </button>
                          <button onClick={() => voidTicket(t.id)}
                            className="btn-danger !py-1.5 !px-3 text-xs">作废</button>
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
            <Users className="w-14 h-14 mx-auto mb-3 opacity-40" />
            <p>当前没有排队订单</p>
          </div>
        )}
      </div>

      <Modal
        isOpen={showTakeModal}
        onClose={() => { setShowTakeModal(false); resetModal(); }}
        title={<div className="flex items-center gap-3"><HandCoins className="w-6 h-6 text-primary-500" /> 快速取号</div>}
        footer={
          <>
            <button onClick={() => { setShowTakeModal(false); resetModal(); }} className="btn-ghost">取消</button>
            <button onClick={handleTakeTicket}
              disabled={!selectedStallId || qtyCount === 0}
              className="btn-primary flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              <TicketIcon className="w-5 h-5" /> 确认取号
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-neutral2-700 mb-2">选择档口</label>
            <select value={selectedStallId}
              onChange={e => { setSelectedStallId(e.target.value); setSelectedItems({}); }}
              className="input">
              <option value="">请选择档口</option>
              {stalls.map(s => <option key={s.id} value={s.id}>{s.name}（{s.category}）</option>)}
            </select>
          </div>

          {selectedStall && (
            <div>
              <label className="block text-sm font-medium text-neutral2-700 mb-2">选择菜品</label>
              <div className="space-y-2 max-h-64 overflow-auto scrollbar-thin border border-neutral2-200 rounded-xl p-3">
                {selectedStall.menuItems?.length ? selectedStall.menuItems.map(m => (
                  <div key={m.id} className="flex items-center justify-between p-2 hover:bg-neutral2-50 rounded-lg transition-colors">
                    <div>
                      <p className="font-medium text-neutral2-800">{m.name}</p>
                      <p className="text-xs text-neutral2-500 number-display">{formatMoney(m.price)} / 份</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleSubItem(m.id)}
                        disabled={!(selectedItems[m.id] > 0)}
                        className="w-8 h-8 rounded-lg bg-neutral2-100 hover:bg-neutral2-200 disabled:opacity-40 flex items-center justify-center">
                        <Minus className="w-4 h-4 text-neutral2-600" />
                      </button>
                      <span className="w-8 text-center font-bold number-display text-neutral2-800">{selectedItems[m.id] || 0}</span>
                      <button onClick={() => handleAddItem(m.id)}
                        className="w-8 h-8 rounded-lg bg-primary-500 hover:bg-primary-600 flex items-center justify-center text-white">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )) : <p className="text-center py-8 text-neutral2-400 text-sm">该档口暂无菜品</p>}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-neutral2-700 mb-2">支付方式</label>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(PAY_ICONS) as PayMethod[]).map(pm => {
                const Icon = PAY_ICONS[pm];
                return (
                  <button key={pm} onClick={() => setPayMethod(pm)}
                    className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${
                      payMethod === pm ? 'border-primary-500 bg-primary-50' : 'border-neutral2-200 hover:border-neutral2-300'
                    }`}>
                    <Icon className={`w-5 h-5 ${payMethod === pm ? 'text-primary-500' : 'text-neutral2-500'}`} />
                    <span className={`text-xs font-medium ${payMethod === pm ? 'text-primary-600' : 'text-neutral2-600'}`}>
                      {PAY_METHOD_LABELS[pm]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-r from-primary-50 to-amber2-50 flex items-center justify-between border border-primary-100">
            <div>
              <p className="text-xs text-neutral2-500 mb-0.5">合计（{qtyCount} 份）</p>
              <p className="text-2xl font-bold text-primary-600 number-display">{formatMoney(totalAmount)}</p>
            </div>
            <CreditCard className="w-10 h-10 text-primary-400" />
          </div>
        </div>
      </Modal>
    </div>
  );
}
