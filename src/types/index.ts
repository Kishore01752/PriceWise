export interface StoreOffer {
  website: 'Amazon' | 'Flipkart' | string;
  price: string;
  numericPrice: number;
  url: string;
}

export interface Product {
  id: string;
  name: string;
  image: string;
  offers: StoreOffer[];
  timestamp: number;
  bestPrice: string;
}

export interface ComparisonResult {
  name: string;
  image: string;
  offers: StoreOffer[];
}
