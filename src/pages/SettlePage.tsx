import { useState, useMemo, useEffect } from 'react';
import {
  FileText, Download, Calendar, CheckCircle, AlertTriangle,
  Clock, Store, Plus, Minus, Eye, RefreshCw,
  CreditCard, Receipt, Calculator, ChevronLeft, ChevronRight,
  FileCheck, AlertCircle, XCircle, DollarSign
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatMoney, formatDateTime, getCurrentMonthStr, round2 } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Settlement, SettlementStatus } from '../../shared/types';

export default function SettlePage() {
  const initData = useAppStore(s => s.initData);
  const settlements = useAppStore(s => s.settlements);
  const orders = useAppStore(s => s.orders);
  const generateSettlements = useAppStore(s => s.generateSettlements);
  const markSettled = useAppStore(s => s.markSettled);
  const updateAdjustment = useAppStore(s => s.updateAdjustment);
  const setDisputed = useAppStore(s => s.setDisputed);
  const setPending = useAppStore(s => s.setPending);

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [adjustmentInputs, setAdjustmentInputs] = useState<Record<string, string>>({});

  useEffect(() => { initData(); }, [initData]);

  const detailModal = useMemo(() => {
    if (!detailId) return null;
    return settlements.find(s => s.id === detailId) || null;
  }, [detailId, settlements]);

  const monthOptions = useMemo(() => {
    const result: string[] = [];
    const now = new Date();
    for (let i = 0; i < 6; i++) {
      const d = new Date(now);
      d.setMonth(d.getMonth() - i);
      result.push(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`);
    }
    return result;
  }, []);

  const monthSettlements = useMemo(() => {
    return settlements.filter(s => s.yearMonth === selectedMonth);
  }, [settlements, selectedMonth]);

  const monthOrdersByStall = useMemo(() => {
    const map = new Map<string, typeof orders>();
    for (const o of orders) {
      const d = new Date(o.paidAt);
      const ym = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
      if (ym === selectedMonth && o.status !== 'refunded') {
        if (!map.has(o.stallId)) map.set(o.stallId, []);
        map.get(o.stallId)!.push(o);
      }
    }
    return map;
  }, [orders, selectedMonth]);

  const monthStats = useMemo(() => {
    const items = monthSettlements;
    return {
      total: items.length,
      pending: items.filter(s => s.status === 'pending').length,
      settled: items.filter(s => s.status === 'settled').length,
      disputed: items.filter(s => s.status === 'disputed').length,
      totalRevenue: items.reduce((s, x) => s + x.totalRevenue, 0),
      totalCommission: items.reduce((s, x) => s + x.totalCommission, 0),
      totalAdjustments: items.reduce((s, x) => s + x.adjustments, 0),
      totalPayable: items.reduce((s, x) => s + x.netPayable, 0),
      settledAmount: items.filter(s => s.status === 'settled').reduce((s, x) => s + x.netPayable, 0),
      pendingAmount: items.filter(s => s.status !== 'settled').reduce((s, x) => s + x.netPayable, 0),
    };
  }, [monthSettlements]);

  const statusBadge = (status: SettlementStatus) => {
    const map: Record<SettlementStatus, { variant: any; text: string; icon: any }> = {
      pending: { variant: 'warning', text: '待结算', icon: Clock },
      settled: { variant: 'success', text: '已结算', icon: CheckCircle },
      disputed: { variant: 'danger', text: '有异议', icon: AlertTriangle },
    };
    const m = map[status];
    const Icon = m.icon;
    return (
      <Badge variant={m.variant} size="md" className="flex items-center gap-1 inline-flex">
        <Icon className="w-3 h-3" />
        {m.text}
      </Badge>
    );
  };

  const handleGenerate = () => {
    generateSettlements(selectedMonth);
  };

  const handleAdjustmentChange = (id: string, value: string) => {
    setAdjustmentInputs(p => ({ ...p, [id]: value }));
  };

  const handleAdjustmentBlur = (id: string) => {
    const raw = adjustmentInputs[id];
    if (raw === undefined) return;
    const num = raw === '' ? 0 : Number(raw);
    if (!isNaN(num)) {
      updateAdjustment(id, round2(num));
    }
    setAdjustmentInputs(p => {
      const n = { ...p };
      delete n[id];
      return n;
    });
  };

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`);
  };

  const [year, monthNum] = selectedMonth.split('-');
  const monthLabel = `${year}年${Number(monthNum)}月`;

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">对账结算</h1>
          <p className="text-neutral2-500">月度核算各档口应结金额，管理结算进度与异议处理</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerate}
            className="btn-outline flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            生成/刷新对账
          </button>
          <button className="btn-primary flex items-center gap-2">
            <Download className="w-4 h-4" />
            导出结算单
          </button>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => shiftMonth(-1)}
              className="w-10 h-10 rounded-xl border border-neutral2-200 flex items-center justify-center text-neutral2-600 hover:bg-neutral2-50 hover:border-primary-300 hover:text-primary-600 transition-all"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 px-5 py-2.5 bg-gradient-to-r from-primary-50 to-food-50 rounded-2xl border border-primary-100">
              <Calendar className="w-5 h-5 text-primary-600" />
              <div>
                <p className="text-xs text-neutral2-500">结算月份</p>
                <p className="font-bold text-lg text-neutral2-800">{monthLabel}</p>
              </div>
            </div>

            <button
              onClick={() => shiftMonth(1)}
              className="w-10 h-10 rounded-xl border border-neutral2-200 flex items-center justify-center text-neutral2-600 hover:bg-neutral2-50 hover:border-primary-300 hover:text-primary-600 transition-all"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="flex gap-2 ml-2">
              {monthOptions.map(m => {
                const active = m === selectedMonth;
                const [y, mn] = m.split('-');
                return (
                  <button
                    key={m}
                    onClick={() => setSelectedMonth(m)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      active
                        ? 'bg-primary-500 text-white shadow shadow-primary-500/30'
                        : 'bg-neutral2-100 text-neutral2-600 hover:bg-neutral2-200'
                    }`}
                  >
                    {Number(mn)}月
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-sm text-neutral2-500 flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            调账后金额 = 总营收 - 平台抽成 + 调账金额
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-gradient-to-br from-primary-50 to-primary-100/50 border border-primary-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-primary-700 flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                对账单数
              </span>
              <span className="text-2xl font-bold text-primary-600">{monthStats.total}</span>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-amber2-600 font-medium">
                <Clock className="w-3 h-3" />待{monthStats.pending}
              </span>
              <span className="flex items-center gap-1 text-success2-600 font-medium">
                <CheckCircle className="w-3 h-3" />结{monthStats.settled}
              </span>
              <span className="flex items-center gap-1 text-danger2-500 font-medium">
                <AlertTriangle className="w-3 h-3" />异{monthStats.disputed}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-food-50 to-food-100/50 border border-food-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-food-700 flex items-center gap-1.5">
                <DollarSign className="w-4 h-4" />
                总营收
              </span>
            </div>
            <p className="text-2xl font-bold text-food-600">{formatMoney(monthStats.totalRevenue)}</p>
            <p className="text-xs text-food-600/70 mt-1">共 {monthStats.total} 个档口</p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-amber2-50 to-amber2-100/50 border border-amber2-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-amber2-700 flex items-center gap-1.5">
                <Calculator className="w-4 h-4" />
                应结总额
              </span>
            </div>
            <p className="text-2xl font-bold text-amber2-600">{formatMoney(monthStats.totalPayable)}</p>
            <p className="text-xs text-amber2-600/70 mt-1">
              抽成 {formatMoney(monthStats.totalCommission)}
              {monthStats.totalAdjustments !== 0 && (
                <span className={monthStats.totalAdjustments >= 0 ? 'text-success2-600' : 'text-danger2-500'}>
                  {' '}调账 {monthStats.totalAdjustments >= 0 ? '+' : ''}{formatMoney(monthStats.totalAdjustments)}
                </span>
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-success2-50 to-success2-100/50 border border-success2-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-success2-700 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4" />
                已结/待结
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="text-xl font-bold text-success2-600">{formatMoney(monthStats.settledAmount)}</p>
              <span className="text-neutral2-400">/</span>
              <p className="text-xl font-bold text-amber2-600">{formatMoney(monthStats.pendingAmount)}</p>
            </div>
            <div className="mt-2 h-2 bg-neutral2-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-success2-400 to-success2-600 transition-all"
                style={{
                  width: monthStats.totalPayable > 0
                    ? `${(monthStats.settledAmount / monthStats.totalPayable) * 100}%`
                    : '0%',
                }}
              />
            </div>
          </div>
        </div>

        {monthSettlements.length === 0 ? (
          <div className="py-16 text-center">
            <FileText className="w-16 h-16 text-neutral2-300 mx-auto mb-4" />
            <p className="text-neutral2-500 mb-4 text-lg">本月还未生成对账结算单</p>
            <button
              onClick={handleGenerate}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              生成本月对账
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-6 -mb-6 px-6 pb-6">
            <table className="table">
              <thead>
                <tr>
                  <th>档口名称</th>
                  <th>订单数</th>
                  <th className="text-right">总营收</th>
                  <th className="text-right">平台抽成</th>
                  <th className="text-right">调账金额</th>
                  <th className="text-right">应结金额</th>
                  <th>状态</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {monthSettlements.map(s => {
                  const adjRaw = adjustmentInputs[s.id];
                  const displayAdj = adjRaw !== undefined ? adjRaw : (s.adjustments === 0 ? '' : String(s.adjustments));
                  return (
                    <tr key={s.id} className={s.status === 'disputed' ? 'bg-danger2-50/30' : s.status === 'settled' ? 'bg-success2-50/20' : ''}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-400 to-food-500 flex items-center justify-center shadow-sm">
                            <Store className="w-5 h-5 text-white" />
                          </div>
                          <div>
                            <p className="font-bold text-neutral2-800">{s.stallName}</p>
                            <p className="text-xs text-neutral2-500">#{s.id.slice(0, 8).toUpperCase()}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <Badge variant="info" size="sm">{s.orderCount} 单</Badge>
                      </td>
                      <td className="text-right">
                        <p className="font-bold text-neutral2-800">{formatMoney(s.totalRevenue)}</p>
                      </td>
                      <td className="text-right">
                        <p className="font-medium text-amber2-600">- {formatMoney(s.totalCommission)}</p>
                        <p className="text-xs text-neutral2-400">
                          {s.totalRevenue > 0 ? ((s.totalCommission / s.totalRevenue) * 100).toFixed(1) : 0}%
                        </p>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <div className="relative w-28">
                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral2-400 pointer-events-none">¥</div>
                            <input
                              type="number"
                              value={displayAdj}
                              placeholder="0.00"
                              onChange={e => handleAdjustmentChange(s.id, e.target.value)}
                              onBlur={() => handleAdjustmentBlur(s.id)}
                              disabled={s.status === 'settled'}
                              step="0.01"
                              className={`w-full input pl-7 pr-2 py-1.5 text-sm text-right font-medium ${
                                s.adjustments > 0
                                  ? 'text-success2-600 border-success2-200'
                                  : s.adjustments < 0
                                  ? 'text-danger2-500 border-danger2-200'
                                  : ''
                              } ${s.status === 'settled' ? 'bg-neutral2-100 opacity-60 cursor-not-allowed' : ''}`}
                            />
                          </div>
                          <div className="flex flex-col gap-0.5">
                            <button
                              onClick={() => updateAdjustment(s.id, round2((Number(displayAdj) || s.adjustments) + 10))}
                              disabled={s.status === 'settled'}
                              className="w-5 h-5 rounded bg-success2-100 text-success2-600 hover:bg-success2-200 disabled:opacity-40 flex items-center justify-center"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => updateAdjustment(s.id, round2((Number(displayAdj) || s.adjustments) - 10))}
                              disabled={s.status === 'settled'}
                              className="w-5 h-5 rounded bg-danger2-100 text-danger2-500 hover:bg-danger2-200 disabled:opacity-40 flex items-center justify-center"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </td>
                      <td className="text-right">
                        <p className="text-xl font-bold text-food-600">{formatMoney(s.netPayable)}</p>
                        {s.adjustments !== 0 && (
                          <p className={`text-xs font-medium ${s.adjustments >= 0 ? 'text-success2-600' : 'text-danger2-500'}`}>
                            已含调账 {s.adjustments >= 0 ? '+' : ''}{formatMoney(s.adjustments)}
                          </p>
                        )}
                      </td>
                      <td>{statusBadge(s.status)}</td>
                      <td>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setDetailId(s.id)}
                            className="btn-outline text-sm py-1.5 px-3 flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            详情
                          </button>
                          {s.status === 'pending' && (
                            <>
                              <button
                                onClick={() => markSettled(s.id)}
                                className="btn-success text-sm py-1.5 px-3 flex items-center gap-1"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                标记结算
                              </button>
                              <button
                                onClick={() => setDisputed(s.id)}
                                className="btn-danger text-sm py-1.5 px-3 flex items-center gap-1"
                              >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                标记异议
                              </button>
                            </>
                          )}
                          {s.status === 'disputed' && (
                            <button
                              onClick={() => setPending(s.id)}
                              className="btn-outline text-sm py-1.5 px-3 flex items-center gap-1"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              重新待结
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-gradient-to-r from-primary-50 via-food-50 to-amber2-50 font-bold">
                  <td>
                    <span className="text-neutral2-700 flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-primary-600" />
                      合计 ({monthStats.total} 个档口)
                    </span>
                  </td>
                  <td>
                    <Badge variant="primary" size="sm">
                      {monthSettlements.reduce((s, x) => s + x.orderCount, 0)} 单
                    </Badge>
                  </td>
                  <td className="text-right text-lg text-primary-700">{formatMoney(monthStats.totalRevenue)}</td>
                  <td className="text-right text-lg text-amber2-600">- {formatMoney(monthStats.totalCommission)}</td>
                  <td className="text-right text-lg">
                    <span className={monthStats.totalAdjustments >= 0 ? 'text-success2-600' : 'text-danger2-500'}>
                      {monthStats.totalAdjustments >= 0 ? '+' : ''}{formatMoney(monthStats.totalAdjustments)}
                    </span>
                  </td>
                  <td className="text-right text-xl text-food-700">{formatMoney(monthStats.totalPayable)}</td>
                  <td colSpan={2}>
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 text-sm text-success2-600">
                        <CheckCircle className="w-4 h-4" />已结 {formatMoney(monthStats.settledAmount)}
                      </span>
                      <span className="flex items-center gap-1 text-sm text-amber2-600">
                        <Clock className="w-4 h-4" />待结 {formatMoney(monthStats.pendingAmount)}
                      </span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <Modal
        isOpen={detailModal !== null}
        onClose={() => setDetailId(null)}
        title={detailModal ? `${detailModal.stallName} - ${monthLabel}结算详情` : ''}
        className="max-w-3xl"
        footer={
          detailModal ? (
            <>
              <button onClick={() => setDetailId(null)} className="btn-ghost">关闭</button>
              {detailModal.status === 'pending' && (
                <>
                  <button onClick={() => setDisputed(detailModal.id)} className="btn-danger flex items-center gap-2">
                    <XCircle className="w-4 h-4" />
                    标记异议
                  </button>
                  <button onClick={() => markSettled(detailModal.id)} className="btn-success flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    确认结算
                  </button>
                </>
              )}
              {detailModal.status === 'disputed' && (
                <button onClick={() => setPending(detailModal.id)} className="btn-primary flex items-center gap-2">
                  <RefreshCw className="w-4 h-4" />
                  重新待结
                </button>
              )}
            </>
          ) : null
        }
      >
        {detailModal && (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-primary-50 border border-primary-100">
                <p className="text-xs text-primary-600 mb-1 font-medium">总营收</p>
                <p className="text-2xl font-bold text-primary-700">{formatMoney(detailModal.totalRevenue)}</p>
                <p className="text-xs text-primary-600/70 mt-1">{detailModal.orderCount} 笔订单</p>
              </div>
              <div className="p-4 rounded-xl bg-amber2-50 border border-amber2-100">
                <p className="text-xs text-amber2-600 mb-1 font-medium">平台抽成</p>
                <p className="text-2xl font-bold text-amber2-600">{formatMoney(detailModal.totalCommission)}</p>
                <p className="text-xs text-amber2-600/70 mt-1">
                  {detailModal.totalRevenue > 0 ? ((detailModal.totalCommission / detailModal.totalRevenue) * 100).toFixed(1) : 0}% 抽成率
                </p>
              </div>
              <div className="p-4 rounded-xl bg-success2-50 border border-success2-100">
                <p className="text-xs text-success2-600 mb-1 font-medium">应结金额</p>
                <p className="text-2xl font-bold text-success2-600">{formatMoney(detailModal.netPayable)}</p>
                {detailModal.adjustments !== 0 && (
                  <p className={`text-xs font-medium mt-1 ${detailModal.adjustments >= 0 ? 'text-success2-600' : 'text-danger2-500'}`}>
                    调账: {detailModal.adjustments >= 0 ? '+' : ''}{formatMoney(detailModal.adjustments)}
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 bg-gradient-to-r from-neutral2-50 to-white rounded-xl border border-neutral2-200">
              <div className="flex items-center justify-between mb-3">
                <p className="font-bold text-neutral2-800 flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-primary-500" />
                  结算公式
                </p>
                {statusBadge(detailModal.status)}
              </div>
              <div className="font-mono text-sm space-y-2 bg-white rounded-lg p-4 border border-neutral2-200">
                <div className="flex items-center justify-between">
                  <span className="text-neutral2-600">总营收</span>
                  <span className="text-neutral2-800 font-bold">{formatMoney(detailModal.totalRevenue)}</span>
                </div>
                <div className="flex items-center justify-between text-amber2-600">
                  <span>− 平台抽成 ({detailModal.totalRevenue > 0 ? ((detailModal.totalCommission / detailModal.totalRevenue) * 100).toFixed(1) : 0}%)</span>
                  <span className="font-bold">− {formatMoney(detailModal.totalCommission)}</span>
                </div>
                {detailModal.adjustments !== 0 && (
                  <div className={`flex items-center justify-between ${detailModal.adjustments >= 0 ? 'text-success2-600' : 'text-danger2-500'}`}>
                    <span>{detailModal.adjustments >= 0 ? '+' : '−'} 调账金额</span>
                    <span className="font-bold">
                      {detailModal.adjustments >= 0 ? '+' : '−'} {formatMoney(Math.abs(detailModal.adjustments))}
                    </span>
                  </div>
                )}
                <div className="h-px bg-neutral2-200 my-2" />
                <div className="flex items-center justify-between text-lg text-food-600 pt-1">
                  <span className="font-bold">= 应结金额</span>
                  <span className="font-bold">{formatMoney(detailModal.netPayable)}</span>
                </div>
              </div>
            </div>

            {detailModal.status !== 'pending' && (
              <div className="p-4 rounded-xl border text-sm">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-neutral2-500" />
                  <span className="text-neutral2-600">
                    {detailModal.status === 'settled' ? '结算时间：' : '最后更新：'}
                  </span>
                  <span className="font-medium text-neutral2-800">
                    {detailModal.settledAt ? formatDateTime(detailModal.settledAt) : '—'}
                  </span>
                </div>
              </div>
            )}

            <div>
              <p className="font-bold text-neutral2-800 mb-3 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-amber2-500" />
                订单明细 ({(monthOrdersByStall.get(detailModal.stallId) || []).length} 笔)
              </p>
              <div className="max-h-60 overflow-y-auto border border-neutral2-200 rounded-xl">
                <table className="table">
                  <thead className="sticky top-0 bg-neutral2-50">
                    <tr>
                      <th className="py-2.5">时间</th>
                      <th className="py-2.5 text-right">金额</th>
                      <th className="py-2.5 text-right">抽成</th>
                      <th className="py-2.5 text-right">应得</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(monthOrdersByStall.get(detailModal.stallId) || [])
                      .sort((a, b) => b.paidAt - a.paidAt)
                      .slice(0, 50)
                      .map(o => (
                        <tr key={o.id} className="text-sm">
                          <td className="py-2 text-neutral2-600">{formatDateTime(o.paidAt)}</td>
                          <td className="py-2 text-right font-medium text-neutral2-800">{formatMoney(o.totalAmount)}</td>
                          <td className="py-2 text-right text-amber2-600">- {formatMoney(o.commissionAmount)}</td>
                          <td className="py-2 text-right font-medium text-success2-600">{formatMoney(o.stallEarning)}</td>
                        </tr>
                      ))}
                    {(monthOrdersByStall.get(detailModal.stallId) || []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-neutral2-500">本月暂无订单记录</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
