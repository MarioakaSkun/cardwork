import { TrendingUp, TrendingDown, Star } from 'lucide-react';
import { Stock } from '../data/stockData';

interface WatchlistProps {
  stocks: Stock[];
  selectedSymbol: string;
  onSelectStock: (stock: Stock) => void;
}

export default function Watchlist({ stocks, selectedSymbol, onSelectStock }: WatchlistProps) {
  const formatPrice = (price: number) => {
    return price.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
    });
  };

  const formatChange = (change: number) => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${change.toFixed(2)}`;
  };

  const formatPercent = (percent: number) => {
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };

  return (
    <div className="flex h-full flex-col bg-gray-900 rounded-xl overflow-hidden border border-gray-800">
      <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
          Watchlist
        </h2>
        <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs font-medium text-indigo-400">
          {stocks.length} stocks
        </span>
      </div>
      <div className="flex-1 overflow-y-auto">
        {stocks.map((stock) => (
          <button
            key={stock.symbol}
            onClick={() => onSelectStock(stock)}
            className={`w-full px-4 py-3 text-left transition-all hover:bg-gray-800/50 ${
              selectedSymbol === stock.symbol
                ? 'bg-indigo-500/10 border-l-2 border-indigo-500'
                : 'border-l-2 border-transparent'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">{stock.symbol}</span>
                  {stock.change >= 0 ? (
                    <TrendingUp className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-gray-500 truncate max-w-[120px]">{stock.name}</p>
              </div>
              <div className="text-right">
                <p className="font-semibold text-white">{formatPrice(stock.price)}</p>
                <p
                  className={`text-xs font-medium ${
                    stock.change >= 0 ? 'text-emerald-500' : 'text-red-500'
                  }`}
                >
                  {formatChange(stock.change)} ({formatPercent(stock.changePercent)})
                </p>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
