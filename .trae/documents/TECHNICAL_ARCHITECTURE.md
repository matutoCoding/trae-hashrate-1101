## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层 (React 18)"
        A["页面层 (Pages)"] --> B["组件层 (Components)"]
        B --> C["状态管理 (Zustand)"]
        C --> D["API服务层 (Services)"]
    end
    
    subgraph "后端层 (Express 4)"
        E["路由层 (Routes)"] --> F["业务层 (Services)"]
        F --> G["数据访问层 (Repositories)"]
    end
    
    subgraph "数据层"
        H["Mock数据 (JSON/Memory)"]
    end
    
    D -->|"HTTP/REST"| E
    G --> H
```

## 2. 技术选型说明

- **前端框架**：React@18 + TypeScript + Vite
- **UI样式**：Tailwind CSS@3 + CSS变量主题系统
- **状态管理**：Zustand（轻量，支持持久化）
- **路由**：React Router DOM@6
- **图标库**：Lucide React
- **后端框架**：Express@4 + TypeScript
- **数据层**：内存Mock数据 + JSON文件持久化（无需数据库，Demo可运行）
- **初始化工具**：vite-init（react-express-ts模板）

## 3. 路由定义

| 路由路径 | 页面组件 | 说明 |
|----------|----------|------|
| `/` | Dashboard | 首页仪表盘 |
| `/queue` | QueuePage | 排队叫号管理 |
| `/queue/display` | QueueDisplay | 叫号大屏展示（全屏模式） |
| `/skip` | SkipPage | 过号处理中心 |
| `/stalls` | StallsPage | 档口管理 |
| `/split` | SplitPage | 分账明细 |
| `/revenue` | RevenuePage | 收入归集总览 |
| `/settle` | SettlePage | 月度对账结算 |
| `/settings` | SettingsPage | 系统设置（过号规则、抽成比例） |

## 4. 状态管理设计

### 4.1 Store 划分

```typescript
// 排队状态 (queueStore)
interface QueueState {
  tickets: Ticket[];
  currentCalling: Ticket | null;
  callingStartTime: number | null;
  callNumber: number;
  actions: {
    takeTicket(stallId, items): Ticket;
    callNext(): Ticket | null;
    markTaken(ticketId): void;
    markSkipped(ticketId): void;
    requeue(ticketId): void;
    voidTicket(ticketId): void;
  }
}

// 订单与分账状态 (orderStore)
interface OrderState {
  orders: Order[];
  settlements: Settlement[];
  actions: {
    getSplitDetails(orderId): SplitDetail;
    getMonthlySettlement(year, month, stallId?): SettlementData;
    markSettled(settlementId,凭证): void;
  }
}

// 档口配置状态 (stallStore)
interface StallState {
  stalls: Stall[];
  globalCommissionRate: number;
  actions: {
    addStall(stall): void;
    updateStall(id, data): void;
    setCommissionRate(stallId?, rate): void;
  }
}

// 系统配置状态 (configStore)
interface ConfigState {
  callTimeoutSeconds: number;  // 默认180秒
  maxSkipCount: number;         // 默认3次
  platformName: string;
}
```

## 5. API 接口定义

### 5.1 TypeScript 类型

```typescript
// 排队号码
interface Ticket {
  id: string;
  number: number;           // 号码序号，如A001
  prefix: string;           // 号段前缀 A/B/C...
  stallId: string;
  stallName: string;
  orderId: string;
  status: 'waiting' | 'calling' | 'taken' | 'skipped' | 'voided';
  skipCount: number;        // 过号次数
  createdAt: number;
  calledAt: number | null;
  takenAt: number | null;
  estimatedWaitMin: number;
}

// 订单
interface Order {
  id: string;
  ticketId: string;
  stallId: string;
  stallName: string;
  items: OrderItem[];
  totalAmount: number;
  payMethod: 'wechat' | 'alipay' | 'cash' | 'card';
  paidAt: number;
  status: 'pending' | 'paid' | 'completed' | 'refunded';
  commissionRate: number;
  commissionAmount: number;
  stallEarning: number;
}

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

