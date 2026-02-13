import React, { useState } from 'react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onClick?: (product: Product) => void;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, onClick }) => {
  const [imgSrc, setImgSrc] = useState(product.image);

  const handleImageError = () => {
    setImgSrc(`https://placehold.co/400x400/f1f5f9/94a3b8?text=${encodeURIComponent(product.name.split(' ').slice(0,3).join(' '))}`);
  };

  return (
    <div 
      className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-xl hover:border-indigo-100 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer flex flex-col h-full group"
      onClick={() => onClick?.(product)}
    >
      <div className="relative aspect-square overflow-hidden bg-white p-6">
        <img 
          src={imgSrc} 
          alt={product.name} 
          onError={handleImageError}
          className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
        />
        <div className="absolute top-3 right-3">
          <span className="bg-slate-900/10 backdrop-blur-sm text-slate-900 px-2 py-1 rounded-full text-[10px] font-bold border border-slate-200">
            {product.offers.length} Store{product.offers.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>
      <div className="p-5 flex flex-col flex-grow border-t border-slate-50">
        <h3 className="text-sm font-bold text-slate-800 line-clamp-2 mb-3 min-h-[2.5rem] leading-snug">
          {product.name}
        </h3>
        <div className="mt-auto flex items-end justify-between">
          <div className="flex flex-col">
            <span className="text-[9px] text-slate-400 uppercase font-black tracking-widest mb-0.5">Best Offer</span>
            <span className="text-xl font-black text-indigo-600 tracking-tight">
              {product.bestPrice}
            </span>
          </div>
          <div className="w-8 h-8 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
            <i className="fa-solid fa-chevron-right text-xs"></i>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
