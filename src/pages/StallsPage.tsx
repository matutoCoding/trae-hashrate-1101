import { useState, useMemo, useEffect } from 'react';
import {
  Store, Plus, Edit2, Trash2, ToggleLeft, ToggleRight,
  Search, DollarSign, Users, Percent, CreditCard,
  ChefHat, Utensils, Coffee, Cake, Beef, Soup, Salad
} from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { formatMoney } from '@/utils/format';
import { STALL_CATEGORIES } from '../../shared/types';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { Stall, StallStatus } from '../../shared/types';

const categoryIcons: Record<string, any> = {
  '川菜': ChefHat, '粤菜': Utensils, '湘菜': Soup, '日式料理': Beef,
  '韩式料理': Salad, '西餐': Utensils, '饮品': Coffee, '甜品': Cake,
  '烧烤': Beef, '面食': Soup, '小吃': ChefHat, '其他': Store
};

const categoryColors: Record<string, string> = {
  '川菜': 'from-danger2-400 to-danger2-600',
  '粤菜': 'from-success2-400 to-success2-600',
  '湘菜': 'from-primary-500 to-primary-700',
  '日式料理': 'from-neutral2-400 to-neutral2-600',
  '韩式料理': 'from-food-400 to-food-600',
  '西餐': 'from-amber2-400 to-amber2-600',
  '饮品': 'from-primary-400 to-primary-600',
  '甜品': 'from-pink-400 to-pink-600',
  '烧烤': 'from-danger2-500 to-danger2-700',
  '面食': 'from-amber2-500 to-amber2-700',
  '小吃': 'from-food-500 to-food-700',
  '其他': 'from-neutral2-500 to-neutral2-700',
};

