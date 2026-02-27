import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Save, Plus, X, CheckCircle, KeyRound, ExternalLink } from 'lucide-react';
import type { DashboardSettings } from '../hooks/useQueries';
import { DEFAULT_SETTINGS } from '../hooks/useQueries';

interface SettingsPanelProps {
  settings: DashboardSettings;
  onSave: (settings: DashboardSettings) => void;
  isSaving?: boolean;
}

const AVAILABLE_SYMBOLS = ['XAUUSD', 'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'NZDUSD', 'USDCHF'];

const TIMEFRAME_OPTIONS = [
  { value: '1m', label: '1 min' },
  { value: '5m', label: '5 min' },
  { value: '15m', label: '15 min' },
  { value: '30m', label: '30 min' },
  { value: '1h', label: '1 hour' },
  { value: '4h', label: '4 hour' },
  { value: '1d', label: 'Daily' },
];

export default function SettingsPanel({ settings, onSave, isSaving }: SettingsPanelProps) {
  const [local, setLocal] = useState<DashboardSettings>(settings);
  const [newSymbol, setNewSymbol] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLocal(settings);
  }, [settings]);

  const handleChange = (key: keyof DashboardSettings, value: number | string | string[]) => {
    setLocal((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const addSymbol = () => {
    const sym = newSymbol.trim().toUpperCase();
    if (sym && !local.watchlist.includes(sym)) {
      handleChange('watchlist', [...local.watchlist, sym]);
    }
    setNewSymbol('');
  };

  const removeSymbol = (sym: string) => {
    handleChange('watchlist', local.watchlist.filter((s) => s !== sym));
  };

  const handleSave = () => {
    onSave(local);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleReset = () => {
    setLocal(DEFAULT_SETTINGS);
    setSaved(false);
  };

  const numField = (
    key: keyof DashboardSettings,
    label: string,
    min: number,
    max: number,
    step: number = 1,
    hint?: string
  ) => (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Input
        type="number"
        value={local[key] as number}
        onChange={(e) => handleChange(key, parseFloat(e.target.value) || 0)}
        min={min}
        max={max}
        step={step}
        className="h-8 text-xs font-mono"
      />
      {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-5 text-sm">
      {/* API Key */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-1.5">
          <KeyRound className="h-3.5 w-3.5" />
          Twelve Data API Key
        </h4>
        <div className="space-y-2">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">API Key</Label>
            <Input
              type="password"
              value={local.apiKey}
              onChange={(e) => handleChange('apiKey', e.target.value)}
              placeholder="Enter your Twelve Data API key…"
              className="h-8 text-xs font-mono"
            />
          </div>
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Required for live XAU/USD and forex price data.{' '}
            <a
              href="https://twelvedata.com/register"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline inline-flex items-center gap-0.5"
            >
              Get a free key <ExternalLink className="h-2.5 w-2.5" />
            </a>
          </p>
        </div>
      </div>

      <Separator />

      {/* Timeframe */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Timeframe
        </h4>
        <div className="flex flex-wrap gap-2">
          {TIMEFRAME_OPTIONS.map((tf) => (
            <button
              key={tf.value}
              onClick={() => handleChange('timeframe', tf.value)}
              className={`px-3 py-1 text-xs font-mono rounded border transition-colors ${
                local.timeframe === tf.value
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-muted text-muted-foreground border-border hover:bg-muted/80'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      <Separator />

      {/* Oscillator */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Oscillator
        </h4>
        <div className="grid grid-cols-2 gap-3">
          {numField('cycleLength', 'Cycle Length', 10, 200, 1, 'Default: 56')}
          {numField('lookback', 'Lookback Bars', 20, 500, 1, 'Default: 353')}
          {numField('amplitudeThreshold', 'Amplitude Threshold', 0.01, 2.0, 0.01, 'Min normAmp to trade (default: 0.15)')}
        </div>
      </div>

      <Separator />

      {/* Trade Parameters */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Trade Parameters
        </h4>
        <div className="grid grid-cols-2 gap-3">
          {numField('riskPercentage', 'Risk %', 0.1, 10, 0.1, 'Per-trade risk (default: 1.0%)')}
          {numField('stopLossPct', 'Stop Loss (ATR×)', 0.1, 10, 0.1, 'Default: 1.5×ATR')}
          {numField('takeProfitPct', 'Take Profit (ATR×)', 0.1, 20, 0.1, 'Default: 3.0×ATR')}
          {numField('trailingStopPct', 'Trailing Stop (ATR×)', 0.1, 10, 0.1, 'Default: 0.8×ATR')}
        </div>
      </div>

      <Separator />

      {/* Risk Management */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Risk Management
        </h4>
        <div className="grid grid-cols-2 gap-3">
          {numField('maxDrawdownPct', 'Max Drawdown %', 1, 50, 0.5, 'Close all if equity drops this % (default: 10)')}
        </div>
      </div>

      <Separator />

      {/* Watchlist */}
      <div>
        <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
          Watchlist
        </h4>
        <div className="flex flex-wrap gap-2 mb-3">
          {local.watchlist.map((sym) => (
            <Badge
              key={sym}
              variant="outline"
              className="gap-1 text-xs font-mono cursor-pointer hover:bg-destructive/10 hover:border-destructive/30 hover:text-destructive transition-colors"
              onClick={() => removeSymbol(sym)}
            >
              {sym}
              <X className="h-3 w-3" />
            </Badge>
          ))}
          {local.watchlist.length === 0 && (
            <span className="text-xs text-muted-foreground">No symbols in watchlist</span>
          )}
        </div>
        <div className="flex gap-2">
          <Input
            value={newSymbol}
            onChange={(e) => setNewSymbol(e.target.value.toUpperCase())}
            placeholder="Add symbol (e.g. EURUSD)"
            className="h-8 text-xs font-mono flex-1"
            onKeyDown={(e) => e.key === 'Enter' && addSymbol()}
            list="symbol-suggestions"
          />
          <datalist id="symbol-suggestions">
            {AVAILABLE_SYMBOLS.filter((s) => !local.watchlist.includes(s)).map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <Button size="sm" variant="outline" onClick={addSymbol} className="h-8 px-2">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <Separator />

      {/* Actions */}
      <div className="flex gap-2">
        <Button onClick={handleSave} disabled={isSaving} className="flex-1 gap-2 h-9">
          {saved ? (
            <>
              <CheckCircle className="h-4 w-4" />
              Saved!
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Settings
            </>
          )}
        </Button>
        <Button onClick={handleReset} variant="outline" size="sm" className="h-9 px-3 text-xs">
          Reset
        </Button>
      </div>
    </div>
  );
}
