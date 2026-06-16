import { useEffect, useMemo, useRef } from 'react';
import { useAppStore } from '@/stores/appStore';
import { formatTicketNumber, formatTime } from '@/utils/format';
import { STATUS_LABELS } from '../../shared/types';
import {
  Store, Clock, Megaphone, Users, ChevronRight, Sparkles
} from 'lucide-react';
import { useCurrentTime, useCountdown } from '@/hooks/useTimer';

export default function QueueDisplay() {
  const initData = useAppStore(s => s.initData);
  const config = useAppStore(s => s.config);
  const tickets = useAppStore(s => s.tickets);

  const now = useCurrentTime();
  const prevCallingIdRef = useRef<string | null>(null);
  const isNewCallRef = useRef(false);

  const currentCalling = useMemo(() => {
    return tickets.find(t => t.status === 'calling') || null;
  }, [tickets]);

  const recentTickets = useMemo(() => {
    return tickets
      .filter(t => t.status !== 'waiting')
      .sort((a, b) => (b.calledAt || 0) - (a.calledAt || 0))
      .slice(0, 15);
  }, [tickets]);

  const waitingList = useMemo(() => {
    return tickets
      .filter(t => t.status === 'waiting')
      .sort((a, b) => a.createdAt - b.createdAt);
  }, [tickets]);

  const remainingSeconds = useMemo(() => {
    if (!currentCalling?.calledAt) return config.callTimeoutSeconds;
    const elapsed = Math.floor((Date.now() - currentCalling.calledAt) / 1000);
    return Math.max(0, config.callTimeoutSeconds - elapsed);
  }, [currentCalling?.calledAt, config.callTimeoutSeconds, now]);

  const { isWarning, isDanger, start, reset } = useCountdown(
    config.callTimeoutSeconds,
    undefined,
    false
  );

  const resetRef = useRef(reset);
  resetRef.current = reset;
  const startRef = useRef(start);
  startRef.current = start;
  const remainingSecondsRef = useRef(remainingSeconds);
  remainingSecondsRef.current = remainingSeconds;

  useEffect(() => {
    initData();
  }, [initData]);

  useEffect(() => {
    if (currentCalling?.id && currentCalling.id !== prevCallingIdRef.current) {
      prevCallingIdRef.current = currentCalling.id;
      isNewCallRef.current = true;
      resetRef.current(remainingSecondsRef.current);
      startRef.current();
      setTimeout(() => {
        isNewCallRef.current = false;
      }, 5000);
    }
  }, [currentCalling?.id, currentCalling?.calledAt]);

  const nextWaiting = waitingList.slice(0, 3);
  const leftWaiting = waitingList.slice(3, 6);
  const rightWaiting = waitingList.slice(6, 9);

  const countdownRingColor = isDanger
    ? '#E63946'
    : isWarning
    ? '#F5B800'
    : '#FF6B35';

  const displaySeconds = currentCalling ? remainingSeconds : config.callTimeoutSeconds;
  const displayProgress = currentCalling
    ? ((config.callTimeoutSeconds - remainingSeconds) / config.callTimeoutSeconds) * 100
    : 0;

  return (
    <div className="min-h-screen w-full overflow-hidden bg-gradient-to-br from-neutral2-900 via-neutral2-800 to-neutral2-900 text-white relative">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-primary-500 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-food-500 rounded-full blur-3xl translate-x-1/2 translate-y-1/2" />
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-amber2-400 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="flex items-center justify-between px-12 py-6 border-b border-white/10 bg-black/20 backdrop-blur-sm">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shadow-primary-500/30">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-wider bg-gradient-to-r from-white via-primary-200 to-white bg-clip-text text-transparent">
                {config.platformName}
              </h1>
              <p className="text-sm text-white/50 mt-0.5">叫号显示大屏</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10">
              <Megaphone className={`w-6 h-6 text-primary-400 ${currentCalling ? 'animate-pulse' : ''}`} />
              <div className="text-right">
                <p className="text-xs text-white/40">当前叫号</p>
                <p className="font-mono font-bold text-lg text-primary-300">
                  {currentCalling ? formatTicketNumber(currentCalling.prefix, currentCalling.number) : '--'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10">
              <Users className="w-6 h-6 text-amber2-400" />
              <div className="text-right">
                <p className="text-xs text-white/40">等待人数</p>
                <p className="font-mono font-bold text-lg text-amber2-300">{waitingList.length}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-white/5 px-6 py-3 rounded-2xl border border-white/10">
              <Clock className="w-6 h-6 text-food-300" />
              <div className="text-right">
                <p className="text-xs text-white/40">当前时间</p>
                <p className="font-mono font-bold text-lg text-food-200">
                  {formatTime(now)}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-12 py-8 gap-8">
          <div className="w-72 flex flex-col gap-4">
            <div className="text-center mb-2">
              <h3 className="text-sm font-semibold text-white/40 uppercase tracking-widest">等待号码</h3>
              <p className="text-xs text-white/20 mt-1">Waiting Queue</p>
            </div>
            {leftWaiting.map((ticket, idx) => (
              <div
                key={ticket.id}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/40 font-mono">#{idx + 4}</span>
                  <span className="badge bg-amber2-400/20 text-amber2-300 text-xs">
                    等待中
                  </span>
                </div>
                <div className="font-mono font-bold text-3xl text-white mb-2">
                  {formatTicketNumber(ticket.prefix, ticket.number)}
                </div>
                <div className="flex items-center gap-2 text-sm text-white/50">
                  <Store className="w-4 h-4" />
                  <span className="truncate">{ticket.stallName}</span>
                </div>
              </div>
            ))}
            {leftWaiting.length === 0 && (
              <div className="bg-white/5 border border-white/10 border-dashed rounded-2xl p-8 text-center text-white/30">
                暂无等待
              </div>
            )}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center">
            {currentCalling ? (
              <div className={`relative ${isNewCallRef.current ? 'animate-[bounce_0.5s_ease-in-out_3]' : ''}`}>
                {isNewCallRef.current && (
                  <>
                    <div className="absolute inset-0 rounded-[3rem] bg-primary-500/20 animate-ping" />
                    <div className="absolute -inset-4 rounded-[3.5rem] bg-primary-500/10 animate-ping" style={{ animationDelay: '0.2s' }} />
                  </>
                )}

                <div className="relative bg-gradient-to-b from-white/10 to-white/5 backdrop-blur-xl rounded-[3rem] p-12 border border-white/20 shadow-2xl">
                  <div className="flex items-center justify-center gap-3 mb-6">
                    <Megaphone className={`w-8 h-8 text-primary-400 ${isNewCallRef.current ? 'animate-bounce' : 'animate-pulse-slow'}`} />
                    <span className="text-xl font-bold text-white/80 tracking-widest">正在叫号</span>
                    <Megaphone className={`w-8 h-8 text-primary-400 ${isNewCallRef.current ? 'animate-bounce' : 'animate-pulse-slow'}`} style={{ transform: 'scaleX(-1)' }} />
                  </div>

                  <div className="flex items-center justify-center gap-4 mb-8 text-white/60">
                    <Store className="w-8 h-8" />
                    <span
                      className="font-bold leading-none"
                      style={{ fontSize: '80px' }}
                    >
                      {currentCalling.stallName}
                    </span>
                  </div>

                  <div
                    className="text-center font-mono font-black leading-none tracking-wider mb-10"
                    style={{ fontSize: '400px', lineHeight: 0.9 }}
                  >
                    <span
                      className={`bg-gradient-to-b from-white via-primary-200 to-primary-400 bg-clip-text text-transparent drop-shadow-[0_0_40px_rgba(255,107,53,0.5)] ${isNewCallRef.current ? 'animate-[flash_0.3s_ease-in-out_5]' : ''}`}
                    >
                      {formatTicketNumber(currentCalling.prefix, currentCalling.number)}
                    </span>
                  </div>

                  <div className="flex items-center justify-center gap-12">
                    <div className="relative w-40 h-40">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke="rgba(255,255,255,0.1)"
                          strokeWidth="6"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="42"
                          fill="none"
                          stroke={countdownRingColor}
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray={`${2 * Math.PI * 42}`}
                          strokeDashoffset={`${2 * Math.PI * 42 * (1 - displayProgress / 100)}`}
                          className="transition-all duration-1000 ease-linear"
                          style={{
                            filter: `drop-shadow(0 0 12px ${countdownRingColor})`,
                          }}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className={`font-mono font-black text-4xl ${isDanger ? 'text-danger2-400 animate-pulse' : isWarning ? 'text-amber2-400' : 'text-primary-300'}`}>
                          {String(Math.floor(displaySeconds / 60)).padStart(2, '0')}:{String(displaySeconds % 60).padStart(2, '0')}
                        </span>
                        <span className="text-xs text-white/40 mt-1">请尽快取餐</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-48 h-48 mx-auto mb-10 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                  <Clock className="w-24 h-24 text-white/20" />
                </div>
                <h2 className="text-5xl font-black text-white/40 mb-4">等待叫号</h2>
                <p className="text-xl text-white/20">请稍候，下一位即将开始</p>
              </div>
            )}
          </div>

          <div className="w-72 flex flex-col gap-4">
            <div className="text-center mb-2">
              <h3 className="text-sm font-semibold text-white/40 uppercase tracking-widest">即将叫号</h3>
              <p className="text-xs text-white/20 mt-1">Next Up</p>
            </div>
            {nextWaiting.map((ticket, idx) => (
              <div
                key={ticket.id}
                className={`relative bg-gradient-to-br ${
                  idx === 0
                    ? 'from-primary-500/20 to-primary-600/10 border-primary-400/30'
                    : idx === 1
                    ? 'from-amber2-400/15 to-amber2-500/10 border-amber2-400/20'
                    : 'from-white/5 to-white/5 border-white/10'
                } border rounded-2xl p-5 backdrop-blur-sm transition-all duration-300 hover:scale-[1.02]`}
              >
                {idx === 0 && (
                  <div className="absolute -top-2 -right-2">
                    <span className="badge bg-primary-500 text-white text-xs shadow-lg shadow-primary-500/50 animate-pulse">
                      下一位
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-white/40">#{idx + 1}</span>
                  <span className={`badge ${
                    idx === 0
                      ? 'bg-primary-400/20 text-primary-300'
                      : idx === 1
                      ? 'bg-amber2-400/20 text-amber2-300'
                      : 'bg-white/10 text-white/60'
                  } text-xs`}>
                    {idx === 0 ? '即将叫号' : idx === 1 ? '第二位' : '第三位'}
                  </span>
                </div>
                <div className={`font-mono font-bold text-3xl mb-2 ${
                  idx === 0 ? 'text-primary-200' : idx === 1 ? 'text-amber2-200' : 'text-white'
                }`}>
                  {formatTicketNumber(ticket.prefix, ticket.number)}
                </div>
                <div className="flex items-center gap-2 text-sm text-white/50">
                  <Store className="w-4 h-4" />
                  <span className="truncate">{ticket.stallName}</span>
                </div>
              </div>
            ))}
            {nextWaiting.length === 0 && (
              <div className="bg-white/5 border border-white/10 border-dashed rounded-2xl p-8 text-center text-white/30">
                暂无等待
              </div>
            )}

            <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent my-4" />

            <div className="text-center mb-2">
              <h3 className="text-sm font-semibold text-white/40 uppercase tracking-widest">稍后叫号</h3>
            </div>
            {rightWaiting.map((ticket, idx) => (
              <div
                key={ticket.id}
                className="bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm hover:bg-white/10 transition-all duration-300"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-white/40 font-mono">#{idx + 7}</span>
                  <span className="badge bg-white/10 text-white/60 text-xs">
                    等待中
                  </span>
                </div>
                <div className="font-mono font-bold text-3xl text-white mb-2">
                  {formatTicketNumber(ticket.prefix, ticket.number)}
                </div>
                <div className="flex items-center gap-2 text-sm text-white/50">
                  <Store className="w-4 h-4" />
                  <span className="truncate">{ticket.stallName}</span>
                </div>
              </div>
            ))}
            {rightWaiting.length === 0 && nextWaiting.length > 0 && (
              <div className="bg-white/5 border border-white/10 border-dashed rounded-2xl p-8 text-center text-white/30">
                暂无更多
              </div>
            )}
          </div>
        </main>

        <footer className="px-12 py-6 border-t border-white/10 bg-black/20 backdrop-blur-sm">
          <div className="flex items-center gap-4 mb-4">
            <h3 className="text-lg font-bold text-white/80 flex items-center gap-2">
              <Clock className="w-5 h-5 text-food-300" />
              最近叫号记录
            </h3>
            <div className="flex-1 h-px bg-gradient-to-r from-white/20 to-transparent" />
            <span className="text-sm text-white/40">
              {recentTickets.length} 条记录
            </span>
          </div>

          <div className="relative overflow-hidden">
            <div
              className="flex gap-4"
              style={{
                animation: 'scroll 40s linear infinite',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.animationPlayState = 'paused')}
              onMouseLeave={(e) => (e.currentTarget.style.animationPlayState = 'running')}
            >
              {[...recentTickets, ...recentTickets].map((ticket, idx) => (
                <div
                  key={`${ticket.id}-${idx}`}
                  className="flex-shrink-0 bg-white/5 border border-white/10 rounded-2xl p-5 min-w-[280px] backdrop-blur-sm hover:bg-white/10 transition-all duration-300 group"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono font-black text-2xl text-white">
                      {formatTicketNumber(ticket.prefix, ticket.number)}
                    </span>
                    <span className={`badge ${
                      ticket.status === 'taken'
                        ? 'bg-success2-500/20 text-success2-300'
                        : ticket.status === 'skipped'
                        ? 'bg-danger2-400/20 text-danger2-300'
                        : ticket.status === 'calling'
                        ? 'bg-primary-500/20 text-primary-300 animate-pulse'
                        : 'bg-white/10 text-white/60'
                    } text-xs px-3 py-1`}>
                      {STATUS_LABELS[ticket.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-white/60 mb-2">
                    <Store className="w-4 h-4 text-white/40" />
                    <span className="truncate">{ticket.stallName}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-white/30 font-mono">
                    <Clock className="w-3 h-3" />
                    {ticket.calledAt ? formatTime(ticket.calledAt) : '--:--:--'}
                  </div>
                </div>
              ))}
            </div>

            {recentTickets.length > 0 && (
              <div className="absolute left-0 top-0 bottom-0 w-24 bg-gradient-to-r from-neutral2-900 to-transparent pointer-events-none" />
            )}
            {recentTickets.length > 0 && (
              <div className="absolute right-0 top-0 bottom-0 w-24 bg-gradient-to-l from-neutral2-900 to-transparent pointer-events-none flex items-center justify-end pr-4">
                <ChevronRight className="w-6 h-6 text-white/30 animate-pulse" />
              </div>
            )}
          </div>
        </footer>
      </div>

      <style>{`
        @keyframes flash {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
