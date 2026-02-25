import { useMemo } from 'react';
import {
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ReferenceArea,
  Bar,
} from 'recharts';
import type { OHLCVCandle, EMAResult, OscillatorResult } from '../hooks/useQueries';
import type { SupportResistanceLevel } from '../backend';

interface CandlestickChartProps {
  candles: OHLCVCandle[];
  ema200: EMAResult[];
  oscillator: OscillatorResult | null;
  srLevels: SupportResistanceLevel[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (!active || !payload || !payload.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;

  const isUp = d.close >= d.open;
  return (
    <div className="bg-card border border-border rounded-lg p-3 shadow-lg text-xs font-mono">
      <p className="text-muted-foreground mb-1">{new Date(d.timestamp).toLocaleString()}</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
        <span className="text-muted-foreground">O:</span>
        <span>{d.open?.toFixed(2)}</span>
        <span className="text-muted-foreground">H:</span>
        <span className="text-zone3">{d.high?.toFixed(2)}</span>
        <span className="text-muted-foreground">L:</span>
        <span className="text-zone9">{d.low?.toFixed(2)}</span>
        <span className="text-muted-foreground">C:</span>
        <span className={isUp ? 'text-zone3' : 'text-zone9'}>{d.close?.toFixed(2)}</span>
        {d.ema200 != null && (
          <>
            <span className="text-muted-foreground">EMA200:</span>
            <span className="text-primary">{d.ema200?.toFixed(2)}</span>
          </>
        )}
      </div>
    </div>
  );
};

export default function CandlestickChart({
  candles,
  ema200,
  oscillator,
}: CandlestickChartProps) {
  const chartData = useMemo(() => {
    if (!candles.length) return [];
    // Show last 80 candles for readability
    const slice = candles.slice(-80);
    return slice.map((c, i) => {
      const emaIndex = ema200.length - slice.length + i;
      return {
        ...c,
        ema200: ema200[emaIndex]?.ema ?? null,
        candleBody: c.close - c.open,
        candleBase: Math.min(c.open, c.close),
        isUp: c.close >= c.open,
      };
    });
  }, [candles, ema200]);

  const priceRange = useMemo(() => {
    if (!chartData.length) return { min: 0, max: 1 };
    const lows = chartData.map((d) => d.low);
    const highs = chartData.map((d) => d.high);
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const pad = (max - min) * 0.05;
    return { min: min - pad, max: max + pad };
  }, [chartData]);

  if (!chartData.length) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No chart data available
      </div>
    );
  }

  const zone = oscillator?.zone;
  const zoneAreaFill =
    zone === 'zone3'
      ? 'rgba(34,197,94,0.04)'
      : zone === 'zone6'
      ? 'rgba(251,191,36,0.04)'
      : zone === 'zone9'
      ? 'rgba(239,68,68,0.04)'
      : undefined;

  // Detect if prices are gold-range (>100) for tick formatting
  const isGoldRange = priceRange.max > 100;

  return (
    <div className="w-full h-full">
      <ResponsiveContainer width="100%" height={280}>
        <ComposedChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis
            dataKey="timestamp"
            tickFormatter={(v) => {
              const d = new Date(v);
              return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
            }}
            tick={{ fontSize: 10, fill: 'oklch(0.55 0 0)' }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          <YAxis
            domain={[priceRange.min, priceRange.max]}
            tick={{ fontSize: 10, fill: 'oklch(0.55 0 0)', fontFamily: 'monospace' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => (isGoldRange ? v.toFixed(1) : v.toFixed(4))}
            width={60}
          />
          <Tooltip content={<CustomTooltip />} />

          {/* Zone background shading */}
          {zoneAreaFill && (
            <ReferenceArea
              y1={priceRange.min}
              y2={priceRange.max}
              fill={zoneAreaFill}
              stroke="none"
            />
          )}

          {/* Candle base (transparent spacer) */}
          <Bar
            dataKey="candleBase"
            stackId="candle"
            fill="transparent"
            stroke="transparent"
            barSize={6}
          />

          {/* Candle body */}
          <Bar
            dataKey="candleBody"
            stackId="candle"
            barSize={6}
            fill="#22c55e"
            stroke="transparent"
            shape={(props: any) => {
              const { x, y, width, height, payload } = props;
              if (!payload) return <g />;
              const isUp = payload.isUp;
              const color = isUp ? '#22c55e' : '#ef4444';
              const absHeight = Math.max(Math.abs(height), 1);
              return (
                <g>
                  <rect
                    x={x + 1}
                    y={Math.min(y, y + height)}
                    width={Math.max(width - 2, 1)}
                    height={absHeight}
                    fill={color}
                    fillOpacity={0.85}
                  />
                </g>
              );
            }}
          />

          {/* EMA 200 line */}
          <Line
            type="monotone"
            dataKey="ema200"
            stroke="oklch(0.65 0.18 260)"
            strokeWidth={1.5}
            dot={false}
            strokeDasharray="4 2"
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
