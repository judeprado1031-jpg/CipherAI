import React, { useEffect } from 'react';
import { UserUsage } from '../types';
import { Clock, Zap, Eye, BookOpen, X } from 'lucide-react';

interface SubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  usage: UserUsage;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  onClose,
  usage,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const formatCountdown = (ms: number) => {
    if (ms <= 0) return 'Available now';
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    return `${hours}h ${minutes}m ${seconds}s`;
  };

  const remaining = Math.max(0, Math.min(15, usage.remainingUses));
  const used = Math.max(0, 15 - remaining);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div
        className="relative w-full max-w-lg border rounded-3xl p-6 sm:p-7 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-main)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 opacity-70 hover:opacity-100 p-2 rounded-xl hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center max-w-md mx-auto mb-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-3">
            <Zap className="w-3.5 h-3.5" />
            24-Hour Daily Limit
          </div>
          <h2 className="text-2xl font-black tracking-tight">
            15-Answer Daily Quota
          </h2>
          <p className="text-xs sm:text-sm mt-2 opacity-75">
            Designed to keep your study focused on understanding how solutions work before checking final answers.
          </p>
        </div>

        {/* Current Usage Status Banner */}
        <div
          className="mb-5 p-4 rounded-2xl border space-y-3"
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium opacity-70">Remaining Today</div>
                <div className="text-base font-bold">
                  {remaining} of 15 answers left
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium opacity-60">Reset Countdown</div>
              <div className="text-xs font-mono font-bold text-amber-400">
                {formatCountdown(usage.resetInMs)}
              </div>
            </div>
          </div>

          <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                remaining <= 3
                  ? 'bg-rose-500'
                  : remaining <= 7
                  ? 'bg-amber-500'
                  : 'bg-sky-500'
              }`}
              style={{ width: `${(remaining / 15) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] opacity-60 font-mono">
            <span>{used} used in last 24h</span>
            <span>15 max / 24h</span>
          </div>
        </div>

        {/* Quota Rules */}
        <div className="space-y-3 mb-6">
          <div
            className="p-4 rounded-2xl border flex items-start gap-3"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold">Direct Answer Mode (-1 credit per question)</div>
              <p className="text-xs opacity-75 mt-1 leading-relaxed">
                Each prompt asked in Direct Answer mode immediately uses 1 of your 15 daily answer credits.
              </p>
            </div>
          </div>

          <div
            className="p-4 rounded-2xl border flex items-start gap-3"
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="p-2 rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/25 shrink-0">
              <Eye className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold">Teach Me Mode (-1 credit on &quot;Reveal Answer&quot;)</div>
              <p className="text-xs opacity-75 mt-1 leading-relaxed">
                Asking questions to view step-by-step explanations is unlimited. Your 15-question limit only decreases by 1 when you click <strong>Reveal Answer</strong> (charged once per problem).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-1.5 text-[11px] opacity-70">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Step-by-step learning stays open even at 0/15</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-all shadow-md shrink-0"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
