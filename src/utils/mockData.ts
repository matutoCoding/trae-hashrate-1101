import { Stall, Ticket, Order, OrderItem, Settlement, SystemConfig, MenuItem } from '../../shared/types';
import { generateId, round2, getCurrentMonthStr } from './format';

const now = Date.now();
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const DEFAULT_CONFIG: SystemConfig = {
  callTimeoutSeconds: 180,
  maxSkipCount: 3,
  platformName: '美食汇广场',
  globalCommissionRate: 0.15,
};

const MENU_BY_CATEGORY: Record<string, { name: string; price: number }[]> = {
  川菜: [
    { name: '麻婆豆腐', price: 28 },
    { name: '回锅肉', price: 38 },
    { name: '宫保鸡丁', price: 32 },
    { name: '水煮牛肉', price: 58 },
    { name: '鱼香肉丝', price: 30 },
  ],
  粤菜: [
    { name: '白切鸡', price: 68 },
    { name: '叉烧饭', price: 28 },
    { name: '烧鹅饭', price: 38 },
    { name: '虾饺', price: 18 },
    { name: '肠粉', price: 16 },
  ],
  饮品: [
    { name: '珍珠奶茶', price: 16 },
    { name: '杨枝甘露', price: 22 },
    { name: '柠檬茶', price: 14 },
    { name: '美式咖啡', price: 18 },
    { name: '鲜榨橙汁', price: 20 },
  ],
  烧烤: [
    { name: '烤羊肉串', price: 5 },
    { name: '烤鸡翅', price: 12 },
    { name: '烤茄子', price: 15 },
    { name: '烤玉米', price: 10 },
    { name: '烤生蚝', price: 18 },
  ],
  面食: [
    { name: '牛肉面', price: 26 },
    { name: '酸辣粉', price: 18 },
    { name: '炸酱面', price: 22 },
    { name: '兰州拉面', price: 24 },
    { name: '担担面', price: 20 },
  ],
  甜品: [
    { name: '芒果班戟', price: 28 },
    { name: '提拉米苏', price: 32 },
    { name: '抹茶蛋糕', price: 26 },
    { name: '双皮奶', price: 15 },
    { name: '红豆冰沙', price: 18 },
  ],
};

export const MOCK_STALLS: Stall[] = [
  {
    id: 'stall-1',
    name: '川香小厨',
    category: '川菜',
    ownerName: '张师傅',
    ownerPhone: '13800138001',
    commissionRate: null,
    status: 'active',
    bankAccount: '6222 **** **** 1001',
    createdAt: now - 90 * DAY,
    menuItems: MENU_BY_CATEGORY['川菜'].map(m => ({ id: generateId(), ...m, category: '热菜' } as MenuItem)),
  },
  {
    id: 'stall-2',
    name: '粤记烧腊',
    category: '粤菜',
    ownerName: '李老板',
    ownerPhone: '13800138002',
    commissionRate: 0.12,
    status: 'active',
    bankAccount: '6222 **** **** 1002',
    createdAt: now - 80 * DAY,
    menuItems: MENU_BY_CATEGORY['粤菜'].map(m => ({ id: generateId(), ...m, category: '烧腊' } as MenuItem)),
  },
  {
    id: 'stall-3',
    name: '茶语轩',
    category: '饮品',
    ownerName: '王小姐',
    ownerPhone: '13800138003',
    commissionRate: 0.18,
    status: 'active',
    bankAccount: '6222 **** **** 1003',
    createdAt: now - 70 * DAY,
    menuItems: MENU_BY_CATEGORY['饮品'].map(m => ({ id: generateId(), ...m, category: '饮品' } as MenuItem)),
  },
  {
    id: 'stall-4',
    name: '夜色烧烤',
    category: '烧烤',
    ownerName: '陈哥',
    ownerPhone: '13800138004',
    commissionRate: null,
    status: 'active',
    bankAccount: '6222 **** **** 1004',
    createdAt: now - 60 * DAY,
    menuItems: MENU_BY_CATEGORY['烧烤'].map(m => ({ id: generateId(), ...m, category: '烧烤' } as MenuItem)),
  },
  {
    id: 'stall-5',
    name: '一面之缘',
    category: '面食',
    ownerName: '刘师傅',
    ownerPhone: '13800138005',
    commissionRate: 0.10,
    status: 'active',
    bankAccount: '6222 **** **** 1005',
    createdAt: now - 50 * DAY,
    menuItems: MENU_BY_CATEGORY['面食'].map(m => ({ id: generateId(), ...m, category: '面食' } as MenuItem)),
  },
  {
    id: 'stall-6',
    name: '甜蜜时光',
    category: '甜品',
    ownerName: '赵女士',
    ownerPhone: '13800138006',
    commissionRate: null,
    status: 'active',
    bankAccount: '6222 **** **** 1006',
    createdAt: now - 40 * DAY,
    menuItems: MENU_BY_CATEGORY['甜品'].map(m => ({ id: generateId(), ...m, category: '甜品' } as MenuItem)),
  },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateOrderItems(stall: Stall): OrderItem[] {
  const items: OrderItem[] = [];
  const menu = stall.menuItems || [];
  const count = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const m = pickRandom(menu);
    items.push({
      name: m.name,
      price: m.price,
      quantity: 1 + Math.floor(Math.random() * 2),
    });
  }
  return items;
}

function calcTotal(items: OrderItem[]): number {
  return items.reduce((sum, it) => sum + it.price * it.quantity, 0);
}

