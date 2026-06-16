import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Ticket, Order, Stall, Settlement, SystemConfig,
  TicketStatus, OrderStatus, OrderItem, PayMethod,
} from '../../shared/types';
import { generateMockData } from '@/utils/mockData';
import { generateId, round2, isSameDay, isSameMonth, getCurrentMonthStr } from '@/utils/format';

interface AppState {
  tickets: Ticket[];
  orders: Order[];
  stalls: Stall[];
  settlements: Settlement[];
  config: SystemConfig;
  callNumber: number;
  ticketPrefix: string;
  initialized: boolean;

  initData: () => void;

  takeTicket: (stallId: string, items: OrderItem[], payMethod: PayMethod, amount: number) => Ticket;
  callNext: () => Ticket | null;
  markTaken: (ticketId: string) => void;
  markSkipped: (ticketId: string) => void;
  requeue: (ticketId: string) => void;
  voidTicket: (ticketId: string) => void;
  prioritizeTicket: (ticketId: string) => void;

  addStall: (stall: Omit<Stall, 'id' | 'createdAt' | 'menuItems'>) => void;
  updateStall: (id: string, data: Partial<Stall>) => void;
  toggleStallStatus: (id: string) => void;

  generateSettlements: (yearMonth: string) => Settlement[];
  markSettled: (settlementId: string, receiptUrl?: string) => void;
  updateAdjustment: (settlementId: string, amount: number) => void;
  setDisputed: (settlementId: string) => void;
  setPending: (settlementId: string) => void;

  updateConfig: (cfg: Partial<SystemConfig>) => void;
  getStallCommissionRate: (stallId: string) => number;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      tickets: [],
      orders: [],
      stalls: [],
      settlements: [],
      config: {
        callTimeoutSeconds: 180,
        maxSkipCount: 3,
        platformName: '美食汇广场',
        globalCommissionRate: 0.15,
      },
      callNumber: 1,
      ticketPrefix: 'A',
      initialized: false,

      initData: () => {
        if (get().initialized) return;
        const data = generateMockData();
        const maxNum = data.tickets.reduce((m, t) => Math.max(m, t.number), 0);
        set({
          tickets: data.tickets,
          orders: data.orders,
          stalls: data.stalls,
          settlements: data.settlements,
          config: data.config,
          callNumber: maxNum + 1,
          initialized: true,
        });
      },

      takeTicket: (stallId, items, payMethod, amount) => {
        const state = get();
        const stall = state.stalls.find(s => s.id === stallId);
        if (!stall) throw new Error('档口不存在');

        const rate = state.getStallCommissionRate(stallId);
        const commission = round2(amount * rate);
        const earning = round2(amount - commission);

        const ticketId = generateId();
        const orderId = generateId();
        const now = Date.now();
        const prefix = state.ticketPrefix;
        const number = state.callNumber;

        let nextPrefix = prefix;
        let nextNumber = number + 1;
        if (nextNumber > 999) {
          nextNumber = 1;
          const idx = 'ABCD'.indexOf(prefix);
          nextPrefix = 'ABCD'[(idx + 1) % 4];
        }

        const order: Order = {
          id: orderId,
          ticketId,
          stallId,
          stallName: stall.name,
          items,
          totalAmount: amount,
          payMethod,
          paidAt: now,
          status: 'paid',
          commissionRate: rate,
          commissionAmount: commission,
          stallEarning: earning,
        };

        const ticket: Ticket = {
          id: ticketId,
          number,
          prefix,
          stallId,
          stallName: stall.name,
          orderId,
          status: 'waiting',
          skipCount: 0,
          createdAt: now,
          calledAt: null,
          takenAt: null,
          estimatedWaitMin: state.tickets.filter(t => t.status === 'waiting').length * 3 + 5,
        };

        set(s => ({
          tickets: [...s.tickets, ticket],
          orders: [...s.orders, order],
          callNumber: nextNumber,
          ticketPrefix: nextPrefix,
        }));

        return ticket;
      },

