export interface StockData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Stock {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  data: StockData[];
}

// Generate realistic looking stock data
function generateStockData(basePrice: number, days: number = 90): StockData[] {
  const data: StockData[] = [];
  let currentPrice = basePrice;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Skip weekends
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const volatility = 0.02 + Math.random() * 0.03;
    const trend = Math.random() > 0.5 ? 1 : -1;
    
    const open = currentPrice;
    const change = currentPrice * volatility * trend;
    const close = currentPrice + change;
    
    const highExtra = currentPrice * (0.005 + Math.random() * 0.015);
    const lowExtra = currentPrice * (0.005 + Math.random() * 0.015);
    
    const high = Math.max(open, close) + highExtra;
    const low = Math.min(open, close) - lowExtra;
    
    const baseVolume = 5000000 + Math.random() * 15000000;
    const volumeMultiplier = Math.abs(change / currentPrice) * 10 + 1;
    const volume = Math.round(baseVolume * volumeMultiplier);

    data.push({
      time: date.toISOString().split('T')[0],
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume,
    });

    currentPrice = close;
  }

  return data;
}

// Pre-populated stock data
export const stocksData: Stock[] = [
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(178),
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(142),
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(415),
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(185),
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(248),
  },
  {
    symbol: 'NVDA',
    name: 'NVIDIA Corporation',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(875),
  },
  {
    symbol: 'META',
    name: 'Meta Platforms Inc.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(505),
  },
  {
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    price: 0,
    change: 0,
    changePercent: 0,
    data: generateStockData(198),
  },
];

// Calculate final price and change from generated data
stocksData.forEach(stock => {
  const lastData = stock.data[stock.data.length - 1];
  const prevData = stock.data[stock.data.length - 2];
  stock.price = lastData.close;
  stock.change = lastData.close - prevData.close;
  stock.changePercent = (stock.change / prevData.close) * 100;
});

// Calculate moving averages
export function calculateSMA(data: StockData[], period: number): { time: string; value: number }[] {
  const result: { time: string; value: number }[] = [];
  
  for (let i = period - 1; i < data.length; i++) {
    let sum = 0;
    for (let j = 0; j < period; j++) {
      sum += data[i - j].close;
    }
    result.push({
      time: data[i].time,
      value: Math.round((sum / period) * 100) / 100,
    });
  }
  
  return result;
}

export function calculateEMA(data: StockData[], period: number): { time: string; value: number }[] {
  const result: { time: string; value: number }[] = [];
  const multiplier = 2 / (period + 1);
  
  // Start with SMA for first value
  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i].close;
  }
  let ema = sum / period;
  
  result.push({
    time: data[period - 1].time,
    value: Math.round(ema * 100) / 100,
  });
  
  for (let i = period; i < data.length; i++) {
    ema = (data[i].close - ema) * multiplier + ema;
    result.push({
      time: data[i].time,
      value: Math.round(ema * 100) / 100,
    });
  }
  
  return result;
}
