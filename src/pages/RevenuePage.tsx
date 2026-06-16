import { useState, useMemo, useEffect } from 'react';
import {
  TrendingUp, DollarSign, Percent, Wallet, BarChart3,
  Calendar, Store, ArrowUpRight, PiggyBank, Coins,
  ChevronUp, ChevronDown, Activity, Target
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatMoney, formatNumber, round2 } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';

export default function RevenuePage() {
  const initData = useAppStore(s => s.initData);
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('day');
  const allOrders = useAppStore(s => s.orders);
  const allStalls = useAppStore(s => s.stalls);

  useEffect(() => { initData(); }, [initData]);

  const revenue = useMemo(() => {
    const now = Date.now();
    const ms =
      period === 'day' ? 24 * 60 * 60 * 1000 :
      period === 'week' ? 7 * 24 * 60 * 60 * 1000 :
      30 * 24 * 60 * 60 * 1000;

    const cutoff = now - ms;
    const periodOrders = allOrders.filter(o => o.paidAt >= cutoff && o.status !== 'refunded');

    const byStall = allStalls.map(stall => {
      const so = periodOrders.filter(o => o.stallId === stall.id);
      return {
        stallId: stall.id,
        stallName: stall.name,
        revenue: round2(so.reduce((sum, o) => sum + o.totalAmount, 0)),
        commission: round2(so.reduce((sum, o) => sum + o.commissionAmount, 0)),
        earning: round2(so.reduce((sum, o) => sum + o.stallEarning, 0)),
        orderCount: so.length,
      };
    }).filter(b => b.orderCount > 0);

    return {
      period: period === 'day' ? '今日' : period === 'week' ? '本周' : '本月',
      totalRevenue: round2(periodOrders.reduce((sum, o) => sum + o.totalAmount, 0)),
      totalCommission: round2(periodOrders.reduce((sum, o) => sum + o.commissionAmount, 0)),
      totalStallEarning: round2(periodOrders.reduce((sum, o) => sum + o.stallEarning, 0)),
      orderCount: periodOrders.length,
      byStall,
    };
  }, [period, allOrders, allStalls]);

  const stallRanking = useMemo(() => {
    return [...revenue.byStall].sort((a, b) => b.revenue - a.revenue);
  }, [revenue.byStall]);

  const maxRevenue = stallRanking.length > 0 ? stallRanking[0].revenue : 1;

  const dailyTrend = useMemo(() => {
    const days = period === 'day' ? 7 : period === 'week' ? 7 : 14;
    const result: { day: string; revenue: number; commission: number; earning: number }[] = [];
    const now = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      const dayOrders = allOrders.filter(o =>
        o.paidAt >= dayStart && o.paidAt < dayEnd && o.status !== 'refunded'
      );

      result.push({
        day: `${d.getMonth() + 1}/${d.getDate()}`,
        revenue: dayOrders.reduce((s, o) => s + o.totalAmount, 0),
        commission: dayOrders.reduce((s, o) => s + o.commissionAmount, 0),
        earning: dayOrders.reduce((s, o) => s + o.stallEarning, 0),
      });
    }
    return result;
  }, [period, allOrders]);

  const maxDaily = Math.max(...dailyTrend.map(d => d.revenue), 1);

  const periodLabels = {
    day: { label: '今日', short: '日' },
    week: { label: '本周', short: '周' },
    month: { label: '本月', short: '月' },
  };

  const payMethodStats = useMemo(() => {
    const now = Date.now();
    const ms = period === 'day' ? 24 * 60 * 60 * 1000 : period === 'week' ? 7 * 24 * 60 * 60 * 1000 : 30 * 24 * 60 * 60 * 1000;
    const cutoff = now - ms;
    const periodOrders = allOrders.filter(o => o.paidAt >= cutoff && o.status !== 'refunded');

    const map: Record<string, number> = {};
    for (const o of periodOrders) {
      map[o.payMethod] = (map[o.payMethod] || 0) + o.totalAmount;
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
    const labels: Record<string, string> = {
      wechat: '微信支付', alipay: '支付宝', cash: '现金', card: '银行卡',
    };
    const colors: Record<string, string> = {
      wechat: 'from-green-400 to-green-600',
      alipay: 'from-blue-400 to-blue-600',
      cash: 'from-amber2-400 to-amber2-600',
      card: 'from-purple-400 to-purple-600',
    };
    return entries.map(([k, v]) => ({
      key: k,
      label: labels[k] || k,
      amount: v,
      percent: revenue.totalRevenue > 0 ? (v / revenue.totalRevenue) * 100 : 0,
      color: colors[k] || 'from-neutral2-400 to-neutral2-600',
    }));
  }, [period, allOrders, revenue.totalRevenue]);

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">收入归集</h1>
          <p className="text-neutral2-500">多维度统计营收数据，追踪各档口收入排行与趋势变化</p>
        </div>
        <div className="flex bg-neutral2-100 rounded-xl p-1">
          {(['day', 'week', 'month'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                period === p
                  ? 'bg-white shadow text-primary-600'
                  : 'text-neutral2-600 hover:text-neutral2-800'
              }`}
            >
              <Calendar className="w-4 h-4" />
              {periodLabels[p].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="stat-card bg-gradient-to-br from-food-400 via-food-500 to-food-700 shadow-lg shadow-food-500/30">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between mb-5">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <DollarSign className="w-7 h-7 text-white" />
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
                <ArrowUpRight className="w-3 h-3" />
                +18.2%
              </div>
            </div>
            <p className="text-white/80 text-sm mb-1">{periodLabels[period].label}总营收</p>
            <p className="text-4xl font-bold text-white tracking-tight">
              {formatMoney(revenue.totalRevenue)}
            </p>
            <div className="mt-4 flex items-center justify-between pt-4 border-t border-white/20">
              <div>
                <p className="text-white/70 text-xs">订单笔数</p>
                <p className="text-white font-bold">{formatNumber(revenue.orderCount)} 笔</p>
              </div>
              <div>
                <p className="text-white/70 text-xs">客单价</p>
                <p className="text-white font-bold">
                  {formatMoney(revenue.orderCount > 0 ? revenue.totalRevenue / revenue.orderCount : 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-amber2-400 via-amber2-500 to-amber2-700 shadow-lg shadow-amber2-500/30">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between mb-5">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Percent className="w-7 h-7 text-white" />
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
                <Activity className="w-3 h-3" />
                平台收益
              </div>
            </div>
            <p className="text-white/80 text-sm mb-1">{periodLabels[period].label}抽成总额</p>
            <p className="text-4xl font-bold text-white tracking-tight">
              {formatMoney(revenue.totalCommission)}
            </p>
            <div className="mt-4 flex items-center justify-between pt-4 border-t border-white/20">
              <div>
                <p className="text-white/70 text-xs">综合抽成率</p>
                <p className="text-white font-bold">
                  {revenue.totalRevenue > 0 ? ((revenue.totalCommission / revenue.totalRevenue) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <div>
                <p className="text-white/70 text-xs">档口数</p>
                <p className="text-white font-bold">{revenue.byStall.length} 个</p>
              </div>
            </div>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-success2-400 via-success2-500 to-success2-700 shadow-lg shadow-success2-500/30">
          <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
          <div className="absolute -right-5 -bottom-5 w-24 h-24 rounded-full bg-white/5" />
          <div className="relative">
            <div className="flex items-start justify-between mb-5">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Wallet className="w-7 h-7 text-white" />
              </div>
              <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 text-white text-xs font-medium">
                <Target className="w-3 h-3" />
                结算依据
              </div>
            </div>
            <p className="text-white/80 text-sm mb-1">{periodLabels[period].label}档口应得</p>
            <p className="text-4xl font-bold text-white tracking-tight">
              {formatMoney(revenue.totalStallEarning)}
            </p>
            <div className="mt-4 flex items-center justify-between pt-4 border-t border-white/20">
              <div>
                <p className="text-white/70 text-xs">占比</p>
                <p className="text-white font-bold">
                  {revenue.totalRevenue > 0 ? ((revenue.totalStallEarning / revenue.totalRevenue) * 100).toFixed(1) : 0}%
                </p>
              </div>
              <div>
                <p className="text-white/70 text-xs">均单应得</p>
                <p className="text-white font-bold">
                  {formatMoney(revenue.orderCount > 0 ? revenue.totalStallEarning / revenue.orderCount : 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-lg text-neutral2-800 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary-500" />
                {periodLabels[period].label}营收趋势
              </h3>
              <p className="text-sm text-neutral2-500 mt-0.5">近 {dailyTrend.length} 天营收变化情况</p>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-gradient-to-r from-food-400 to-food-600" />
                <span className="text-neutral2-600">总营收</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-gradient-to-r from-amber2-400 to-amber2-600" />
                <span className="text-neutral2-600">抽成</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-gradient-to-r from-success2-400 to-success2-600" />
                <span className="text-neutral2-600">档口应得</span>
              </div>
            </div>
          </div>

          <div className="h-64 flex items-end justify-between gap-2 px-2">
            {dailyTrend.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-2 group">
                <div className="w-full h-full flex items-end gap-0.5 relative">
                  <div
                    className="flex-1 bg-gradient-to-t from-success2-500 to-success2-300 rounded-t-lg transition-all group-hover:opacity-80"
                    style={{ height: `${(d.earning / maxDaily) * 100}%` }}
                    title={`档口应得: ${formatMoney(d.earning)}`}
                  />
                  <div
                    className="flex-1 bg-gradient-to-t from-amber2-500 to-amber2-300 rounded-t-lg transition-all group-hover:opacity-80"
                    style={{ height: `${(d.commission / maxDaily) * 100}%` }}
                    title={`平台抽成: ${formatMoney(d.commission)}`}
                  />
                </div>
                <span className="text-xs text-neutral2-500 font-medium group-hover:text-primary-600 transition-colors">
                  {d.day}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-7 gap-2 pt-4 border-t border-neutral2-100">
            {dailyTrend.map((d, i) => (
              <div key={i} className="text-center">
                <p className="text-xs text-neutral2-500 mb-1">{d.day}</p>
                <p className="text-sm font-bold text-food-600">{formatMoney(d.revenue)}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="mb-6">
            <h3 className="font-bold text-lg text-neutral2-800 flex items-center gap-2">
              <Coins className="w-5 h-5 text-amber2-500" />
              支付方式分布
            </h3>
            <p className="text-sm text-neutral2-500 mt-0.5">各支付渠道占比统计</p>
          </div>

          <div className="space-y-5">
            {payMethodStats.length === 0 ? (
              <div className="py-12 text-center">
                <PiggyBank className="w-12 h-12 text-neutral2-300 mx-auto mb-3" />
                <p className="text-neutral2-500 text-sm">暂无支付数据</p>
              </div>
            ) : (
              payMethodStats.map((p, i) => (
                <div key={p.key}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${p.color} flex items-center justify-center shadow-sm`}>
                        <span className="text-white text-xs font-bold">{i + 1}</span>
                      </div>
                      <span className="font-medium text-neutral2-700">{p.label}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-neutral2-800">{formatMoney(p.amount)}</p>
                      <p className="text-xs text-neutral2-500">{p.percent.toFixed(1)}%</p>
                    </div>
                  </div>
                  <div className="h-2.5 bg-neutral2-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${p.color} transition-all`}
                      style={{ width: `${p.percent}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-6 p-4 bg-gradient-to-r from-primary-50 to-food-50 rounded-xl border border-primary-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-neutral2-500">资金池总额</p>
                <p className="text-2xl font-bold text-primary-700 mt-1">
                  {formatMoney(revenue.totalRevenue)}
                </p>
              </div>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-food-500 flex items-center justify-center shadow-lg shadow-primary-500/30">
                <PiggyBank className="w-7 h-7 text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-bold text-lg text-neutral2-800 flex items-center gap-2">
              <Store className="w-5 h-5 text-success2-500" />
              档口营收排行榜
            </h3>
            <p className="text-sm text-neutral2-500 mt-0.5">按营收降序排列，点击可查看详细分账</p>
          </div>
          <Badge variant="primary" size="md" className="flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            共 {stallRanking.length} 个档口
          </Badge>
        </div>

        <div className="space-y-4">
          {stallRanking.length === 0 ? (
            <div className="py-12 text-center">
              <Store className="w-12 h-12 text-neutral2-300 mx-auto mb-3" />
              <p className="text-neutral2-500 text-sm">暂无档口营收数据</p>
            </div>
          ) : (
            stallRanking.map((stall, i) => {
              const isTop3 = i < 3;
              const medals = ['🥇', '🥈', '🥉'];
              return (
                <div
                  key={stall.stallId}
                  className={`p-4 rounded-2xl transition-all hover:shadow-md ${
                    isTop3
                      ? 'bg-gradient-to-r from-primary-50/50 via-white to-food-50/50 border border-primary-100'
                      : 'bg-neutral2-50/50 border border-neutral2-200'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl font-bold ${
                      isTop3
                        ? 'bg-gradient-to-br from-primary-100 to-food-100 shadow-sm'
                        : 'bg-neutral2-100 text-neutral2-500'
                    }`}>
                      {isTop3 ? medals[i] : i + 1}
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <h4 className="font-bold text-neutral2-800 flex items-center gap-2">
                            {stall.stallName}
                            {isTop3 && (
                              <Badge variant={i === 0 ? 'primary' : i === 1 ? 'info' : 'warning'} size="sm">
                                TOP {i + 1}
                              </Badge>
                            )}
                          </h4>
                          <p className="text-xs text-neutral2-500 mt-0.5">
                            {stall.orderCount} 笔订单 · 客单价 {formatMoney(stall.orderCount > 0 ? stall.revenue / stall.orderCount : 0)}
                          </p>
                        </div>
                        <div className="flex items-center gap-6 text-right">
                          <div>
                            <p className="text-xs text-neutral2-500 mb-0.5">营收</p>
                            <p className="font-bold text-lg text-primary-600">{formatMoney(stall.revenue)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral2-500 mb-0.5">抽成</p>
                            <p className="font-bold text-amber2-600">{formatMoney(stall.commission)}</p>
                          </div>
                          <div>
                            <p className="text-xs text-neutral2-500 mb-0.5">应得</p>
                            <p className="font-bold text-success2-600">{formatMoney(stall.earning)}</p>
                          </div>
                        </div>
                      </div>

                      <div className="relative h-3 bg-neutral2-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary-400 via-food-400 to-food-600 rounded-full transition-all"
                          style={{ width: `${(stall.revenue / maxRevenue) * 100}%` }}
                        />
                        <div
                          className="absolute top-0 h-full bg-gradient-to-r from-amber2-400 to-amber2-600 rounded-r-full opacity-80"
                          style={{
                            left: `${((stall.revenue - stall.commission) / maxRevenue) * 100}%`,
                            width: `${(stall.commission / maxRevenue) * 100}%`,
                          }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1.5 text-xs text-neutral2-500">
                        <span className="flex items-center gap-1">
                          市占率 <span className="font-bold text-neutral2-700">
                            {revenue.totalRevenue > 0 ? ((stall.revenue / revenue.totalRevenue) * 100).toFixed(1) : 0}%
                          </span>
                        </span>
                        <span className="flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded bg-gradient-to-r from-primary-400 to-food-600" />
                            档口所得 {(stall.earning / maxRevenue * 100).toFixed(0)}%
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded bg-gradient-to-r from-amber2-400 to-amber2-600" />
                            抽成 {(stall.commission / maxRevenue * 100).toFixed(0)}%
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
