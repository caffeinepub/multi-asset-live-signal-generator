import { ScrollArea } from '@/components/ui/scroll-area';
import type { SignalLogEntry } from '../hooks/useQueries';
import { TrendingUp, TrendingDown, LogOut } from 'lucide-react';

interface SignalLogTableProps {
  entries: SignalLogEntry[];
}

const ZONE_COLORS: Record<string, string> = {
  zone3: 'text-zone3 bg-zone3/10 border-zone3/30',
  zone6: 'text-zone6 bg-zone6/10 border-zone6/30',
  zone9: 'text-zone9 bg-zone9/10 border-zone9/30',
  noSignal: 'text-muted-foreground bg-muted/10 border-border',
};

const ZONE_LABELS: Record<string, string> = {
  zone3: '3',
  zone6: '6',
  zone9: '9',
  noSignal: '—',
};

const DIRECTION_CONFIG: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  BUY: { label: 'BUY', icon: TrendingUp, className: 'text-zone3 bg-zone3/10 border-zone3/30' },
  SELL: { label: 'SELL', icon: TrendingDown, className: 'text-zone9 bg-zone9/10 border-zone9/30' },
  EXIT: { label: 'EXIT', icon: LogOut, className: 'text-zone6 bg-zone6/10 border-zone6/30' },
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function SignalLogTable({ entries }: SignalLogTableProps) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
        <p className="text-sm">No signals recorded yet</p>
        <p className="text-xs">Signals appear when Zone 3 entry conditions are met</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[320px]">
      <div className="space-y-1 pr-2">
        {/* Header */}
        <div className="grid grid-cols-[80px_60px_50px_70px_70px_40px_80px] gap-1 px-2 py-1 text-xs text-muted-foreground font-mono sticky top-0 bg-card border-b border-border">
          <span>Time</span>
          <span>Symbol</span>
          <span>Dir</span>
          <span>Phase</span>
          <span>normAmp</span>
          <span>Zone</span>
          <span>Price</span>
        </div>

        {entries.map((entry) => {
          const dirConfig = DIRECTION_CONFIG[entry.direction] ?? DIRECTION_CONFIG['BUY'];
          const DirIcon = dirConfig.icon;
          return (
            <div
              key={entry.id}
              className="grid grid-cols-[80px_60px_50px_70px_70px_40px_80px] gap-1 px-2 py-1.5 text-xs font-mono rounded hover:bg-muted/30 transition-colors"
            >
              <div className="space-y-0">
                <div className="text-foreground">{formatTime(entry.timestamp)}</div>
                <div className="text-muted-foreground text-[10px]">{formatDate(entry.timestamp)}</div>
              </div>
              <span className="text-foreground self-center">{entry.symbol}</span>
              <div className="self-center">
                <span
                  className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded border text-[10px] font-bold ${dirConfig.className}`}
                >
                  <DirIcon className="h-2.5 w-2.5" />
                  {dirConfig.label}
                </span>
              </div>
              <span className="text-foreground self-center">{entry.phase.toFixed(3)}</span>
              <span
                className={`self-center ${entry.normAmp >= 0.15 ? 'text-zone3' : 'text-zone9'}`}
              >
                {entry.normAmp.toFixed(4)}
              </span>
              <div className="self-center">
                <span
                  className={`inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-bold border ${ZONE_COLORS[entry.zone] ?? ''}`}
                >
                  {ZONE_LABELS[entry.zone] ?? '?'}
                </span>
              </div>
              <span className="text-foreground self-center">{entry.price.toFixed(2)}</span>
            </div>
          );
        })}
      </div>
    </ScrollArea>
  );
}
