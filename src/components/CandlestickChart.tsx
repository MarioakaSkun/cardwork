import { useEffect, useRef } from 'react';
import {
  createChart,
  IChartApi,
  ISeriesApi,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  ColorType,
} from 'lightweight-charts';
import { StockData, calculateSMA, calculateEMA } from '../data/stockData';

interface CandlestickChartProps {
  data: StockData[];
  symbol: string;
  showSMA20?: boolean;
  showSMA50?: boolean;
  showEMA12?: boolean;
}

export default function CandlestickChart({
  data,
  symbol,
  showSMA20 = true,
  showSMA50 = true,
  showEMA12 = false,
}: CandlestickChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const sma20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const sma50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ema12SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a2e' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#2d2d44' },
        horzLines: { color: '#2d2d44' },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          width: 1,
          color: '#6366f1',
          style: 2,
        },
        horzLine: {
          width: 1,
          color: '#6366f1',
          style: 2,
        },
      },
      rightPriceScale: {
        borderColor: '#2d2d44',
        scaleMargins: {
          top: 0.1,
          bottom: 0.2,
        },
      },
      timeScale: {
        borderColor: '#2d2d44',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
      },
      handleScroll: {
        vertTouchDrag: false,
      },
    });

    chartRef.current = chart;

    // Create candlestick series
    const candlestickSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#10b981',
      downColor: '#ef4444',
      borderUpColor: '#10b981',
      borderDownColor: '#ef4444',
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });
    candlestickSeriesRef.current = candlestickSeries;

    // Create volume series
    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#6366f1',
      priceFormat: {
        type: 'volume',
      },
      priceScaleId: 'volume',
    });

    chart.priceScale('volume').applyOptions({
      scaleMargins: {
        top: 0.8,
        bottom: 0,
      },
    });

    volumeSeriesRef.current = volumeSeries;

    // Create SMA 20 series
    const sma20Series = chart.addSeries(LineSeries, {
      color: '#f59e0b',
      lineWidth: 2,
      title: 'SMA 20',
    });
    sma20SeriesRef.current = sma20Series;

    // Create SMA 50 series
    const sma50Series = chart.addSeries(LineSeries, {
      color: '#8b5cf6',
      lineWidth: 2,
      title: 'SMA 50',
    });
    sma50SeriesRef.current = sma50Series;

    // Create EMA 12 series
    const ema12Series = chart.addSeries(LineSeries, {
      color: '#06b6d4',
      lineWidth: 2,
      title: 'EMA 12',
    });
    ema12SeriesRef.current = ema12Series;

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  useEffect(() => {
    if (!candlestickSeriesRef.current || !volumeSeriesRef.current) return;

    // Update candlestick data
    const candlestickData = data.map((d) => ({
      time: d.time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));
    candlestickSeriesRef.current.setData(candlestickData);

    // Update volume data with colors
    const volumeData = data.map((d) => ({
      time: d.time,
      value: d.volume,
      color: d.close >= d.open ? 'rgba(16, 185, 129, 0.5)' : 'rgba(239, 68, 68, 0.5)',
    }));
    volumeSeriesRef.current.setData(volumeData);

    // Update SMA 20
    if (sma20SeriesRef.current) {
      if (showSMA20) {
        const sma20Data = calculateSMA(data, 20);
        sma20SeriesRef.current.setData(sma20Data);
        sma20SeriesRef.current.applyOptions({ visible: true });
      } else {
        sma20SeriesRef.current.applyOptions({ visible: false });
      }
    }

    // Update SMA 50
    if (sma50SeriesRef.current) {
      if (showSMA50) {
        const sma50Data = calculateSMA(data, 50);
        sma50SeriesRef.current.setData(sma50Data);
        sma50SeriesRef.current.applyOptions({ visible: true });
      } else {
        sma50SeriesRef.current.applyOptions({ visible: false });
      }
    }

    // Update EMA 12
    if (ema12SeriesRef.current) {
      if (showEMA12) {
        const ema12Data = calculateEMA(data, 12);
        ema12SeriesRef.current.setData(ema12Data);
        ema12SeriesRef.current.applyOptions({ visible: true });
      } else {
        ema12SeriesRef.current.applyOptions({ visible: false });
      }
    }

    // Fit content
    if (chartRef.current) {
      chartRef.current.timeScale().fitContent();
    }
  }, [data, showSMA20, showSMA50, showEMA12]);

  return (
    <div className="relative h-full w-full">
      <div className="absolute left-4 top-4 z-10 rounded-lg bg-gray-900/80 px-3 py-2 backdrop-blur-sm">
        <span className="text-lg font-bold text-white">{symbol}</span>
      </div>
      <div ref={chartContainerRef} className="h-full w-full" />
    </div>
  );
}
