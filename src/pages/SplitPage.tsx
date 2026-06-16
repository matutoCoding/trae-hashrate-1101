import { useState, useMemo, useEffect } from 'react';
import {
  PieChart, DollarSign, Percent, ShoppingBag, CreditCard,
  Calendar, Store, ChevronDown, ChevronRight, Filter,
  TrendingUp, Utensils, Search, Download
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatMoney, formatDateTime } from '@/utils/format';
import { PAY_METHOD_LABELS } from '../../shared/types';
import { Badge } from '@/components/ui/Badge';
import type { PayMethod } from '../../shared/types';

export default function SplitPage() {
  const initData = useAppStore(s => s.initData);
  const orders = useAppStore(s => s.orders);
  const stalls = useAppStore(s => s.stalls);

  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'all'>('today');
  const [stallFilter, setStallFilter] = useState<string>('all');
  const [payMethodFilter, setPayMethodFilter] = useState<PayMethod | 'all'>('all');
  const [expandedStalls, setExpandedStalls] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { initData(); }, [initData]);

  const filteredOrders = useMemo(() => {
    const now = Date.now();
    const cutoff = {
      today: now - 24 * 60 * 60 * 1000,
      week: now - 7 * 24 * 60 * 60 * 1000,
      month: now - 30 * 24 * 60 * 60 * 1000,
      all: 0,
    }[dateRange];

    return orders.filter(o => {
      if (o.status === 'refunded') return false;
      if (o.paidAt < cutoff) return false;
      if (stallFilter !== 'all' && o.stallId !== stallFilter) return false;
      if (payMethodFilter !== 'all' && o.payMethod !== payMethodFilter) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const match = o.stallName.toLowerCase().includes(term) ||
          o.items.some(i => i.name.toLowerCase().includes(term));
        if (!match) return false;
      }
      return true;
    });
  }, [orders, dateRange, stallFilter, payMethodFilter, searchTerm]);

  const summary = useMemo(() => {
    const totalRevenue = filteredOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalCommission = filteredOrders.reduce((s, o) => s + o.commissionAmount, 0);
    const totalStallEarning = filteredOrders.reduce((s, o) => s + o.stallEarning, 0);
    return {
      orderCount: filteredOrders.length,
      totalRevenue,
      totalCommission,
      totalStallEarning,
      avgOrder: filteredOrders.length > 0 ? totalRevenue / filteredOrders.length : 0,
    };
  }, [filteredOrders]);

  const byStall = useMemo(() => {
    const map = new Map<string, typeof filteredOrders>();
    for (const o of filteredOrders) {
      if (!map.has(o.stallId)) map.set(o.stallId, []);
      map.get(o.stallId)!.push(o);
    }
    return Array.from(map.entries()).map(([stallId, stallOrders]) => {
      const stall = stalls.find(s => s.id === stallId);
      return {
        stallId,
        stallName: stall?.name || '未知档口',
        category: stall?.category || '其他',
        orderCount: stallOrders.length,
        revenue: stallOrders.reduce((s, o) => s + o.totalAmount, 0),
        commission: stallOrders.reduce((s, o) => s + o.commissionAmount, 0),
        earning: stallOrders.reduce((s, o) => s + o.stallEarning, 0),
        avgRate: stallOrders.length > 0
          ? (stallOrders.reduce((s, o) => s + o.commissionRate, 0) / stallOrders.length)
          : 0,
        orders: stallOrders.sort((a, b) => b.paidAt - a.paidAt),
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }, [filteredOrders, stalls]);

  const toggleStall = (stallId: string) => {
    const next = new Set(expandedStalls);
    if (next.has(stallId)) next.delete(stallId);
    else next.add(stallId);
    setExpandedStalls(next);
  };

  const payMethodColors: Record<PayMethod, string> = {
    wechat: 'bg-green-500',
    alipay: 'bg-blue-500',
    cash: 'bg-amber2-500',
    card: 'bg-purple-500',
  };

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">分账明细</h1>
          <p className="text-neutral2-500">按档口归属拆分每笔订单收入，实时计算平台抽成与档口应得</p>
        </div>
        <button className="btn-outline flex items-center gap-2">
          <Download className="w-4 h-4" />
          导出分账表
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="stat-card bg-gradient-to-br from-food-400 to-food-600 shadow-lg shadow-food-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <span className="text-4xl font-bold text-white/30">{summary.orderCount}</span>
            </div>
            <p className="text-white/80 text-sm mb-1">订单笔数</p>
            <p className="text-3xl font-bold text-white">{summary.orderCount} <span className="text-lg font-medium">笔</span></p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg shadow-primary-500/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-white/80 text-sm mb-1">总营收</p>
            <p className="text-3xl font-bold text-white">{formatMoney(summary.totalRevenue)}</p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-amber2-400 to-amber2-600 shadow-lg shadow-amber2-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Percent className="w-5 h-5 text-white" />
              </div>
              <Percent className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/80 text-sm mb-1">平台抽成</p>
            <p className="text-3xl font-bold text-white">{formatMoney(summary.totalCommission)}</p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-success2-400 to-success2-600 shadow-lg shadow-success2-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <PieChart className="w-5 h-5 text-white" />
              </div>
              <Store className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/80 text-sm mb-1">档口应得</p>
            <p className="text-3xl font-bold text-white">{formatMoney(summary.totalStallEarning)}</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-neutral2-500" />
              <div className="flex bg-neutral2-100 rounded-xl p-1">
                {(['today', 'week', 'month', 'all'] as const).map(r => (
                  <button
                    key={r}
                    onClick={() => setDateRange(r)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      dateRange === r
                        ? 'bg-white shadow text-primary-600'
                        : 'text-neutral2-600 hover:text-neutral2-800'
                    }`}
                  >
                    {r === 'today' ? '今日' : r === 'week' ? '本周' : r === 'month' ? '本月' : '全部'}
                  </button>
                ))}
              </div>
            </div>

            <select
              value={stallFilter}
              onChange={e => setStallFilter(e.target.value)}
              className="input w-44"
            >
              <option value="all">全部档口</option>
              {stalls.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            <select
              value={payMethodFilter}
              onChange={e => setPayMethodFilter(e.target.value as PayMethod | 'all')}
              className="input w-36"
            >
              <option value="all">全部支付</option>
              {Object.entries(PAY_METHOD_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-neutral2-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜索档口或菜品..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
        </div>

        {summary.totalRevenue > 0 && (
          <div className="mb-6 p-5 bg-gradient-to-r from-primary-50 via-white to-food-50 rounded-2xl border border-primary-100">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-neutral2-600 flex items-center gap-2">
                <PieChart className="w-4 h-4" />
                分账比例概览
              </span>
              <span className="text-xs text-neutral2-500">
                抽成率: {((summary.totalCommission / summary.totalRevenue) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-5 bg-neutral2-100 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-amber2-400 to-amber2-600 transition-all"
                style={{ width: `${(summary.totalCommission / summary.totalRevenue) * 100}%` }}
              />
              <div
                className="h-full bg-gradient-to-r from-success2-400 to-success2-600 transition-all"
                style={{ width: `${(summary.totalStallEarning / summary.totalRevenue) * 100}%` }}
              />
            </div>
            <div className="flex items-center justify-between mt-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-gradient-to-r from-amber2-400 to-amber2-600" />
                <span className="text-neutral2-600">平台抽成</span>
                <span className="font-bold text-amber2-600">
                  {((summary.totalCommission / summary.totalRevenue) * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-gradient-to-r from-success2-400 to-success2-600" />
                <span className="text-neutral2-600">档口应得</span>
                <span className="font-bold text-success2-600">
                  {((summary.totalStallEarning / summary.totalRevenue) * 100).toFixed(1)}%
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {byStall.length === 0 ? (
            <div className="py-16 text-center">
              <PieChart className="w-16 h-16 text-neutral2-300 mx-auto mb-4" />
              <p className="text-neutral2-500 mb-2">暂无分账数据</p>
              <p className="text-sm text-neutral2-400">调整筛选条件或等待新订单产生</p>
            </div>
          ) : (
            byStall.map(stall => {
              const expanded = expandedStalls.has(stall.stallId);
              return (
                <div
                  key={stall.stallId}
                  className="border border-neutral2-200 rounded-2xl overflow-hidden transition-all"
                >
                  <div
                    onClick={() => toggleStall(stall.stallId)}
                    className="p-5 bg-gradient-to-r from-neutral2-50 to-white hover:from-neutral2-100 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button className="w-8 h-8 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center hover:bg-primary-200 transition-colors">
                          {expanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-lg text-neutral2-800">{stall.stallName}</h3>
                            <Badge variant="info" size="sm">{stall.category}</Badge>
                          </div>
                          <p className="text-sm text-neutral2-500 mt-0.5">
                            平均抽成 {(stall.avgRate * 100).toFixed(0)}% · {stall.orderCount} 笔订单
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-8">
                        <div className="text-right">
                          <p className="text-xs text-neutral2-500 mb-0.5">营收</p>
                          <p className="font-bold text-lg text-primary-600">{formatMoney(stall.revenue)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-neutral2-500 mb-0.5">抽成</p>
                          <p className="font-bold text-lg text-amber2-600">{formatMoney(stall.commission)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-neutral2-500 mb-0.5">档口应得</p>
                          <p className="font-bold text-lg text-success2-600">{formatMoney(stall.earning)}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {expanded && (
                    <div className="border-t border-neutral2-200">
                      <div className="overflow-x-auto">
                        <table className="table">
                          <thead>
                            <tr>
                              <th>订单号</th>
                              <th>下单时间</th>
                              <th>菜品明细</th>
                              <th>支付方式</th>
                              <th className="text-right">订单金额</th>
                              <th className="text-right">抽成比例</th>
                              <th className="text-right">平台抽成</th>
                              <th className="text-right">档口应得</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stall.orders.map(order => (
                              <tr key={order.id}>
                                <td>
                                  <span className="font-mono text-sm text-neutral2-700">
                                    #{order.id.slice(0, 8).toUpperCase()}
                                  </span>
                                </td>
                                <td className="text-sm text-neutral2-600">
                                  {formatDateTime(order.paidAt)}
                                </td>
                                <td>
                                  <div className="space-y-0.5">
                                    {order.items.slice(0, 2).map((item, i) => (
                                      <div key={i} className="text-sm text-neutral2-600 flex items-center gap-1.5">
                                        <Utensils className="w-3 h-3 text-neutral2-400 flex-shrink-0" />
                                        <span>{item.name}</span>
                                        <span className="text-neutral2-400">×{item.quantity}</span>
                                        <span className="text-neutral2-500 ml-auto">{formatMoney(item.price * item.quantity)}</span>
                                      </div>
                                    ))}
                                    {order.items.length > 2 && (
                                      <p className="text-xs text-neutral2-400">+{order.items.length - 2} 更多...</p>
                                    )}
                                  </div>
                                </td>
                                <td>
                                  <div className="flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${payMethodColors[order.payMethod]}`} />
                                    <span className="text-sm text-neutral2-600">
                                      {PAY_METHOD_LABELS[order.payMethod]}
                                    </span>
                                  </div>
                                </td>
                                <td className="text-right font-bold text-neutral2-800">
                                  {formatMoney(order.totalAmount)}
                                </td>
                                <td className="text-right">
                                  <Badge variant="warning" size="sm">
                                    {(order.commissionRate * 100).toFixed(0)}%
                                  </Badge>
                                </td>
                                <td className="text-right font-medium text-amber2-600">
                                  - {formatMoney(order.commissionAmount)}
                                </td>
                                <td className="text-right font-bold text-success2-600">
                                  {formatMoney(order.stallEarning)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr className="bg-neutral2-50 font-bold">
                              <td colSpan={4} className="text-neutral2-700">{stall.stallName} 合计</td>
                              <td className="text-right text-neutral2-800">{formatMoney(stall.revenue)}</td>
                              <td></td>
                              <td className="text-right text-amber2-600">- {formatMoney(stall.commission)}</td>
                              <td className="text-right text-success2-600">{formatMoney(stall.earning)}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