// 档口
interface Stall {
  id: string;
  name: string;
  category: string;         // 如川菜、饮品、烧烤
  ownerName: string;
  ownerPhone: string;
  commissionRate: number | null;  // 独立抽成，null则用全局
  status: 'active' | 'inactive';
  bankAccount: string;
  createdAt: number;
}

// 分账明细
interface SplitDetail {
  orderId: string;
  totalAmount: number;
  platformCommission: number;
  stallEarning: number;
  splitTime: number;
}

// 月度结算
interface Settlement {
  id: string;
  stallId: string;
  stallName: string;
  yearMonth: string;        // YYYY-MM
  orderCount: number;
  totalRevenue: number;
  totalCommission: number;
  adjustments: number;      // 调账 ±
  netPayable: number;       // 应结金额
  status: 'pending' | 'settled' | 'disputed';
  settledAt: number | null;
  receiptUrl: string | null;
}
```

### 5.2 REST API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/tickets` | 获取排队列表，支持status筛选 |
| POST | `/api/tickets` | 创建取号 |
| PATCH | `/api/tickets/:id/call` | 叫号 |
| PATCH | `/api/tickets/:id/take` | 取餐完成 |
| PATCH | `/api/tickets/:id/skip` | 标记过号 |
| PATCH | `/api/tickets/:id/requeue` | 重排队尾 |
| DELETE | `/api/tickets/:id` | 作废号码 |
| GET | `/api/stalls` | 档口列表 |
| POST | `/api/stalls` | 新增档口 |
| PUT | `/api/stalls/:id` | 更新档口 |
| GET | `/api/orders` | 订单列表，支持分页+筛选 |
| GET | `/api/orders/:id/split` | 单订单分账详情 |
| GET | `/api/revenue/summary` | 收入归集总览（按日/周/月） |
| GET | `/api/settlements` | 结算列表（支持月份/档口筛选） |
| POST | `/api/settlements/generate` | 生成月度对账表 |
| PATCH | `/api/settlements/:id/settle` | 标记已结算 |
| GET | `/api/config` | 获取系统配置 |
| PUT | `/api/config` | 更新系统配置 |

## 6. 核心业务逻辑

### 6.1 叫号与过号算法

```
1. 叫号：从waiting队列取第一个 → 设为calling → 记录calledAt → 启动倒计时
2. 倒计时结束自动触发：
   - skipCount++
   - 若 skipCount >= maxSkipCount → status=voided
   - 否则 → status=skipped, 移至队尾，重入waiting
3. 手动"重排"：status=waiting → 追加队尾
4. 手动"作废"：status=voided，不可恢复
```

### 6.2 分账计算逻辑

```
单订单分账：
  commissionRate = stall.commissionRate ?? globalCommissionRate
  commissionAmount = round2(totalAmount * commissionRate)
  stallEarning = round2(totalAmount - commissionAmount)

月度应结：
  订单总营收 = Σ(当月已完成订单 totalAmount)
  平台总抽成 = Σ(commissionAmount)
  调账金额 = adjustments（手动输入）
  应结金额 = 总营收 - 总抽成 + 调账
```

## 7. 项目目录结构

```
/
├── src/                          # 前端
│   ├── components/
│   │   ├── layout/               # Sidebar, Header, Layout
│   │   ├── queue/                # 叫号相关组件
│   │   ├── split/                # 分账相关组件
│   │   └── ui/                   # Card, Button, Badge, Table通用组件
│   ├── pages/                    # 9个页面
│   ├── stores/                   # Zustand stores
│   ├── services/                 # API调用封装
│   ├── hooks/                    # 自定义hooks (useTimer等)
│   ├── utils/                    # 工具函数 (日期、金额格式化)
│   ├── types/                    # TS类型定义
│   └── App.tsx
├── api/                          # 后端 Express
│   ├── routes/                   # 路由文件
│   ├── services/                 # 业务逻辑
│   ├── data/                     # Mock数据存储 (JSON文件读写)
│   ├── middleware/
│   └── index.ts
├── shared/                       # 前后端共享类型
└── package.json
```

