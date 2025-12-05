const API_BASE_URL = 'http://localhost:8000/api';

export interface StockPrice {
  ticker: string;
  price: number;
  source: string;
  timestamp: string;
  error?: string;
}

export interface HistoricalData {
  ticker: string;
  data: Array<{
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
  }>;
  source: string;
  error?: string;
}

export interface DividendData {
  ticker: string;
  dividends: Array<{
    date: string;
    amount: number;
  }>;
  source: string;
  error?: string;
}

export const StockService = {
  async getPrice(ticker: string): Promise<StockPrice> {
    try {
      const response = await fetch(`${API_BASE_URL}/price/${ticker}`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching price:', error);
      return { ticker, price: 0, source: 'error', timestamp: '', error: 'Failed to fetch price' };
    }
  },

  async getHistorical(ticker: string, days: number = 365): Promise<HistoricalData> {
    try {
      const response = await fetch(`${API_BASE_URL}/historical/${ticker}?days=${days}`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching historical data:', error);
      return { ticker, data: [], source: 'error', error: 'Failed to fetch historical data' };
    }
  },

  async getDividends(ticker: string, limit: number = 10): Promise<DividendData> {
    try {
      const response = await fetch(`${API_BASE_URL}/dividends/${ticker}?limit=${limit}`);
      if (!response.ok) throw new Error('Network response was not ok');
      return await response.json();
    } catch (error) {
      console.error('Error fetching dividends:', error);
      return { ticker, dividends: [], source: 'error', error: 'Failed to fetch dividends' };
    }
  }
};
