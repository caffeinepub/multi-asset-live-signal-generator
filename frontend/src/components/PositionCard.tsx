import { Badge } from '@/components/ui/badge';
import type { PositionState } from '../hooks/useQueries';
import { TrendingUp, TrendingDown, Clock } from 'lucide-react';

interface PositionCardProps {
  position: PositionState;
}

function formatDuration(ms: number): string {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

const ZONE_COLORS: Record<string, string> = {
  zone3: 'text-zone3 border-zone3/30 bg-zone3/10',
  zone6: 'text-zone6 border-zone6/30 bg-zone6/10',
  zone9: 'text-zone9 border-zone9/30 bg-zone9/10',
};

const ZONE_LABELS: Record<string, string> = {
  zone3: 'Z3',
  zone6: 'Z6',
  zone9: 'Z9',
};

export default function PositionCard({ position }: PositionCardProps) {
  const isBuy = position.direction === 'buy';
  const pnlPositive = position.unrealisedPnL >= 0;
  const elapsed = Date.now() - position.entryTime;

  return (
    <div className="rounded-lg border border-border bg-card p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge
            className={
              isBuy
                ? 'bg-zone3/20 text-zone3 border-zone3/30 hover:bg-zone3/30'
                : 'bg-zone9/20 text-zone9 border-zone9/30 hover:bg-zone9/30'
            }
            variant="outline"
          >
            {isBuy ? (
              <TrendingUp className="h-3 w-3 mr-1" />
            ) : (
              <TrendingDown className="h-3 w-3 mr-1" />
            )}
            {position.direction.toUpperCase()}
          </Badge>
          <span className="font-bold text-sm">{position.symbol}</span>
          <span
            className={`text-xs px-1.5 py-0.5 rounded border font-mono ${ZONE_COLORS[position.entryZone] ?? ''}`}
          >
            {ZONE_LABELS[position.entryZone] ?? position.entryZone}
          </span>
        </div>
        <div className={`text-sm font-bold font-mono ${pnlPositive ? 'text-zone3' : 'text-zone9'}`}>
          {pnlPositive ? '+' : ''}
          {position.unrealisedPnL.toFixed(2)} USD
        </div>
      </div>

      {/* Price grid */}
      <div className="grid grid-cols-3 gap-2 text-xs font-mono">
        <div className="space-y-0.5">
          <p className="text-muted-foreground">Entry</p>
          <p className="font-medium">{position.entryPrice.toFixed(2)}</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-muted-foreground">Stop Loss</p>
          <p className="text-zone9">{position.stopLoss.toFixed(2)}</p>
        </div>
        <div className="space-y-0.5">
          <p className="text-muted-foreground">Take Profit</p>
          <p className="text-zone3">{position.takeProfit.toFixed(2)}</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>{formatDuration(elapsed)}</span>
        </div>
        <span className="font-mono">
          Lot: <span className="text-foreground">{position.lotSize.toFixed(2)}</span>
        </span>
        <span className="font-mono text-primary">
          Phase: {position.entryPhase.toFixed(3)}
        </span>
      </div>
    </div>
  );
}
