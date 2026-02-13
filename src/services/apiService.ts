import { ComparisonResult } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const getAuthToken = () => localStorage.getItem('pricewise_token');
export const setAuthToken = (token: string) => localStorage.setItem('pricewise_token', token);
export const clearAuthToken = () => localStorage.removeItem('pricewise_token');

function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError && error.message === 'Failed to fetch') return true;
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    return msg.includes('failed to fetch') || msg.includes('network') || msg.includes('load failed');
  }
  return false;
}

export const compareProductPrices = async (input: string): Promise<ComparisonResult> => {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = getAuthToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const response = await fetch(`${API_BASE_URL}/compare`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ query: input }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const msg = errorData.error || `Request failed (${response.status})`;
      throw new Error(msg);
    }

    const data = await response.json();

    if (!data.offers || !Array.isArray(data.offers) || data.offers.length === 0) {
      throw new Error('No price offers found for this product. Please try a more specific name or paste a direct product link.');
    }

    return data;
  } catch (error) {
    console.error('API error:', error);
    if (isNetworkError(error)) {
      throw new Error(
        'Cannot connect to the server. Start the backend: in a new terminal run "npm run server" from the project folder and keep it open.'
      );
    }
    if (error instanceof Error) throw error;
    throw new Error('Could not find prices for this product. Please try a more specific name or paste a direct product link.');
  }
};

export const savePriceHistory = async (data: {
  name: string;
  image?: string;
  offers: { website: string; price: string; numericPrice: number; url: string }[];
  bestPrice: string;
}): Promise<{ saved: boolean }> => {
  const token = getAuthToken();
  if (!token) return { saved: false };

  const res = await fetch(`${API_BASE_URL}/price-history`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  return res.json();
};

export const getPriceHistory = async (
  productName: string
): Promise<{ history: { date: string; timestamp: number; bestPrice: string; offers: unknown[] }[] }> => {
  const token = getAuthToken();
  if (!token) return { history: [] };

  const res = await fetch(
    `${API_BASE_URL}/price-history?productName=${encodeURIComponent(productName)}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return res.json();
};

export const getTrackedProducts = async (): Promise<
  { products: { productKey: string; productName: string }[] }
> => {
  const token = getAuthToken();
  if (!token) return { products: [] };

  const res = await fetch(`${API_BASE_URL}/price-history/products`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return res.json();
};
