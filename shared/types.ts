export type TicketStatus = 'waiting' | 'calling' | 'taken' | 'skipped' | 'voided';

export interface Ticket {
  id: string;
  number: number;
  prefix: string;
  stallId: string;
  stallName: string;
  orderId: string;
  status: TicketStatus;
  skipCount: number;
  createdAt: number;
  calledAt: number | null;
  takenAt: number | null;
  estimatedWaitMin: number;
}

export type PayMethod = 'wechat' | 'alipay' | 'cash' | 'card';

export type OrderStatus = 'pending' | 'paid' | 'completed' | 'refunded';

export interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  ticketId: string;
  stallId: string;
  stallName: string;
  items: OrderItem[];
  totalAmount: number;
  payMethod: PayMethod;
  paidAt: number;
  status: OrderStatus;
  commissionRate: number;
  commissionAmount: number;
  stallEarning: number;
}

export type StallStatus = 'active' | 'inactive';

export interface Stall {
  id: string;
  name: string;
  category: string;
  ownerName: string;
  ownerPhone: string;
  commissionRate: number | null;
  status: StallStatus;
  bankAccount: string;
  createdAt: number;
  menuItems?: MenuItem[];
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

export interface SplitDetail {
  orderId: string;
  totalAmount: number;
  platformCommission: number;
  stallEarning: number;
  splitTime: number;
}

export type SettlementStatus = 'pending' | 'settled' | 'disputed';

export interface Settlement {
  id: string;
  stallId: string;
  stallName: string;
  yearMonth: string;
  orderCount: number;
  totalRevenue: number;
  totalCommission: number;
  adjustments: number;
  netPayable: number;
  status: SettlementStatus;
  settledAt: number | null;
  receiptUrl: string | null;
}

export interface SystemConfig {
  callTimeoutSeconds: number;
  maxSkipCount: number;
  platformName: string;
  globalCommissionRate: number;
}

export interface RevenueSummary {
  period: string;
  totalRevenue: number;
  totalCommission: number;
  totalStallEarning: number;
  orderCount: number;
  byStall: {
    stallId: string;
    stallName: string;
    revenue: number;
    commission: number;
    earning: number;
    orderCount: number;
  }[];
}

export interface DashboardStats {
  todayOrders: number;
  waitingCount: number;
  todayRevenue: number;
  pendingTakeCount: number;
  skippedCount: number;
  recentTickets: Ticket[];
  currentCalling: Ticket | null;
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  waiting: '等待中',
  calling: '叫号中',
  taken: '已取餐',
  skipped: '已过号',
  voided: '已作废',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  waiting: 'bg-amber2-100 text-amber2-500',
  calling: 'bg-primary-100 text-primary-600',
  taken: 'bg-success2-100 text-success2-500',
  skipped: 'bg-danger2-100 text-danger2-400',
  voided: 'bg-neutral2-200 text-neutral2-500',
};

export const PAY_METHOD_LABELS: Record<PayMethod, string> = {
  wechat: '微信支付',
  alipay: '支付宝',
  cash: '现金',
  card: '银行卡',
};

export const STALL_CATEGORIES = [
  '川菜', '粤菜', '湘菜', '日式料理', '韩式料理', '西餐', '饮品', '甜品', '烧烤', '面食', '小吃', '其他'
];
