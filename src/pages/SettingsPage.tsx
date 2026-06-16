import { useState, useMemo, useEffect } from 'react';
import {
  Settings, Megaphone, AlertTriangle, Percent, RotateCcw,
  Download, Database, Building2, Phone, MapPin, Mail,
  Clock, RefreshCw, CheckCircle2, Shield, Zap, Eye, EyeOff,
  Volume2, Bell, Store
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatMoney, formatDuration } from '@/utils/format';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';

export default function SettingsPage() {
  const initData = useAppStore(s => s.initData);
  const config = useAppStore(s => s.config);
  const updateConfig = useAppStore(s => s.updateConfig);
  const stalls = useAppStore(s => s.stalls);
  const orders = useAppStore(s => s.orders);
  const tickets = useAppStore(s => s.tickets);
  const settlements = useAppStore(s => s.settlements);

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => { initData(); }, [initData]);

  const impactPreview = useMemo(() => {
    const previewRates = [0.1, 0.12, 0.15, 0.18, 0.2, 0.25];
    const monthRevenue = orders.reduce((s, o) => {
      const now = new Date();
      const d = new Date(o.paidAt);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && o.status !== 'refunded') {
        return s + o.totalAmount;
      }
      return s;
    }, 0);
    return previewRates.map(r => ({
      rate: r,
      commission: monthRevenue * r,
      stallEarning: monthRevenue * (1 - r),
      diff: (r - config.globalCommissionRate) * monthRevenue,
    }));
  }, [orders, config.globalCommissionRate]);

  const dataStats = useMemo(() => {
    const activeStallCount = stalls.filter(s => s.status === 'active').length;
    const settlementMonths = new Set(settlements.map(s => s.yearMonth)).size;
    return {
      stalls: stalls.length,
      activeStalls: activeStallCount,
      orders: orders.length,
      tickets: tickets.length,
      settlements: settlements.length,
      settlementMonths,
      totalRevenue: orders.reduce((s, o) => s + o.totalAmount, 0),
    };
  }, [stalls, orders, tickets, settlements]);

  const exportData = () => {
    const exportObj = {
      exportedAt: new Date().toISOString(),
      config,
      stalls,
      orders,
      tickets,
      settlements,
    };
    const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `food-court-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    localStorage.removeItem('food-court-store');
    setConfirmReset(false);
    setResetDone(true);
    setTimeout(() => {
      setResetDone(false);
      location.reload();
    }, 1500);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">系统设置</h1>
          <p className="text-neutral2-500">配置排队叫号规则、抽成比例及数据管理选项</p>
        </div>
        <Badge variant="primary" size="md" className="flex items-center gap-1.5 px-4 py-1.5">
          <Shield className="w-3.5 h-3.5" />
          管理员权限
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30">
                <Megaphone className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-neutral2-800">叫号规则配置</h3>
                <p className="text-sm text-neutral2-500">控制叫号超时、过号作废等核心业务参数</p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-5 bg-gradient-to-r from-primary-50 via-white to-food-50 rounded-2xl border border-primary-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <label className="font-bold text-neutral2-800 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary-500" />
                      叫号超时时间
                    </label>
                    <p className="text-sm text-neutral2-500 mt-0.5">叫号后未取餐超过此时间判定为过号</p>
                  </div>
                  <div className="text-right">
                    <p className="text-3xl font-bold text-primary-600">{config.callTimeoutSeconds}</p>
                    <p className="text-sm text-neutral2-500">秒 · {formatDuration(config.callTimeoutSeconds)}</p>
                  </div>
                </div>
                <input
                  type="range"
                  min="30"
                  max="600"
                  step="10"
                  value={config.callTimeoutSeconds}
                  onChange={e => updateConfig({ callTimeoutSeconds: Number(e.target.value) })}
                  className="w-full h-2 bg-neutral2-200 rounded-full appearance-none cursor-pointer accent-primary-500
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5
                    [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-lg
                    [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary-500 [&::-webkit-slider-thumb]:cursor-pointer"
                />
                <div className="flex justify-between mt-2 text-xs text-neutral2-400 font-medium">
                  <span>30秒</span>
                  <span>1分钟</span>
                  <span>3分钟</span>
                  <span>5分钟</span>
                  <span>10分钟</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-amber2-200 bg-gradient-to-br from-amber2-50 to-white">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-bold text-neutral2-800 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber2-500" />
                      最大过号次数
                    </label>
                    <Badge variant="warning" size="md" className="text-base px-3 py-0.5">
                      {config.maxSkipCount} 次
                    </Badge>
                  </div>
                  <p className="text-sm text-neutral2-500 mb-4">连续过号此次数后订单自动作废，避免恶意占位</p>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(n => (
                      <button
                        key={n}
                        onClick={() => updateConfig({ maxSkipCount: n })}
                        className={`flex-1 py-2.5 rounded-xl font-bold transition-all ${
                          config.maxSkipCount === n
                            ? 'bg-gradient-to-br from-amber2-500 to-amber2-700 text-white shadow-lg shadow-amber2-500/30 scale-105'
                            : 'bg-white border border-neutral2-200 text-neutral2-600 hover:border-amber2-300 hover:text-amber2-600'
                        }`}
                      >
                        {n} 次
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-2xl border border-primary-200 bg-gradient-to-br from-primary-50 to-white">
                  <div className="flex items-center justify-between mb-3">
                    <label className="font-bold text-neutral2-800 flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary-500" />
                      平台名称
                    </label>
                    <Badge variant="primary" size="md">
                      广场标识
                    </Badge>
                  </div>
                  <p className="text-sm text-neutral2-500 mb-3">显示于叫号大屏、打印小票及结算单据上</p>
                  <input
                    type="text"
                    value={config.platformName}
                    onChange={e => updateConfig({ platformName: e.target.value })}
                    className="input w-full text-lg font-bold"
                    placeholder="请输入美食广场名称"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-neutral2-50 border border-neutral2-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-neutral2-500" />
                      <span className="font-medium text-neutral2-700">叫号语音提醒</span>
                    </div>
                    <button className="w-12 h-6 rounded-full bg-success2-500 relative transition-colors">
                      <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white shadow-md" />
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-neutral2-50 border border-neutral2-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="w-4 h-4 text-neutral2-500" />
                      <span className="font-medium text-neutral2-700">过号桌面通知</span>
                    </div>
                    <button className="w-12 h-6 rounded-full bg-success2-500 relative transition-colors">
                      <span className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-white shadow-md" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber2-400 to-amber2-600 flex items-center justify-center shadow-lg shadow-amber2-500/30">
                <Percent className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-xl text-neutral2-800">抽成比例设置</h3>
                <p className="text-sm text-neutral2-500">全局抽成将应用于未单独设置抽成的档口</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-neutral2-500">当前设置</p>
                <p className="text-3xl font-bold text-amber2-600">
                  {(config.globalCommissionRate * 100).toFixed(0)}<span className="text-lg">%</span>
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-amber2-200 bg-gradient-to-r from-amber2-50/50 via-white to-amber2-50/50 mb-6">
              <div className="flex items-end gap-4 mb-5">
                <div className="flex-1">
                  <input
                    type="range"
                    min="0"
                    max="50"
                    step="1"
                    value={config.globalCommissionRate * 100}
                    onChange={e => updateConfig({ globalCommissionRate: Number(e.target.value) / 100 })}
                    className="w-full h-2.5 bg-neutral2-200 rounded-full appearance-none cursor-pointer accent-amber2-500
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6
                      [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-xl
                      [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-amber2-500 [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                  <div className="flex justify-between mt-2 text-xs text-neutral2-400 font-medium">
                    <span>0%</span>
                    <span>10%</span>
                    <span>20%</span>
                    <span>30%</span>
                    <span>50%</span>
                  </div>
                </div>
                <div className="relative w-28">
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={config.globalCommissionRate * 100}
                    onChange={e => updateConfig({ globalCommissionRate: Number(e.target.value) / 100 })}
                    className="input w-full pl-4 pr-8 py-3 text-xl font-bold text-center text-amber2-600"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-amber2-500">%</span>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2 mb-4">
                {[8, 10, 12, 15, 20].map(r => {
                  const active = Math.round(config.globalCommissionRate * 100) === r;
                  return (
                    <button
                      key={r}
                      onClick={() => updateConfig({ globalCommissionRate: r / 100 })}
                      className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                        active
                          ? 'bg-gradient-to-br from-amber2-500 to-amber2-700 text-white shadow-md scale-105'
                          : 'bg-white border border-neutral2-200 text-neutral2-600 hover:border-amber2-300 hover:text-amber2-600'
                      }`}
                    >
                      {r}% 快捷
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 p-3 bg-amber2-100/50 rounded-xl text-sm">
                <Zap className="w-4 h-4 text-amber2-600 flex-shrink-0" />
                <p className="text-amber2-700">
                  提示：各档口可在 <span className="font-bold">档口管理</span> 页面单独设置抽成比例，单独设置的档口不受全局影响
                </p>
              </div>
            </div>

            <div>
              <p className="font-bold text-neutral2-800 mb-3 flex items-center gap-2">
                <Eye className="w-4 h-4 text-primary-500" />
                抽成率调整影响预览 <span className="text-xs font-normal text-neutral2-500">(基于本月营收测算)</span>
              </p>
              <div className="overflow-x-auto rounded-2xl border border-neutral2-200">
                <table className="table">
                  <thead>
                    <tr>
                      <th>抽成率</th>
                      <th className="text-right">平台抽成</th>
                      <th className="text-right">档口应得</th>
                      <th className="text-right">与当前差异</th>
                      <th>推荐度</th>
                    </tr>
                  </thead>
                  <tbody>
                    {impactPreview.map(p => {
                      const isCurrent = Math.abs(p.rate - config.globalCommissionRate) < 0.001;
                      return (
                        <tr
                          key={p.rate}
                          className={isCurrent ? 'bg-primary-50/80' : 'hover:bg-neutral2-50 cursor-pointer'}
                          onClick={() => updateConfig({ globalCommissionRate: p.rate })}
                        >
                          <td>
                            <div className="flex items-center gap-2">
                              <Badge variant={isCurrent ? 'primary' : 'default'} size="md" className="text-base px-3 py-1">
                                {(p.rate * 100).toFixed(0)}%
                              </Badge>
                              {isCurrent && <Badge variant="success" size="sm">当前</Badge>}
                            </div>
                          </td>
                          <td className="text-right font-bold text-amber2-600">{formatMoney(p.commission)}</td>
                          <td className="text-right font-medium text-success2-600">{formatMoney(p.stallEarning)}</td>
                          <td className="text-right">
                            {Math.abs(p.diff) < 0.01 ? (
                              <Badge variant="default" size="sm">— 基准 —</Badge>
                            ) : p.diff > 0 ? (
                              <span className="text-danger2-500 font-bold flex items-center justify-end gap-1">
                                平台 +{formatMoney(p.diff)}
                              </span>
                            ) : (
                              <span className="text-success2-600 font-bold flex items-center justify-end gap-1">
                                档口 +{formatMoney(Math.abs(p.diff))}
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="flex gap-0.5">
                              {[1, 2, 3, 4, 5].map(s => (
                                <div
                                  key={s}
                                  className={`w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold ${
                                    (p.rate <= 0.1 && s <= 5) ||
                                    (p.rate === 0.12 && s <= 5) ||
                                    (p.rate === 0.15 && s <= 4) ||
                                    (p.rate === 0.18 && s <= 3) ||
                                    (p.rate === 0.2 && s <= 2) ||
                                    (p.rate === 0.25 && s <= 1)
                                      ? 'bg-gradient-to-br from-primary-400 to-food-500 text-white'
                                      : 'bg-neutral2-100 text-neutral2-400'
                                  }`}
                                >
                                  ★
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-danger2-400 to-danger2-600 flex items-center justify-center shadow-lg shadow-danger2-500/30">
                <Database className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-xl text-neutral2-800">数据管理</h3>
                <p className="text-sm text-neutral2-500">备份导出或重置系统所有业务数据</p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3 mb-6">
              {[
                { label: '档口数', value: dataStats.stalls, icon: Building2, color: 'primary' },
                { label: '订单数', value: dataStats.orders, icon: Megaphone, color: 'food' },
                { label: '排队号', value: dataStats.tickets, icon: Clock, color: 'amber2' },
                { label: '结算单', value: dataStats.settlements, icon: Percent, color: 'success2' },
                { label: '总营收', value: formatMoney(dataStats.totalRevenue).replace('¥', ''), icon: Database, color: 'danger2' },
              ].map(s => (
                <div key={s.label} className="p-4 rounded-xl bg-neutral2-50 border border-neutral2-200 text-center">
                  <p className="text-xs text-neutral2-500 mb-2">{s.label}</p>
                  <p className="text-xl font-bold text-neutral2-800 truncate">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={exportData}
                className="p-5 rounded-2xl border-2 border-dashed border-primary-300 bg-gradient-to-br from-primary-50/50 to-white hover:border-primary-500 hover:shadow-lg hover:shadow-primary-500/20 transition-all group text-left"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 group-hover:bg-primary-200 flex items-center justify-center transition-colors">
                    <Download className="w-6 h-6 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-neutral2-800 group-hover:text-primary-700 transition-colors">导出数据备份</h4>
                    <p className="text-sm text-neutral2-500 mt-1">
                      将所有档口、订单、排队、结算数据导出为 JSON 文件，可用于迁移或存档
                    </p>
                    <Badge variant="info" size="sm" className="mt-3">推荐每周备份</Badge>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setConfirmReset(true)}
                className="p-5 rounded-2xl border-2 border-dashed border-danger2-300 bg-gradient-to-br from-danger2-50/50 to-white hover:border-danger2-500 hover:shadow-lg hover:shadow-danger2-500/20 transition-all group text-left"
              >
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-danger2-100 group-hover:bg-danger2-200 flex items-center justify-center transition-colors">
                    <RotateCcw className="w-6 h-6 text-danger2-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-bold text-lg text-neutral2-800 group-hover:text-danger2-700 transition-colors">重置系统数据</h4>
                    <p className="text-sm text-neutral2-500 mt-1">
                      <span className="text-danger2-500 font-medium">⚠ 危险操作：</span>清除所有业务数据，恢复为初始演示状态
                    </p>
                    <Badge variant="danger" size="sm" className="mt-3">不可恢复，请先备份</Badge>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-food-400 to-food-600 flex items-center justify-center shadow-lg shadow-food-500/30">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-neutral2-800">平台信息</h3>
                <p className="text-xs text-neutral2-500">美食广场基础信息展示</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-3 border-b border-neutral2-100">
                <span className="text-neutral2-500 flex items-center gap-2">
                  <Building2 className="w-4 h-4" /> 广场名称
                </span>
                <span className="font-bold text-neutral2-800">{config.platformName}</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-neutral2-100">
                <span className="text-neutral2-500 flex items-center gap-2">
                  <Store className="w-4 h-4" /> 入驻档口
                </span>
                <Badge variant="primary" size="md">{dataStats.activeStalls} / {dataStats.stalls} 营业中</Badge>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-neutral2-100">
                <span className="text-neutral2-500 flex items-center gap-2">
                  <Phone className="w-4 h-4" /> 招商热线
                </span>
                <span className="font-medium text-neutral2-700">400-888-1234</span>
              </div>
              <div className="flex items-center justify-between py-3 border-b border-neutral2-100">
                <span className="text-neutral2-500 flex items-center gap-2">
                  <Mail className="w-4 h-4" /> 联系邮箱
                </span>
                <span className="font-medium text-neutral2-700">business@foodcourt.com</span>
              </div>
              <div className="flex items-center justify-between py-3">
                <span className="text-neutral2-500 flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> 广场地址
                </span>
                <span className="font-medium text-neutral2-700 text-right max-w-[60%]">
                  市中心美食街 88 号
                </span>
              </div>
            </div>

            <div className="mt-5 p-4 bg-gradient-to-br from-primary-500 via-food-500 to-amber2-500 rounded-2xl text-white shadow-lg shadow-primary-500/30">
              <div className="flex items-center justify-between mb-3">
              <span className="text-white/90 text-sm font-medium">累计结算周期</span>
              <Badge variant="primary" size="sm" className="bg-white/20 text-white border-0">
                {dataStats.settlementMonths} 个月
              </Badge>
            </div>
              <p className="text-3xl font-bold tracking-tight">
                {formatMoney(dataStats.totalRevenue)}
              </p>
              <p className="text-white/80 text-sm mt-1">平台累计流水总额</p>
            </div>
          </div>

          <div className="card">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-success2-400 to-success2-600 flex items-center justify-center shadow-lg shadow-success2-500/30">
                <RefreshCw className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-neutral2-800">系统状态</h3>
                <p className="text-xs text-neutral2-500">实时监控核心服务</p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                { label: '排队叫号服务', status: 'ok', desc: '正常运行', icon: Megaphone },
                { label: '过号自动判定', status: 'ok', desc: `${config.callTimeoutSeconds}秒超时`, icon: AlertTriangle },
                { label: '实时分账计算', status: 'ok', desc: `抽成 ${(config.globalCommissionRate * 100).toFixed(0)}%`, icon: Percent },
                { label: '月度结算模块', status: 'ok', desc: '每月自动核算', icon: Database },
                { label: '本地数据存储', status: 'ok', desc: 'localStorage', icon: Shield },
              ].map(s => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="flex items-center gap-3 p-3 rounded-xl bg-neutral2-50 hover:bg-neutral2-100 transition-colors">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      s.status === 'ok'
                        ? 'bg-success2-100 text-success2-600'
                        : 'bg-danger2-100 text-danger2-600'
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-neutral2-800">{s.label}</p>
                      <p className="text-xs text-neutral2-500">{s.desc}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-success2-500 animate-pulse" />
                      <CheckCircle2 className="w-5 h-5 text-success2-500" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-gradient-to-br from-neutral2-800 via-neutral2-900 to-neutral2-800 text-white overflow-hidden relative">
            <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-primary-500/20 blur-3xl" />
            <div className="absolute -left-5 -bottom-5 w-32 h-32 rounded-full bg-food-500/20 blur-3xl" />
            <div className="relative">
              <p className="text-white/60 text-sm mb-1">美食汇 · 订餐取餐管理系统</p>
              <p className="text-2xl font-bold mb-4 bg-gradient-to-r from-white via-food-200 to-amber2-200 bg-clip-text text-transparent">
                Food Court v1.0.0
              </p>
              <div className="space-y-2 text-sm text-white/80">
                <p>© 2024 美食汇商业管理有限公司</p>
                <p>技术支持：智慧餐饮 SaaS 平台</p>
                <p className="flex items-center gap-2 pt-2 mt-2 border-t border-white/10">
                  <Shield className="w-4 h-4 text-success2-400" />
                  <span className="text-success2-300">数据本地加密存储</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="⚠ 确认重置系统数据"
        className="max-w-md"
        footer={
          <>
            <button onClick={() => setConfirmReset(false)} className="btn-outline">取消</button>
            <button onClick={handleReset} className="btn-danger flex items-center gap-2">
              <RotateCcw className="w-4 h-4" />
              确认重置，我已备份
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="p-4 bg-danger2-50 rounded-xl border border-danger2-200">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-danger2-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-danger2-700">此操作将清除以下所有数据：</p>
                <ul className="text-sm text-danger2-600 mt-2 space-y-1 list-disc list-inside">
                  <li>全部排队叫号记录 ({dataStats.tickets} 条)</li>
                  <li>全部订单及菜品明细 ({dataStats.orders} 条)</li>
                  <li>全部档口信息 ({dataStats.stalls} 个)</li>
                  <li>全部月度结算单 ({dataStats.settlements} 条)</li>
                  <li>当前系统配置恢复默认值</li>
                </ul>
              </div>
            </div>
          </div>
          <p className="text-sm text-neutral2-600">
            重置后系统将自动刷新，并生成新的演示数据用于展示。此操作 <span className="font-bold text-danger2-500">不可撤销</span>。
          </p>
          {resetDone && (
            <div className="p-3 bg-success2-50 rounded-xl border border-success2-200 text-sm text-success2-700 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              数据已重置，正在刷新页面...
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
