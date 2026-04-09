import { TrendingUp, TrendingDown, Activity, BarChart3, DollarSign, Percent } from 'lucide-react';
import { Stock } from '../data/stockData';

interface StockInfoProps {
  stock: Stock;
}

export default function StockInfo({ stock }: StockInfoProps) {
  const lastData = stock.data[stock.data.length - 1];
  const prevData = stock.data[stock.data.length - 2];
  
  // Calculate stats
  const high52Week = Math.max(...stock.data.map(d => d.high));
  const low52Week = Math.min(...stock.data.map(d => d.low));
  const avgVolume = Math.round(stock.data.reduce((sum, d) => sum + d.volume, 0) / stock.data.length);
  const volatility = ((high52Week - low52Week) / low52Week * 100).toFixed(2);

  const formatPrice = (price: number) => {
    return price.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    });
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1000000000) return `${(volume / 1000000000).toFixed(2)}B`;
    if (volume >= 1000000) return `${(volume / 1000000).toFixed(2)}M`;
    if (volume >= 1000) return `${(volume / 1000).toFixed(2)}K`;
    return volume.toString();
  };

  const stats = [
    { label: 'Open', value: formatPrice(lastData.open), icon: DollarSign },
    { label: 'High', value: formatPrice(lastData.high), icon: TrendingUp },
    { label: 'Low', value: formatPrice(lastData.low), icon: TrendingDown },
    { label: 'Prev Close', value: formatPrice(prevData.close), icon: Activity },
    { label: '52W High', value: formatPrice(high52Week), icon: TrendingUp, highlight: 'green' },
    { label: '52W Low', value: formatPrice(low52Week), icon: TrendingDown, highlight: 'red' },
    { label: 'Volume', value: formatVolume(lastData.volume), icon: BarChart3 },
    { label: 'Avg Volume', value: formatVolume(avgVolume), icon: BarChart3 },
    { label: 'Volatility', value: `${volatility}%`, icon: Percent },
  ];

  return (
    <div className="h-full bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
      <div className="border-b border-gray-800 p-4">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">{stock.symbol}</h2>
            <p className="text-sm text-gray-400">{stock.name}</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-white">{formatPrice(stock.price)}</p>
            <div className={`flex items-center justify-end gap-1 ${
              stock.change >= 0 ? 'text-emerald-500' : 'text-red-500'
            }`}>
              {stock.change >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span className="text-sm font-semibold">
                {stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)} ({stock.changePercent >= 0 ? '+' : ''}{stock.changePercent.toFixed(2)}%)
              </span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="grid grid-cols-3 gap-3 p-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg bg-gray-800/50 p-3 hover:bg-gray-800 transition-colors"
          >
            <div className="flex items-center gap-2 mb-1">
              <stat.icon className={`h-3.5 w-3.5 ${
                stat.highlight === 'green' ? 'text-emerald-500' :
                stat.highlight === 'red' ? 'text-red-500' :
                'text-gray-500'
              }`} />
              <span className="text-xs text-gray-500">{stat.label}</span>
            </div>
            <p className={`font-semibold ${
              stat.highlight === 'green' ? 'text-emerald-400' :
              stat.highlight === 'red' ? 'text-red-400' :
              'text-white'
            }`}>{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
