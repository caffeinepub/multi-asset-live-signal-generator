import { ScrollArea } from '@/components/ui/scroll-area';
import PositionCard from './PositionCard';
import type { PositionState } from '../hooks/useQueries';
import { Briefcase } from 'lucide-react';

interface PositionTrackerProps {
  positions: PositionState[];
  livePrice: number;
  totalPnL: number;
  drawdownPct: number;
}

export default function PositionTracker({
  positions,
  livePrice,
  totalPnL,
  drawdownPct,
}: PositionTrackerProps) {
  return (
    <div className="space-y-3">
      {/* Summary bar */}
      <div className="flex items-center justify-between text-xs font-mono px-1">
        <span className="text-muted-foreground">
          {positions.length} open position{positions.length !== 1 ? 's' : ''}
        </span>
        <div className="flex items-center gap-3">
          {livePrice > 0 && (
            <span className="text-muted-foreground">
              Price: <span className="text-foreground">{livePrice.toFixed(2)}</span>
            </span>
          )}
          <span className="text-muted-foreground">
            Total PnL:{' '}
            <span className={totalPnL >= 0 ? 'text-zone3' : 'text-zone9'}>
              {totalPnL >= 0 ? '+' : ''}
              {totalPnL.toFixed(2)}
            </span>
          </span>
          {drawdownPct > 0 && (
            <span className={drawdownPct > 5 ? 'text-zone9' : 'text-zone6'}>
              DD: {drawdownPct.toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {positions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
          <Briefcase className="h-8 w-8 opacity-30" />
          <p className="text-sm">No open positions</p>
          <p className="text-xs">Waiting for Zone 3 entry signal</p>
        </div>
      ) : (
        <ScrollArea className="h-[320px]">
          <div className="space-y-2 pr-2">
            {positions.map((pos) => (
              <PositionCard key={pos.id} position={pos} />
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
}
