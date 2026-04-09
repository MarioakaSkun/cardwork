import { Activity, LineChart } from 'lucide-react';

interface IndicatorControlsProps {
  showSMA20: boolean;
  showSMA50: boolean;
  showEMA12: boolean;
  onToggleSMA20: () => void;
  onToggleSMA50: () => void;
  onToggleEMA12: () => void;
}

export default function IndicatorControls({
  showSMA20,
  showSMA50,
  showEMA12,
  onToggleSMA20,
  onToggleSMA50,
  onToggleEMA12,
}: IndicatorControlsProps) {
  const indicators = [
    {
      id: 'sma20',
      label: 'SMA 20',
      color: '#f59e0b',
      active: showSMA20,
      onToggle: onToggleSMA20,
    },
    {
      id: 'sma50',
      label: 'SMA 50',
      color: '#8b5cf6',
      active: showSMA50,
      onToggle: onToggleSMA50,
    },
    {
      id: 'ema12',
      label: 'EMA 12',
      color: '#06b6d4',
      active: showEMA12,
      onToggle: onToggleEMA12,
    },
  ];

  return (
    <div className="flex items-center gap-2 bg-gray-900 rounded-xl border border-gray-800 p-3">
      <div className="flex items-center gap-2 text-gray-400 pr-3 border-r border-gray-700">
        <Activity className="h-4 w-4" />
        <span className="text-sm font-medium">Indicators</span>
      </div>
      <div className="flex items-center gap-2">
        {indicators.map((indicator) => (
          <button
            key={indicator.id}
            onClick={indicator.onToggle}
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
              indicator.active
                ? 'bg-gray-800 text-white'
                : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50'
            }`}
          >
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: indicator.active ? indicator.color : '#4b5563' }}
            />
            {indicator.label}
          </button>
        ))}
      </div>
      <div className="ml-auto flex items-center gap-1 text-gray-500">
        <LineChart className="h-4 w-4" />
        <span className="text-xs">Moving Averages</span>
      </div>
    </div>
  );
}
