import type { OscillatorResult } from '../hooks/useQueries';

interface ZoneIndicatorProps {
  oscillator: OscillatorResult;
}

const ZONE_CONFIG = {
  zone3: {
    label: 'CREATION',
    action: 'ENTER',
    number: '3',
    colorClass: 'text-zone3',
    bgClass: 'bg-zone3/10',
    borderClass: 'border-zone3/30',
    glowClass: 'shadow-glow-green',
    description: 'Phase 0.000–0.333 · Cycle beginning',
  },
  zone6: {
    label: 'ENERGY',
    action: 'HOLD',
    number: '6',
    colorClass: 'text-zone6',
    bgClass: 'bg-zone6/10',
    borderClass: 'border-zone6/30',
    glowClass: 'shadow-glow-gold',
    description: 'Phase 0.333–0.667 · Trail 70%',
  },
  zone9: {
    label: 'COMPLETION',
    action: 'EXIT',
    number: '9',
    colorClass: 'text-zone9',
    bgClass: 'bg-zone9/10',
    borderClass: 'border-zone9/30',
    glowClass: 'shadow-glow-red',
    description: 'Phase 0.667–1.000 · Trail 40%',
  },
  noSignal: {
    label: 'NO SIGNAL',
    action: 'WAIT',
    number: '—',
    colorClass: 'text-muted-foreground',
    bgClass: 'bg-muted/10',
    borderClass: 'border-border',
    glowClass: '',
    description: 'Amplitude below threshold · Waiting for signal',
  },
};

export default function ZoneIndicator({ oscillator }: ZoneIndicatorProps) {
  const config = ZONE_CONFIG[oscillator.zone];
  const isValid = oscillator.zone !== 'noSignal' && oscillator.normAmp >= 0.3;

  const trendLabel =
    oscillator.trend === 'up' ? '▲ BULL' : oscillator.trend === 'down' ? '▼ BEAR' : '— FLAT';
  const trendColor =
    oscillator.trend === 'up'
      ? 'text-zone3'
      : oscillator.trend === 'down'
      ? 'text-zone9'
      : 'text-muted-foreground';

  return (
    <div
      className={`rounded-xl border ${config.borderClass} ${config.bgClass} ${isValid ? config.glowClass : ''} transition-all duration-500`}
    >
      <div className="flex items-center gap-4 p-3">
        <div
          className={`flex items-center justify-center rounded-lg ${config.bgClass} border ${config.borderClass} p-3 text-3xl font-bold font-mono ${config.colorClass} min-w-[3rem] text-center`}
        >
          {config.number}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-bold ${config.colorClass}`}>{config.label}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded font-mono font-bold ${config.bgClass} ${config.colorClass} border ${config.borderClass}`}
            >
              {config.action}
            </span>
            {!isValid && oscillator.zone !== 'noSignal' && (
              <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                LOW AMP
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{config.description}</p>
          <div className="flex items-center gap-4 mt-1.5 font-mono text-xs">
            <span className="text-muted-foreground">
              Phase: <span className="text-foreground">{oscillator.phase.toFixed(3)}</span>
            </span>
            <span className="text-muted-foreground">
              normAmp:{' '}
              <span className={oscillator.normAmp >= 0.3 ? 'text-zone3' : 'text-zone9'}>
                {oscillator.normAmp.toFixed(4)}
              </span>
            </span>
            <span className="text-muted-foreground">
              Trend: <span className={trendColor}>{trendLabel}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
