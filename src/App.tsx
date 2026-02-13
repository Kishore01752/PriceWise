import React, { useState, useEffect } from 'react';
import { compareProductPrices, savePriceHistory, getTrackedProducts } from './services/apiService';
import { Product } from './types';
import ProductCard from './components/ProductCard';
import PriceHistoryChart from './components/PriceHistoryChart';
import AuthModal from './components/AuthModal';
import { useAuth } from './context/AuthContext';

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [trackedProducts, setTrackedProducts] = useState<{ productKey: string; productName: string }[]>([]);
  const [selectedHistoryProduct, setSelectedHistoryProduct] = useState<string | null>(null);
  const { user, logout } = useAuth();

  useEffect(() => {
    const saved = localStorage.getItem('pricewise_v2_data');
    if (saved) setProducts(JSON.parse(saved));
  }, []);

  useEffect(() => {
    if (!user) {
      setTrackedProducts([]);
      setSelectedHistoryProduct(null);
      return;
    }
    getTrackedProducts()
      .then((res) => {
        const list = res.products || [];
        setTrackedProducts(list);
        if (list.length > 0) setSelectedHistoryProduct(list[0].productName);
      })
      .catch(() => setTrackedProducts([]));
  }, [user]);

  const saveProducts = (newProducts: Product[]) => {
    setProducts(newProducts);
    localStorage.setItem('pricewise_v2_data', JSON.stringify(newProducts));
  };

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await compareProductPrices(query);
      if (!data.offers || data.offers.length === 0) {
        throw new Error('No price offers found for this product. Please try a more specific name or paste a direct product link.');
      }

      const bestOffer = data.offers.reduce((prev, curr) =>
        prev.numericPrice < curr.numericPrice ? prev : curr
      );

      const newProduct: Product = {
        id: Math.random().toString(36).substr(2, 9),
        name: data.name,
        image: data.image,
        offers: data.offers,
        timestamp: Date.now(),
        bestPrice: bestOffer.price,
      };

      const updated = [newProduct, ...products.filter((p) => p.name !== newProduct.name)].slice(0, 12);
      saveProducts(updated);
      setSelectedProduct(newProduct);
      setQuery('');
      setSuccessMsg(`Found ${newProduct.offers.length} price${newProduct.offers.length > 1 ? 's' : ''} — Best: ${bestOffer.price}`);
      setTimeout(() => setSuccessMsg(null), 3000);

      savePriceHistory({
        name: newProduct.name,
        image: newProduct.image,
        offers: newProduct.offers,
        bestPrice: bestOffer.price,
      })
        .then(() => user && getTrackedProducts().then((r) => setTrackedProducts(r.products || [])))
        .catch(() => {});
    } catch (err) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : 'Could not find prices for this product. Please try a more specific name or paste a direct product link.';
      setError(errorMessage);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const getStoreStyles = (store: string) => {
    const s = store.toLowerCase();
    if (s.includes('amazon'))
      return { bg: 'bg-[#131921]', text: 'text-white', accent: 'text-[#FF9900]', hover: 'hover:bg-[#232f3e]', logo: 'fa-brands fa-amazon' };
    if (s.includes('flipkart'))
      return { bg: 'bg-[#2874f0]', text: 'text-white', accent: 'text-[#ffe11b]', hover: 'hover:bg-[#1259d3]', logo: 'fa-solid fa-bolt' };
    return { bg: 'bg-slate-800', text: 'text-white', accent: 'text-indigo-400', hover: 'hover:bg-slate-700', logo: 'fa-solid fa-shop' };
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#fdfdfd]">
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <i className="fa-solid fa-magnifying-glass-chart text-white text-sm"></i>
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tighter">
              PriceWise
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-green-50 rounded-full border border-green-100">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
              <span className="text-[10px] font-bold text-green-700 uppercase tracking-widest">Real-time Search</span>
            </div>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 hidden sm:inline">{user.email}</span>
                <button
                  onClick={logout}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center gap-2 transition"
              >
                <i className="fa-solid fa-user"></i> Log in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-6xl mx-auto px-4 py-10 w-full">
        <section className="mb-16 text-center">
          <h2 className="text-4xl sm:text-6xl font-black text-slate-900 mb-6 tracking-tight leading-[1.1]">
            Save more on every <br />
            <span className="text-indigo-600 underline decoration-indigo-200 underline-offset-8">purchase.</span>
          </h2>
          <p className="text-slate-500 text-lg mb-10 max-w-2xl mx-auto">
            Compare prices across Amazon and Flipkart instantly. Enter a product name or paste a direct link.
          </p>

          <form onSubmit={handleCompare} className="relative max-w-2xl mx-auto">
            <div
              className={`relative flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-2xl shadow-2xl border transition-all duration-300 ${
                inputFocused ? 'border-indigo-300 shadow-indigo-100/50 ring-2 ring-indigo-100' : 'border-slate-100'
              } ${error ? 'animate-shake' : ''}`}
            >
              <div className="flex-grow flex items-center px-4 py-2">
                <i className={`fa-solid fa-link mr-4 text-xl transition-colors ${inputFocused ? 'text-indigo-500' : 'text-indigo-400'}`}></i>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => setInputFocused(true)}
                  onBlur={() => setInputFocused(false)}
                  placeholder="Paste product link or type name..."
                  className="w-full bg-transparent border-none focus:outline-none text-slate-800 font-medium text-lg placeholder:text-slate-300"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="bg-indigo-600 hover:bg-indigo-700 hover:scale-[1.02] active:scale-[0.98] disabled:bg-slate-200 disabled:hover:scale-100 disabled:cursor-not-allowed text-white font-black py-4 px-10 rounded-xl transition-all shadow-lg shadow-indigo-100 flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <i className="fa-solid fa-spinner animate-spin"></i>
                    <span className="animate-pulse-soft">Analyzing</span>
                  </>
                ) : (
                  <>Track Price <i className="fa-solid fa-arrow-right text-xs opacity-80"></i></>
                )}
              </button>
            </div>
            {isLoading && (
              <div className="mt-4 flex items-center justify-center gap-2 text-slate-500 text-sm">
                <span className="flex gap-1">
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </span>
                <span>Checking Amazon & Flipkart...</span>
              </div>
            )}
            {successMsg && (
              <p className="mt-4 text-green-600 text-sm font-semibold animate-slide-in flex items-center gap-2 justify-center">
                <i className="fa-solid fa-circle-check"></i> {successMsg}
              </p>
            )}
            {error && <p className="text-red-500 text-sm mt-4 font-bold italic flex items-center gap-2 justify-center"><i className="fa-solid fa-triangle-exclamation"></i> {error}</p>}
          </form>
          <p className="mt-3 text-slate-400 text-xs">Try: <span className="font-medium text-slate-500">demo</span> or paste a product link</p>
        </section>

        {selectedProduct && (
          <div className="mb-16 animate-fade-in-up opacity-0">
            <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-100/50 border border-slate-100 overflow-hidden">
              <div className="flex flex-col lg:flex-row">
                <div className="lg:w-2/5 p-10 bg-slate-50/50 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-slate-100">
                  <div className="relative w-full aspect-square bg-white rounded-3xl shadow-sm border border-slate-100 p-8 flex items-center justify-center">
                    <img
                      src={selectedProduct.image}
                      alt={selectedProduct.name}
                      className="max-w-full max-h-full object-contain drop-shadow-2xl"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://placehold.co/800x800/white/6366f1?text=No+Image';
                      }}
                    />
                  </div>
                  <h3 className="mt-8 text-xl font-black text-slate-900 text-center leading-tight">
                    {selectedProduct.name}
                  </h3>
                  <button
                    onClick={() => setSelectedProduct(null)}
                    className="mt-4 text-xs font-bold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 px-4 py-2 rounded-lg uppercase tracking-widest transition-all flex items-center gap-2"
                  >
                    <i className="fa-solid fa-rotate-left"></i> New Search
                  </button>
                </div>

                <div className="lg:w-3/5 p-10 flex flex-col justify-center">
                  <div className="mb-8">
                    <h4 className="text-xs font-black text-indigo-500 uppercase tracking-[0.2em] mb-2">
                      Live Availability
                    </h4>
                    <p className="text-slate-500 text-sm">
                      Prices extracted in real-time. Select a store to continue purchase.
                    </p>
                  </div>

                  <div className="grid gap-6">
                    {selectedProduct.offers.map((offer, idx) => {
                      const styles = getStoreStyles(offer.website);
                      const isBest = offer.price === selectedProduct.bestPrice;

                      return (
                        <div
                          key={idx}
                          className={`group relative flex flex-col sm:flex-row items-center gap-6 p-6 rounded-3xl border-2 transition-all duration-300 hover:shadow-xl hover:scale-[1.01] ${
                            isBest ? 'border-green-400 bg-green-50/30' : 'border-slate-100 bg-white hover:border-slate-200'
                          }`}
                        >
                          <div className={`${styles.bg} w-16 h-16 rounded-2xl flex items-center justify-center text-2xl shadow-lg`}>
                            <i className={`${styles.logo} ${styles.text}`}></i>
                          </div>
                          <div className="flex-grow text-center sm:text-left">
                            <h5 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                              {offer.website}
                            </h5>
                            <div className="text-3xl font-black text-slate-900 tracking-tighter">{offer.price}</div>
                          </div>
                          <a
                            href={
                              offer.url && offer.url.startsWith('http')
                                ? offer.url
                                : offer.website.toLowerCase().includes('amazon')
                                ? `https://www.amazon.in/s?k=${encodeURIComponent(selectedProduct.name)}`
                                : `https://www.flipkart.com/search?q=${encodeURIComponent(selectedProduct.name)}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`${styles.bg} ${styles.hover} ${styles.text} px-8 py-4 rounded-xl font-black text-sm transition-all shadow-md hover:scale-105 active:scale-95 flex items-center gap-2`}
                          >
                            Go to Store
                            <i className="fa-solid fa-arrow-right text-[10px]"></i>
                          </a>
                          {isBest && (
                            <div className="absolute -top-3 -right-3 bg-green-500 text-white px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest shadow-lg">
                              Best Value
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <PriceHistoryChart productName={selectedProduct.name} isLoggedIn={!!user} />
                  {!user && (
                    <div className="mt-6 p-4 bg-amber-50 border border-amber-100 rounded-xl">
                      <p className="text-sm text-amber-800">
                        <i className="fa-solid fa-chart-line mr-2"></i>
                        <strong>Log in</strong> to save and view past prices for this product.
                      </p>
                      <button
                        onClick={() => setAuthModalOpen(true)}
                        className="mt-2 text-indigo-600 font-bold text-sm hover:underline"
                      >
                        Sign up free →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <AuthModal isOpen={authModalOpen} onClose={() => setAuthModalOpen(false)} />

        {user && trackedProducts.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                <i className="fa-solid fa-chart-line mr-2 text-indigo-500"></i>
                My Price History
              </h3>
              <select
                value={selectedHistoryProduct || ''}
                onChange={(e) => setSelectedHistoryProduct(e.target.value)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 font-medium text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-300 outline-none"
              >
                {trackedProducts.map((p) => (
                  <option key={p.productKey} value={p.productName}>
                    {p.productName}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 p-8">
              {selectedHistoryProduct && (
                <PriceHistoryChart productName={selectedHistoryProduct} isLoggedIn={!!user} />
              )}
            </div>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Recent Tracks</h3>
              <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[10px] font-bold">
                {products.length} Items
              </span>
            </div>
            {products.length > 0 && (
              <button
                onClick={() => saveProducts([])}
                className="text-[10px] font-black text-slate-300 hover:text-red-500 uppercase tracking-widest transition-colors"
              >
                Clear History
              </button>
            )}
          </div>

          {products.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-[2rem] border border-slate-100 shadow-sm hover:border-slate-200 transition-colors">
              <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                <i className="fa-solid fa-clock-rotate-left text-3xl"></i>
              </div>
              <h4 className="text-slate-800 font-bold text-lg">No history yet</h4>
              <p className="text-slate-400 text-sm max-w-xs mx-auto">
                Track your first product to see history and price comparisons here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {products.map((product, i) => (
                <div key={product.id} className="opacity-0 animate-fade-in-up" style={{ animationDelay: `${i * 60}ms` }}>
                  <ProductCard product={product} onClick={setSelectedProduct} />
                </div>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="bg-white border-t border-slate-100 py-16 mt-20">
        <div className="max-w-6xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-2 mb-6">
            <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center">
              <i className="fa-solid fa-code-compare text-slate-400 text-xs"></i>
            </div>
            <span className="font-black text-slate-900 tracking-tighter">PriceWise</span>
          </div>
          <p className="text-xs text-slate-400 font-medium max-w-lg mx-auto leading-relaxed">
            Real-time price comparison tool. Product images and prices are fetched directly from official store
            listings using web scraping. We do not store or host product assets.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