const GLOBAL_RATE = DEFAULT_CONFIG.globalCommissionRate;
const PAY_METHODS: ('wechat' | 'alipay' | 'cash' | 'card')[] = ['wechat', 'alipay', 'cash', 'card'];

export interface MockDataBundle {
  stalls: Stall[];
  tickets: Ticket[];
  orders: Order[];
  settlements: Settlement[];
  config: SystemConfig;
}

export function generateMockData(): MockDataBundle {
  const stalls = [...MOCK_STALLS];
  const tickets: Ticket[] = [];
  const orders: Order[] = [];

  let ticketCounter = 1;
  const prefixes = ['A', 'B', 'C', 'D'];

  const activeStalls = stalls.filter(s => s.status === 'active');

  for (let dayOffset = 5; dayOffset >= 0; dayOffset--) {
    const dayTime = now - dayOffset * DAY;
    const orderCount = dayOffset === 0 ? 25 : 40 + Math.floor(Math.random() * 20);

    for (let i = 0; i < orderCount; i++) {
      const stall = pickRandom(activeStalls);
      const items = generateOrderItems(stall);
      const total = calcTotal(items);
      const rate = stall.commissionRate ?? GLOBAL_RATE;
      const commission = round2(total * rate);
      const earning = round2(total - commission);
      const payMethod = pickRandom(PAY_METHODS);

      const prefix = pickRandom(prefixes);
      const ticketId = generateId();
      const orderId = generateId();

      const orderCreatedAt = dayTime - (orderCount - i) * (15 * MIN) + Math.floor(Math.random() * 10 * MIN);

      let status: Ticket['status'];
      let calledAt: number | null = null;
      let takenAt: number | null = null;
      let skipCount = 0;

      const minutesAfterOrder = 5 + Math.floor(Math.random() * 25);

      if (dayOffset > 0) {
        status = Math.random() > 0.03 ? 'taken' : 'voided';
        calledAt = orderCreatedAt + minutesAfterOrder * MIN;
        if (status === 'taken') {
          takenAt = calledAt + Math.floor(1 + Math.random() * 3) * MIN;
        }
        if (Math.random() > 0.7 && status === 'taken') {
          skipCount = 1;
        }
      } else {
        const rand = Math.random();
        if (i < 5) {
          status = 'waiting';
        } else if (i === 5) {
          status = 'calling';
          calledAt = now - 60 * 1000;
        } else if (rand < 0.65) {
          status = 'taken';
          calledAt = orderCreatedAt + minutesAfterOrder * MIN;
          takenAt = calledAt + Math.floor(1 + Math.random() * 3) * MIN;
        } else if (rand < 0.85) {
          status = 'skipped';
          skipCount = 1 + Math.floor(Math.random() * 2);
          calledAt = orderCreatedAt + minutesAfterOrder * MIN;
        } else {
          status = 'voided';
          skipCount = 3;
          calledAt = orderCreatedAt + minutesAfterOrder * MIN;
        }
      }

      const orderStatus: Order['status'] =
        status === 'taken' ? 'completed' :
        status === 'voided' ? 'refunded' : 'paid';

      orders.push({
        id: orderId,
        ticketId,
        stallId: stall.id,
        stallName: stall.name,
        items,
        totalAmount: total,
        payMethod,
        paidAt: orderCreatedAt,
        status: orderStatus,
        commissionRate: rate,
        commissionAmount: commission,
        stallEarning: earning,
      });

      tickets.push({
        id: ticketId,
        number: ticketCounter++,
        prefix,
        stallId: stall.id,
        stallName: stall.name,
        orderId,
        status,
        skipCount,
        createdAt: orderCreatedAt,
        calledAt,
        takenAt,
        estimatedWaitMin: 15 + Math.floor(Math.random() * 15),
      });
    }
  }

  const currentMonth = getCurrentMonthStr();
  const settlements: Settlement[] = [];
  const lastMonth = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`;
  })();

  for (const stall of activeStalls) {
    for (const ym of [lastMonth, currentMonth]) {
      const monthOrders = orders.filter(
        o => o.stallId === stall.id &&
          (new Date(o.paidAt).getFullYear() + '-' + (new Date(o.paidAt).getMonth() + 1).toString().padStart(2, '0')) === ym &&
          o.status === 'completed'
      );
      if (monthOrders.length === 0) continue;

      const totalRevenue = round2(monthOrders.reduce((s, o) => s + o.totalAmount, 0));
      const totalCommission = round2(monthOrders.reduce((s, o) => s + o.commissionAmount, 0));
      const adjustments = Math.random() > 0.8 ? round2((Math.random() > 0.5 ? 1 : -1) * (10 + Math.random() * 50)) : 0;
      const netPayable = round2(totalRevenue - totalCommission + adjustments);

      settlements.push({
        id: generateId(),
        stallId: stall.id,
        stallName: stall.name,
        yearMonth: ym,
        orderCount: monthOrders.length,
        totalRevenue,
        totalCommission,
        adjustments,
        netPayable,
        status: ym === lastMonth ? (Math.random() > 0.2 ? 'settled' : 'disputed') : 'pending',
        settledAt: ym === lastMonth ? (new Date(new Date(ym + '-28').getTime())).getTime() : null,
        receiptUrl: ym === lastMonth ? 'upload://receipt-' + stall.id + '-' + ym + '.pdf' : null,
      });
    }
  }

  return {
    stalls,
    tickets,
    orders,
    settlements,
    config: { ...DEFAULT_CONFIG },
  };
}