export default function StallsPage() {
  const initData = useAppStore(s => s.initData);
  const stalls = useAppStore(s => s.stalls);
  const orders = useAppStore(s => s.orders);
  const config = useAppStore(s => s.config);
  const addStall = useAppStore(s => s.addStall);
  const updateStall = useAppStore(s => s.updateStall);
  const toggleStallStatus = useAppStore(s => s.toggleStallStatus);
  const updateConfig = useAppStore(s => s.updateConfig);
  const getStallCommissionRate = useAppStore(s => s.getStallCommissionRate);

  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStall, setEditingStall] = useState<Stall | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    category: '川菜',
    ownerName: '',
    ownerPhone: '',
    commissionRate: '' as string | number,
    bankAccount: '',
    status: 'active' as StallStatus,
  });

  useEffect(() => { initData(); }, [initData]);

  const filteredStalls = useMemo(() => {
    if (!searchTerm) return stalls;
    return stalls.filter(s =>
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.ownerName.includes(searchTerm) ||
      s.category.includes(searchTerm)
    );
  }, [stalls, searchTerm]);

  const stallStats = useMemo(() => {
    const now = Date.now();
    const thisMonth = new Date(now);
    return stalls.map(stall => {
      const monthOrders = orders.filter(o =>
        o.stallId === stall.id &&
        new Date(o.paidAt).getMonth() === thisMonth.getMonth() &&
        new Date(o.paidAt).getFullYear() === thisMonth.getFullYear() &&
        o.status !== 'refunded'
      );
      const revenue = monthOrders.reduce((s, o) => s + o.totalAmount, 0);
      return {
        ...stall,
        orderCount: monthOrders.length,
        revenue,
        rate: getStallCommissionRate(stall.id),
      };
    });
  }, [stalls, orders, getStallCommissionRate]);

  const { totalRevenue, activeCount } = useMemo(() => {
    const revenue = stallStats.reduce((s, x) => s + x.revenue, 0);
    const active = stalls.filter(s => s.status === 'active').length;
    return { totalRevenue: revenue, activeCount: active };
  }, [stallStats, stalls]);

  const openAddModal = () => {
    setEditingStall(null);
    setFormData({
      name: '', category: '川菜', ownerName: '', ownerPhone: '',
      commissionRate: '', bankAccount: '', status: 'active',
    });
    setModalOpen(true);
  };

  const openEditModal = (stall: Stall) => {
    setEditingStall(stall);
    setFormData({
      name: stall.name,
      category: stall.category,
      ownerName: stall.ownerName,
      ownerPhone: stall.ownerPhone,
      commissionRate: stall.commissionRate !== null ? stall.commissionRate * 100 : '',
      bankAccount: stall.bankAccount,
      status: stall.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;
    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      ownerName: formData.ownerName.trim(),
      ownerPhone: formData.ownerPhone.trim(),
      commissionRate: formData.commissionRate === '' ? null : Number(formData.commissionRate) / 100,
      bankAccount: formData.bankAccount.trim(),
      status: formData.status,
    };
    if (editingStall) {
      updateStall(editingStall.id, payload);
    } else {
      addStall(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral2-800 mb-1">档口管理</h1>
          <p className="text-neutral2-500">管理美食广场所有档口信息、抽成比例和营业状态</p>
        </div>
        <button
          onClick={openAddModal}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          新增档口
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <div className="stat-card bg-gradient-to-br from-primary-500 to-primary-700 shadow-lg shadow-primary-500/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Store className="w-5 h-5 text-white" />
              </div>
              <span className="text-4xl font-bold text-white/30">{stalls.length}</span>
            </div>
            <p className="text-white/80 text-sm mb-1">档口总数</p>
            <p className="text-3xl font-bold text-white">{stalls.length} <span className="text-lg font-medium">个</span></p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-success2-400 to-success2-600 shadow-lg shadow-success2-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <ToggleRight className="w-5 h-5 text-white" />
              </div>
              <span className="text-4xl font-bold text-white/30">{activeCount}</span>
            </div>
            <p className="text-white/80 text-sm mb-1">营业中</p>
            <p className="text-3xl font-bold text-white">{activeCount} <span className="text-lg font-medium">个</span></p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-food-400 to-food-600 shadow-lg shadow-food-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
            </div>
            <p className="text-white/80 text-sm mb-1">本月总营收</p>
            <p className="text-3xl font-bold text-white">{formatMoney(totalRevenue)}</p>
          </div>
        </div>

        <div className="stat-card bg-gradient-to-br from-amber2-400 to-amber2-600 shadow-lg shadow-amber2-400/30">
          <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-white/10" />
          <div className="relative">
            <div className="flex items-start justify-between mb-4">
              <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Percent className="w-5 h-5 text-white" />
              </div>
              <span className="text-4xl font-bold text-white/30">%</span>
            </div>
            <p className="text-white/80 text-sm mb-1">全局抽成比例</p>
            <p className="text-3xl font-bold text-white">{(config.globalCommissionRate * 100).toFixed(0)}<span className="text-lg font-medium">%</span></p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral2-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="搜索档口名称、经营者、分类..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm text-neutral2-600 font-medium">全局抽成：</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                value={Math.round(config.globalCommissionRate * 100)}
                onChange={e => updateConfig({ globalCommissionRate: Number(e.target.value) / 100 })}
                className="input w-20 text-center"
              />
              <span className="text-neutral2-600 font-medium">%</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStalls.map(stall => {
            const stat = stallStats.find(s => s.id === stall.id)!;
            const Icon = categoryIcons[stall.category] || Store;
            const gradient = categoryColors[stall.category] || categoryColors['其他'];
            const isActive = stall.status === 'active';

            return (
              <div
                key={stall.id}
                className={`rounded-2xl border overflow-hidden transition-all hover:shadow-lg ${
                  isActive ? 'border-neutral2-200 bg-white' : 'border-neutral2-200 bg-neutral2-50 opacity-75'
                }`}
              >
                <div className={`h-3 bg-gradient-to-r ${gradient}`} />

                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-md`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <h3 className="font-bold text-lg text-neutral2-800">{stall.name}</h3>
                        <Badge variant="info" size="sm" className="mt-1">{stall.category}</Badge>
                      </div>
                    </div>
                    <button
                      onClick={() => toggleStallStatus(stall.id)}
                      className="p-2 rounded-lg hover:bg-neutral2-100 transition-colors"
                      title={isActive ? '点击暂停营业' : '点击恢复营业'}
                    >
                      {isActive ? (
                        <ToggleRight className="w-6 h-6 text-success2-500" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-neutral2-400" />
                      )}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-3 border-y border-neutral2-100">
                    <div>
                      <p className="text-xs text-neutral2-500 mb-1">本月订单</p>
                      <p className="font-bold text-neutral2-800">{stat.orderCount} 单</p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral2-500 mb-1">本月营收</p>
                      <p className="font-bold text-food-600">{formatMoney(stat.revenue)}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-neutral2-500 flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        经营者
                      </span>
                      <span className="font-medium text-neutral2-700">{stall.ownerName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral2-500">联系电话</span>
                      <span className="font-medium text-neutral2-700">{stall.ownerPhone}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral2-500 flex items-center gap-1">
                        <Percent className="w-3.5 h-3.5" />
                        抽成比例
                      </span>
                      <span className={`font-bold ${stall.commissionRate !== null ? 'text-primary-600' : 'text-neutral2-500'}`}>
                        {(stat.rate * 100).toFixed(0)}%
                        {stall.commissionRate === null && <span className="text-xs text-neutral2-400 ml-1">(全局)</span>}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-neutral2-500 flex items-center gap-1">
                        <CreditCard className="w-3.5 h-3.5" />
                        结算账户
                      </span>
                      <span className="font-medium text-neutral2-700 font-mono text-xs">
                        {stall.bankAccount ? stall.bankAccount.slice(-4).padStart(stall.bankAccount.length, '*') : '未设置'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => openEditModal(stall)}
                      className="btn-outline flex-1 flex items-center justify-center gap-1.5 text-sm py-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      编辑
                    </button>
                    <Badge
                      variant={isActive ? 'success' : 'default'}
                      size="md"
                      className="flex-shrink-0"
                    >
                      {isActive ? '营业中' : '已暂停'}
                    </Badge>
                  </div>
                </div>
              </div>
            );
          })}

          {filteredStalls.length === 0 && (
            <div className="col-span-full py-16 text-center">
              <Store className="w-16 h-16 text-neutral2-300 mx-auto mb-4" />
              <p className="text-neutral2-500">没有找到匹配的档口</p>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStall ? '编辑档口' : '新增档口'}
        footer={
          <>
            <button onClick={() => setModalOpen(false)} className="btn-ghost">取消</button>
            <button onClick={handleSubmit} className="btn-primary">
              {editingStall ? '保存修改' : '创建档口'}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="input-label">档口名称 <span className="text-danger2-500">*</span></label>
            <input
              type="text"
              value={formData.name}
              onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
              placeholder="例如：老麻抄手"
              className="input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">档口分类</label>
              <select
                value={formData.category}
                onChange={e => setFormData(p => ({ ...p, category: e.target.value }))}
                className="input"
              >
                {STALL_CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="input-label">营业状态</label>
              <select
                value={formData.status}
                onChange={e => setFormData(p => ({ ...p, status: e.target.value as StallStatus }))}
                className="input"
              >
                <option value="active">营业中</option>
                <option value="inactive">已暂停</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">经营者姓名</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={e => setFormData(p => ({ ...p, ownerName: e.target.value }))}
                placeholder="张三"
                className="input"
              />
            </div>
            <div>
              <label className="input-label">联系电话</label>
              <input
                type="tel"
                value={formData.ownerPhone}
                onChange={e => setFormData(p => ({ ...p, ownerPhone: e.target.value }))}
                placeholder="13800138000"
                className="input"
              />
            </div>
          </div>

          <div>
            <label className="input-label">
              抽成比例（%）
              <span className="text-xs text-neutral2-400 font-normal ml-2">留空使用全局 {(config.globalCommissionRate * 100).toFixed(0)}%</span>
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={formData.commissionRate}
              onChange={e => setFormData(p => ({ ...p, commissionRate: e.target.value }))}
              placeholder="例如：15"
              className="input"
            />
          </div>

          <div>
            <label className="input-label">结算银行卡号</label>
            <input
              type="text"
              value={formData.bankAccount}
              onChange={e => setFormData(p => ({ ...p, bankAccount: e.target.value }))}
              placeholder="6222 **** **** ****"
              className="input font-mono"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
