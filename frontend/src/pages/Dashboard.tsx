// frontend/src/pages/Dashboard.tsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Settings,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  BarChart2,
  List,
  Sliders,
  KeyRound,
  WifiOff,
  ServerCrash,
} from 'lucide-react';
import {
  useGetOHLCV,
  useGetLiveFeed,
  useGetSupportResistanceLevels,
  compute369Oscillator,
  computeEMA,
  computeATR,
  loadSettings,
  saveSettings,
  DEFAULT_SETTINGS,
  type DashboardSettings,
  type OHLCVCandle,
  type OHLCVError,
  type SignalLogEntry,
  type PositionState,
  type EquityPoint,
} from '../hooks/useQueries';
import CandlestickChart from '../components/CandlestickChart';
import ZoneIndicator from '../components/ZoneIndicator';
import PositionTracker from '../components/PositionTracker';
import DrawdownMonitor from '../components/DrawdownMonitor';
import SignalLogTable from '../components/SignalLogTable';
import SettingsPanel from '../components/SettingsPanel';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatPrice(price: number, symbol: string): string {
  if (symbol === 'XAUUSD' || symbol === 'EURUSD' || symbol === 'GBPUSD') {
    return price.toFixed(2);
  }
  if (symbol === 'USDJPY') return price.toFixed(3);
  return price.toFixed(2);
}

// ─── Price Data Error Panel ───────────────────────────────────────────────────

interface PriceErrorPanelProps {
  error: OHLCVError;
  symbol: string;
  onRetry: () => void;
  onGoToSettings: () => void;
}