      callNext: () => {
        const state = get();
        const current = state.tickets.find(t => t.status === 'calling');
        if (current) return null;

        const idx = state.tickets.findIndex(t => t.status === 'waiting');
        if (idx === -1) return null;

        const ticket = { ...state.tickets[idx], status: 'calling' as TicketStatus, calledAt: Date.now() };
        const newTickets = [...state.tickets];
        newTickets[idx] = ticket;

        set({ tickets: newTickets });
        return ticket;
      },

      markTaken: (ticketId) => {
        set(s => {
          const tickets = s.tickets.map(t =>
            t.id === ticketId
              ? { ...t, status: 'taken' as TicketStatus, takenAt: Date.now() }
              : t
          );
          const orders = s.orders.map(o =>
            o.ticketId === ticketId ? { ...o, status: 'completed' as OrderStatus } : o
          );
          return { tickets, orders };
        });
      },

      markSkipped: (ticketId) => {
        const state = get();
        const ticket = state.tickets.find(t => t.id === ticketId);
        if (!ticket) return;

        const newSkipCount = ticket.skipCount + 1;
        if (newSkipCount >= state.config.maxSkipCount) {
          get().voidTicket(ticketId);
          return;
        }

        set(s => {
          const tickets = s.tickets.map(t =>
            t.id === ticketId
              ? { ...t, status: 'skipped' as TicketStatus, skipCount: newSkipCount }
              : t
          );
          return { tickets };
        });

        setTimeout(() => {
          get().requeue(ticketId);
        }, 2000);
      },

      requeue: (ticketId) => {
        set(s => {
          const t = s.tickets.find(x => x.id === ticketId);
          if (!t) return s;
          const others = s.tickets.filter(x => x.id !== ticketId);
          const updated = { ...t, status: 'waiting' as TicketStatus };
          return { tickets: [...others, updated] };
        });
      },

      prioritizeTicket: (ticketId) => {
        set(s => {
          const idx = s.tickets.findIndex(x => x.id === ticketId);
          if (idx === -1) return s;
          const arr = [...s.tickets];
          const [item] = arr.splice(idx, 1);
          const waitingEnd = arr.findIndex(t => t.status !== 'waiting');
          const insertAt = waitingEnd === -1 ? 0 : waitingEnd;
          arr.splice(insertAt, 0, item);
          return { tickets: arr };
        });
      },

      voidTicket: (ticketId) => {
        set(s => {
          const tickets = s.tickets.map(t =>
            t.id === ticketId ? { ...t, status: 'voided' as TicketStatus } : t
          );
          const orders = s.orders.map(o =>
            o.ticketId === ticketId ? { ...o, status: 'refunded' as OrderStatus } : o
          );
          return { tickets, orders };
        });
      },

      addStall: (stall) => {
        const newStall: Stall = {
          ...stall,
          id: generateId(),
          createdAt: Date.now(),
          menuItems: [],
        };
        set(s => ({ stalls: [...s.stalls, newStall] }));
      },

      updateStall: (id, data) => {
        set(s => ({
          stalls: s.stalls.map(st => (st.id === id ? { ...st, ...data } : st)),
        }));
      },

      toggleStallStatus: (id) => {
        set(s => ({
          stalls: s.stalls.map(st =>
            st.id === id ? { ...st, status: st.status === 'active' ? 'inactive' : 'active' } : st
          ),
        }));
      },

      generateSettlements: (yearMonth) => {
        const state = get();
        const existing = state.settlements.filter(s => s.yearMonth !== yearMonth);
        const newSettlements: Settlement[] = [];

        const month = yearMonth || getCurrentMonthStr();

        for (const stall of state.stalls.filter(s => s.status === 'active')) {
          const monthOrders = state.orders.filter(
            o => o.stallId === stall.id &&
              isSameMonth(o.paidAt, month) &&
              o.status === 'completed'
          );

          const totalRevenue = round2(monthOrders.reduce((s, o) => s + o.totalAmount, 0));
          const totalCommission = round2(monthOrders.reduce((s, o) => s + o.commissionAmount, 0));
          const netPayable = round2(totalRevenue - totalCommission);

          newSettlements.push({
            id: generateId(),
            stallId: stall.id,
            stallName: stall.name,
            yearMonth: month,
            orderCount: monthOrders.length,
            totalRevenue,
            totalCommission,
            adjustments: 0,
            netPayable,
            status: 'pending',
            settledAt: null,
            receiptUrl: null,
          });
        }

        set({ settlements: [...existing, ...newSettlements] });
        return newSettlements;
      },

