import { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Progress } from '@/components/ui/progress';
import type { EquityPoint } from '../hooks/useQueries';
import { AlertTriangle, TrendingUp } from 'lucide-react';

interface DrawdownMonitorProps {
  equityHistory: EquityPoint[];
  balance: number;
  peakEquity: number;
  drawdownPct: number;
  maxDrawdownPct: number;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-card border border-border rounded-lg p-2 shadow-lg text-xs font-mono">
      <p className="text-muted-foreground">{new Date(d.timestamp).toLocaleString()}</p>
      <p className="text-foreground">Equity: ${d.equity.toFixed(2)}</p>
    </div>
  );
};

export default function DrawdownMonitor({
  equityHistory,
  balance,
  peakEquity,
  drawdownPct,
  maxDrawdownPct,
}: DrawdownMonitorProps) {
  const isWarning = drawdownPct > 5;
  const isDanger = drawdownPct > maxDrawdownPct * 0.8;

  const chartData = useMemo(() => {
    return equityHistory.slice(-100);
  }, [equityHistory]);

  const equityRange = useMemo(() => {
    if (!chartData.length) return { min: 0, max: 1 };
    const vals = chartData.map((d) => d.equity);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = (max - min) * 0.1 || 100;
    return { min: min - pad, max: max + pad };
  }, [chartData]);

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Current Balance</p>
          <p className="text-sm font-bold font-mono text-foreground">${balance.toFixed(2)}</p>
        </div>
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
          <p className="text-xs text-muted-foreground mb-1">Peak Equity</p>
          <p className="text-sm font-bold font-mono text-zone3">${peakEquity.toFixed(2)}</p>
        </div>
        <div
          className={`rounded-lg border p-3 text-center ${
            isDanger
              ? 'border-zone9/40 bg-zone9/10'
              : isWarning
              ? 'border-zone6/40 bg-zone6/10'
              : 'border-border bg-muted/30'
          }`}
        >
          <p className="text-xs text-muted-foreground mb-1">Drawdown</p>
          <p
            className={`text-sm font-bold font-mono ${
              isDanger ? 'text-zone9' : isWarning ? 'text-zone6' : 'text-foreground'
            }`}
          >
            {drawdownPct.toFixed(2)}%
          </p>
        </div>
      </div>

      {/* Drawdown gauge */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Drawdown vs Max ({maxDrawdownPct}%)</span>
          {isWarning && (
            <span className="flex items-center gap-1 text-zone6">
              <AlertTriangle className="h-3 w-3" />
              Warning
            </span>
          )}
        </div>
        <div className="relative">
          <Progress
            value={Math.min((drawdownPct / maxDrawdownPct) * 100, 100)}
            className="h-2"
          />
        </div>
        <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
          <span>0%</span>
          <span className="text-zone6">5%</span>
          <span className="text-zone9">{maxDrawdownPct}%</span>
        </div>
      </div>

      {/* Equity curve */}
      {chartData.length > 1 ? (
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis
              dataKey="timestamp"
              tickFormatter={(v) => {
                const d = new Date(v);
                return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
              }}
              tick={{ fontSize: 9, fill: 'oklch(0.55 0 0)' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[equityRange.min, equityRange.max]}
              tick={{ fontSize: 9, fill: 'oklch(0.55 0 0)', fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `$${v.toFixed(0)}`}
              width={55}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={peakEquity}
              stroke="rgba(34,197,94,0.4)"
              strokeDasharray="4 2"
              label={{ value: 'Peak', position: 'right', fontSize: 9, fill: 'rgba(34,197,94,0.7)' }}
            />
            <Line
              type="monotone"
              dataKey="equity"
              stroke="oklch(0.75 0.19 55)"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 3, fill: 'oklch(0.75 0.19 55)' }}
            />
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex items-center justify-center h-[140px] text-muted-foreground text-xs gap-2">
          <TrendingUp className="h-4 w-4 opacity-40" />
          <span>Equity curve will appear as trades are made</span>
        </div>
      )}
    </div>
  );
}