function PriceErrorPanel({ error, symbol, onRetry, onGoToSettings }: PriceErrorPanelProps) {
  const isNoKey = error.type === 'no_api_key';
  const isApiError = error.type === 'api_error';
  const isNetwork = error.type === 'network_error';

  const Icon = isNoKey ? KeyRound : isNetwork ? WifiOff : ServerCrash;
  const iconColor = isNoKey ? 'text-zone6' : 'text-destructive';

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/95">
      <div className="flex flex-col items-center gap-4 max-w-md px-6 text-center">
        <div className={`p-4 rounded-full bg-muted ${iconColor}`}>
          <Icon className="w-8 h-8" />
        </div>

        <div>
          <h3 className="text-base font-semibold text-foreground mb-1">
            {isNoKey
              ? 'API Key Required'
              : isNetwork
              ? 'Connection Error'
              : 'Price Data Unavailable'}
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{error.message}</p>
        </div>

        {isNoKey && (
          <div className="w-full bg-muted/50 border border-border rounded-lg p-3 text-left">
            <p className="text-xs text-muted-foreground font-mono leading-relaxed">
              <span className="text-zone6 font-semibold">How to get a free API key:</span>
              <br />
              1. Visit{' '}
              <a
                href="https://twelvedata.com/register"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                twelvedata.com/register
              </a>
              <br />
              2. Create a free account
              <br />
              3. Copy your API key from the dashboard
              <br />
              4. Paste it in Settings → API Key
            </p>
          </div>
        )}

        <div className="flex gap-3">
          {isNoKey ? (
            <button
              onClick={onGoToSettings}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <Sliders className="w-4 h-4" />
              Open Settings
            </button>
          ) : (
            <button
              onClick={onRetry}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          )}
          {isApiError && (
            <button
              onClick={onGoToSettings}
              className="flex items-center gap-2 px-4 py-2 bg-muted text-muted-foreground rounded text-sm font-medium hover:bg-muted/80 transition-colors"
            >
              <Sliders className="w-4 h-4" />
              Check Settings
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Dashboard Component ──────────────────────────────────────────────────────

export default function Dashboard() {
  const [settings, setSettings] = useState<DashboardSettings>(loadSettings);
  const [activeSymbol, setActiveSymbol] = useState<string>('XAUUSD');
  const [activeTab, setActiveTab] = useState<'chart' | 'positions' | 'signals' | 'drawdown' | 'settings'>('chart');

  // Signal engine state
  const [positions, setPositions] = useState<PositionState[]>([]);
  const [signalLog, setSignalLog] = useState<SignalLogEntry[]>([]);
  const [equityHistory, setEquityHistory] = useState<EquityPoint[]>([
    { timestamp: Date.now() - 86400000 * 7, equity: 10000 },
    { timestamp: Date.now() - 86400000 * 6, equity: 10120 },
    { timestamp: Date.now() - 86400000 * 5, equity: 10080 },
    { timestamp: Date.now() - 86400000 * 4, equity: 10250 },
    { timestamp: Date.now() - 86400000 * 3, equity: 10190 },
    { timestamp: Date.now() - 86400000 * 2, equity: 10340 },
    { timestamp: Date.now() - 86400000 * 1, equity: 10290 },
    { timestamp: Date.now(), equity: 10410 },
  ]);
  const [balance, setBalance] = useState(10000);
  const prevCandlesRef = useRef<OHLCVCandle[]>([]);
  const prevZoneRef = useRef<string>('noSignal');

  const {
    data: candles,
    isLoading: candlesLoading,
    error: candlesError,
    refetch: refetchCandles,
  } = useGetOHLCV(activeSymbol, settings.timeframe, settings.apiKey);

  const { data: liveFeed } = useGetLiveFeed();
  const { data: srLevels } = useGetSupportResistanceLevels();

  // Compute oscillator
  const oscillator =
    candles && candles.length > 0
      ? compute369Oscillator(candles, settings.cycleLength, settings.lookback, settings.amplitudeThreshold)
      : null;

  const livePrice = candles && candles.length > 0 ? candles[candles.length - 1].close : null;
  const ema200 = candles ? computeEMA(candles, 200) : [];
  const atr = candles ? computeATR(candles, 14) : [];

  // ─── Signal Engine ──────────────────────────────────────────────────────────

  const runSignalEngine = useCallback(
    (newCandles: OHLCVCandle[]) => {
      if (!newCandles || newCandles.length < settings.lookback) return;

      const osc = compute369Oscillator(
        newCandles,
        settings.cycleLength,
        settings.lookback,
        settings.amplitudeThreshold
      );
      const currentPrice = newCandles[newCandles.length - 1].close;
      const atrData = computeATR(newCandles, 14);
      const currentATRVal =
        atrData.length > 0 ? atrData[atrData.length - 1].atr : currentPrice * 0.01;

      const prevZone = prevZoneRef.current;
      const newZone = osc.zone;

      // Zone transition → signal
      if (newZone !== prevZone && newZone !== 'noSignal') {
        let direction: 'BUY' | 'SELL' | 'EXIT' = 'BUY';
        if (newZone === 'zone3') direction = 'BUY';
        else if (newZone === 'zone9') direction = 'EXIT';
        else if (newZone === 'zone6') direction = 'SELL';

        const entry: SignalLogEntry = {
          id: `${Date.now()}-${Math.random()}`,
          timestamp: Date.now(),
          symbol: activeSymbol,
          direction,
          phase: osc.phase,
          normAmp: osc.normAmp,
          zone: newZone,
          price: currentPrice,
        };
        setSignalLog(prev => [entry, ...prev].slice(0, 100));

        // Open position on BUY/SELL
        if (direction === 'BUY' || direction === 'SELL') {
          const sl =
            direction === 'BUY'
              ? currentPrice - currentATRVal * settings.stopLossPct
              : currentPrice + currentATRVal * settings.stopLossPct;
          const tp =
            direction === 'BUY'
              ? currentPrice + currentATRVal * settings.takeProfitPct
              : currentPrice - currentATRVal * settings.takeProfitPct;
          const lotSize =
            (balance * settings.riskPercentage) / 100 / (Math.abs(currentPrice - sl) || 1);

          const pos: PositionState = {
            id: entry.id,
            symbol: activeSymbol,
            direction: direction === 'BUY' ? 'buy' : 'sell',
            entryPrice: currentPrice,
            stopLoss: sl,
            takeProfit: tp,
            lotSize,
            entryTime: Date.now(),
            entryPhase: osc.phase,
            entryZone: newZone as 'zone3' | 'zone6' | 'zone9',
            unrealisedPnL: 0,
            trailState: currentPrice,
          };
          setPositions(prev => [...prev, pos]);
        }

        // Close positions on EXIT
        if (direction === 'EXIT') {
          setPositions(prev => {
            const closed = prev.filter(p => p.symbol === activeSymbol);
            const pnl = closed.reduce((sum, p) => {
              const diff =
                p.direction === 'buy'
                  ? currentPrice - p.entryPrice
                  : p.entryPrice - currentPrice;
              return sum + diff * p.lotSize;
            }, 0);
            setBalance(b => b + pnl);
            const newEquity = balance + pnl;
            setEquityHistory(h => [...h, { timestamp: Date.now(), equity: newEquity }]);
            return prev.filter(p => p.symbol !== activeSymbol);
          });
        }
      }

      // Update unrealised PnL
      setPositions(prev =>
        prev.map(p => {
          if (p.symbol !== activeSymbol) return p;
          const diff =
            p.direction === 'buy'
              ? currentPrice - p.entryPrice
              : p.entryPrice - currentPrice;
          return { ...p, unrealisedPnL: diff * p.lotSize };
        })
      );

      prevZoneRef.current = newZone;
    },
    [settings, activeSymbol, balance]
  );

  // Run engine when candles update
  useEffect(() => {
    if (!candles || candles.length === 0) return;
    if (candles === prevCandlesRef.current) return;
    prevCandlesRef.current = candles;
    runSignalEngine(candles);
  }, [candles, runSignalEngine]);

  // Reset positions when symbol changes
  useEffect(() => {
    setPositions([]);
    prevZoneRef.current = 'noSignal';
  }, [activeSymbol]);

  const handleSettingsSave = (newSettings: DashboardSettings) => {
    saveSettings(newSettings);
    setSettings(newSettings);
  };

  const goToSettings = () => setActiveTab('settings');

  const totalPnL = positions.reduce((s, p) => s + p.unrealisedPnL, 0);
  const peakEquity = Math.max(...equityHistory.map(e => e.equity));
  const currentEquity = equityHistory[equityHistory.length - 1]?.equity ?? balance;
  const drawdownPct = peakEquity > 0 ? ((peakEquity - currentEquity) / peakEquity) * 100 : 0;

  // Cast error to our typed OHLCVError (React Query stores it as the thrown value)
  const typedError = candlesError as OHLCVError | null;

  // ─── Render ─────────────────────────────────────────────────────────────────

  const zoneColor =
    oscillator?.zone === 'zone3'
      ? 'text-zone3'
      : oscillator?.zone === 'zone6'
      ? 'text-zone6'
      : oscillator?.zone === 'zone9'
      ? 'text-zone9'
      : 'text-muted-foreground';

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Top Bar */}
      <div className="flex items-center gap-3 px-4 py-2 border-b border-border bg-panel">
        {/* Symbol Selector */}
        <div className="flex items-center gap-1">
          {settings.watchlist.map(sym => (
            <button
              key={sym}
              onClick={() => setActiveSymbol(sym)}
              className={`px-3 py-1 text-xs font-mono rounded transition-colors ${
                activeSymbol === sym
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              }`}
            >
              {sym}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Live Price — only show when we have real data */}
        {livePrice !== null && (
          <div className="flex items-center gap-2 font-mono text-sm">
            <span className="text-muted-foreground">{activeSymbol}:</span>
            <span className="text-primary font-bold">${formatPrice(livePrice, activeSymbol)}</span>
          </div>
        )}

        {/* No API key indicator in top bar */}
        {typedError?.type === 'no_api_key' && (
          <button
            onClick={goToSettings}
            className="flex items-center gap-1.5 px-2 py-1 rounded bg-zone6/10 border border-zone6/30 text-zone6 text-xs hover:bg-zone6/20 transition-colors"
            title="API key required — click to open Settings"
          >
            <KeyRound className="w-3 h-3" />
            <span>API Key Required</span>
          </button>
        )}

        {/* Zone Badge */}
        {oscillator && oscillator.zone !== 'noSignal' && (
          <div className={`px-2 py-0.5 rounded text-xs font-bold ${zoneColor} border border-current`}>
            {oscillator.zone.toUpperCase()}
          </div>
        )}

        {/* Drawdown Warning */}
        {drawdownPct > 5 && (
          <div className="flex items-center gap-1 text-destructive text-xs">
            <AlertTriangle className="w-3 h-3" />
            <span>DD {drawdownPct.toFixed(1)}%</span>
          </div>
        )}

        {/* Refresh */}
        <button
          onClick={() => refetchCandles()}
          className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          title="Refresh data"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-0 border-b border-border bg-panel px-4">
        {[
          { id: 'chart', label: 'Chart', icon: BarChart2 },
          { id: 'positions', label: `Positions (${positions.length})`, icon: TrendingUp },
          { id: 'signals', label: `Signals (${signalLog.length})`, icon: List },
          { id: 'drawdown', label: 'Drawdown', icon: TrendingDown },
          { id: 'settings', label: 'Settings', icon: Sliders },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'chart' && (
          <div className="h-full flex flex-col">
            {/* Zone Indicator Row */}
            <div className="px-4 py-2 border-b border-border">
              {oscillator ? (
                <ZoneIndicator oscillator={oscillator} />
              ) : (
                <div className="text-xs text-muted-foreground">
                  {candlesLoading ? 'Loading price data…' : 'Waiting for price data…'}
                </div>
              )}
            </div>

            {/* Chart Area */}
            <div className="flex-1 relative">
              {/* Loading state */}
              {candlesLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                  <div className="flex flex-col items-center gap-2">
                    <RefreshCw className="w-6 h-6 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">
                      Loading {activeSymbol} data…
                    </span>
                  </div>
                </div>
              )}

              {/* Error state — structured, actionable error panel */}
              {typedError && !candlesLoading && (
                <PriceErrorPanel
                  error={typedError}
                  symbol={activeSymbol}
                  onRetry={() => refetchCandles()}
                  onGoToSettings={goToSettings}
                />
              )}

              {/* Chart — only render when we have real data */}
              {candles && candles.length > 0 && !typedError && (
                <CandlestickChart
                  candles={candles}
                  ema200={ema200}
                  oscillator={oscillator}
                  srLevels={srLevels ?? []}
                />
              )}
            </div>
          </div>
        )}

        {activeTab === 'positions' && (
          <div className="h-full overflow-auto p-4">
            <PositionTracker
              positions={positions}
              livePrice={livePrice ?? 0}
              totalPnL={totalPnL}
              drawdownPct={drawdownPct}
            />
          </div>
        )}

        {activeTab === 'signals' && (
          <div className="h-full overflow-auto p-4">
            <SignalLogTable entries={signalLog} />
          </div>
        )}

        {activeTab === 'drawdown' && (
          <div className="h-full overflow-auto p-4">
            <DrawdownMonitor
              equityHistory={equityHistory}
              balance={balance}
              peakEquity={peakEquity}
              drawdownPct={drawdownPct}
              maxDrawdownPct={settings.maxDrawdownPct}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="h-full overflow-auto p-4">
            <SettingsPanel settings={settings} onSave={handleSettingsSave} />
          </div>
        )}
      </div>
    </div>
  );
}