      markSettled: (settlementId, receiptUrl) => {
        set(s => ({
          settlements: s.settlements.map(se =>
            se.id === settlementId
              ? { ...se, status: 'settled', settledAt: Date.now(), receiptUrl: receiptUrl || se.receiptUrl }
              : se
          ),
        }));
      },

      updateAdjustment: (settlementId, amount) => {
        set(s => ({
          settlements: s.settlements.map(se =>
            se.id === settlementId
              ? {
                ...se,
                adjustments: round2(amount),
                netPayable: round2(se.totalRevenue - se.totalCommission + amount),
              }
              : se
          ),
        }));
      },

      setDisputed: (settlementId) => {
        set(s => ({
          settlements: s.settlements.map(se =>
            se.id === settlementId ? { ...se, status: 'disputed' } : se
          ),
        }));
      },

      setPending: (settlementId) => {
        set(s => ({
          settlements: s.settlements.map(se =>
            se.id === settlementId ? { ...se, status: 'pending', settledAt: null } : se
          ),
        }));
      },

      updateConfig: (cfg) => {
        set(s => ({ config: { ...s.config, ...cfg } }));
      },

      getStallCommissionRate: (stallId) => {
        const state = get();
        const stall = state.stalls.find(s => s.id === stallId);
        return stall?.commissionRate ?? state.config.globalCommissionRate;
      },
    }),
    {
      name: 'food-court-store',
      partialize: (state) => ({
        tickets: state.tickets,
        orders: state.orders,
        stalls: state.stalls,
        settlements: state.settlements,
        config: state.config,
        callNumber: state.callNumber,
        ticketPrefix: state.ticketPrefix,
        initialized: state.initialized,
      }),
    }
  )
);

export const selectDashboardStats = (s: AppState) => {
  const today = Date.now();
  const todayTickets = s.tickets.filter(t => isSameDay(t.createdAt, today));
  const todayOrders = s.orders.filter(o => isSameDay(o.paidAt, today) && o.status !== 'refunded');

  return {
    todayOrders: todayTickets.length,
    waitingCount: s.tickets.filter(t => t.status === 'waiting').length,
    todayRevenue: round2(todayOrders.reduce((sum, o) => sum + o.totalAmount, 0)),
    pendingTakeCount: s.tickets.filter(t => t.status === 'calling' || t.status === 'waiting').length,
    skippedCount: s.tickets.filter(t => t.status === 'skipped' || (t.status === 'voided' && t.skipCount >= 3)).length,
    currentCalling: s.tickets.find(t => t.status === 'calling') || null,
    recentTickets: s.tickets
      .filter(t => t.status !== 'waiting')
      .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0))
      .slice(0, 8),
  };
};

export const selectRevenueSummary = (s: AppState, period: 'day' | 'week' | 'month') => {
  const now = Date.now();
  const ms =
    period === 'day' ? 24 * 60 * 60 * 1000 :
    period === 'week' ? 7 * 24 * 60 * 60 * 1000 :
    30 * 24 * 60 * 60 * 1000;

  const cutoff = now - ms;
  const orders = s.orders.filter(o => o.paidAt >= cutoff && o.status === 'completed');

  const byStall = s.stalls.map(stall => {
    const so = orders.filter(o => o.stallId === stall.id);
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
    totalRevenue: round2(orders.reduce((sum, o) => sum + o.totalAmount, 0)),
    totalCommission: round2(orders.reduce((sum, o) => sum + o.commissionAmount, 0)),
    totalStallEarning: round2(orders.reduce((sum, o) => sum + o.stallEarning, 0)),
    orderCount: orders.length,
    byStall,
  };
};
