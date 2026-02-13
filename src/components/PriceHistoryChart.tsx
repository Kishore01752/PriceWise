import React, { useEffect, useState } from 'react';
import { getPriceHistory } from '../services/apiService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface PriceHistoryChartProps {
  productName: string;
  isLoggedIn: boolean;
}

export default function PriceHistoryChart({ productName, isLoggedIn }: PriceHistoryChartProps) {
  const [history, setHistory] = useState<{ date: string; price: number }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn || !productName) return;
    setLoading(true);
    getPriceHistory(productName)
      .then((res) => {
        const data = (res.history || [])
          .map((h) => {
            let price = 0;
            if (typeof h.bestPrice === 'number') price = h.bestPrice;
            else if (typeof h.bestPrice === 'string') price = parseInt(h.bestPrice.replace(/\D/g, '')) || 0;
            return { date: h.date, price };
          })
          .filter((d) => d.price > 0)
          .reverse();
        setHistory(data);
      })
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, [productName, isLoggedIn]);

  if (!isLoggedIn) return null;
  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400">
        <i className="fa-solid fa-spinner animate-spin text-2xl mb-2"></i>
        <p className="text-sm font-medium">Loading price history...</p>
      </div>
    );
  }
  if (history.length === 0) {
    return (
      <div className="py-12 text-center text-slate-400">
        <i className="fa-solid fa-chart-line text-2xl mb-2 opacity-50"></i>
        <p className="text-sm font-medium">No price history yet. Track this product again to build history.</p>
      </div>
    );
  }

  return (
    <div className="mt-8 p-6 bg-slate-50/50 rounded-2xl border border-slate-100">
      <h4 className="text-xs font-black text-indigo-500 uppercase tracking-[0.2em] mb-2">
        Price History
      </h4>
      <p className="text-slate-500 text-sm mb-4">
        Past prices for this product (logged-in users only)
      </p>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} tickFormatter={(v) => `₹${v}`} />
            <Tooltip formatter={(v: number) => [`₹${v?.toLocaleString()}`, 'Best Price']} />
            <Line
              type="monotone"
              dataKey="price"
              stroke="#4f46e5"
              strokeWidth={2}
              dot={{ r: 4, fill: '#4f46e5' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
