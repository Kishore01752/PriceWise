import { scrapeAmazon } from '../scrapers/amazon.js';
import { scrapeFlipkart } from '../scrapers/flipkart.js';
import { searchProduct, getFirstAmazonProductUrl } from '../scrapers/search.js';

function amazonSearchQuery(productName) {
  const s = (productName || '').trim();
  const beforeComma = s.split(',')[0].trim();
  return (beforeComma.length > 10 ? beforeComma : s).slice(0, 60);
}

function extractSearchFromUrl(url) {
  try {
    const u = new URL(url);
    const path = (u.pathname || '').split('?')[0];
    const match = path.match(/\/([^/]+)(?:\/p\/|\/dp\/|$)/) || path.match(/\/([^/]+)/);
    if (match && match[1] && !/^(p|dp|itm|gp)$/i.test(match[1])) {
      const name = decodeURIComponent(match[1].replace(/-/g, ' ')).trim();
      return name.length > 80 ? name.slice(0, 80) : name;
    }
  } catch (_) {}
  return null;
}

function sanitizeProductName(str) {
  if (!str || typeof str !== 'string') return 'Product';
  let s = str.trim();
  if (s.startsWith('http')) {
    const extracted = extractSearchFromUrl(s);
    if (extracted) return extracted;
    s = s.split('?')[0].replace(/^https?:\/\/[^/]+/, '').replace(/[/\-_]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  s = s.replace(/[/\-_]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > 80 ? s.slice(0, 80) + '…' : s || 'Product';
}

export const compareHandler = async (req, res) => {
  const query = req.body?.query;

  if (!query || typeof query !== 'string' || !query.trim()) {
    return res.status(400).json({ error: 'Query is required' });
  }

  // Demo/Test mode - use when scraping fails or to verify the app works
  const demoKeywords = ['test', 'demo', 'sample', 'example'];
  if (demoKeywords.includes(query.trim().toLowerCase())) {
    return res.json({
      name: 'Sample Product (Demo)',
      image: 'https://placehold.co/800x800/f8fafc/6366f1?text=Demo',
      offers: [
        { website: 'Amazon', price: '₹12,999', numericPrice: 12999, url: 'https://www.amazon.in' },
        { website: 'Flipkart', price: '₹11,499', numericPrice: 11499, url: 'https://www.flipkart.com' },
      ],
    });
  }

  const isUrl = query.startsWith('http');
  let offers = [];
  let productName = '';
  let productImage = '';

  try {
    if (isUrl) {
      if (query.includes('amazon.in') || query.includes('amazon.com')) {
        try {
          const result = await scrapeAmazon(query);
          if (result) {
            productName = result.name;
            productImage = result.image;
            offers.push({
              website: 'Amazon',
              price: result.price,
              numericPrice: result.numericPrice,
              url: query,
            });
          }
        } catch (err) {
          console.error('Amazon scrape error:', err.message);
        }
        if (!offers.some((o) => o.website === 'Amazon')) {
          offers.push({ website: 'Amazon', price: 'Check store →', numericPrice: 99999, url: query });
        }
        if (!productName) productName = extractSearchFromUrl(query);
        if (productName) {
          try {
            const flipkartResult = await searchProduct(productName, 'flipkart');
            if (flipkartResult) {
              const url =
                flipkartResult.url && flipkartResult.url.startsWith('http')
                  ? flipkartResult.url
                  : `https://www.flipkart.com/search?q=${encodeURIComponent(productName)}`;
              offers.push({
                website: 'Flipkart',
                price: flipkartResult.price,
                numericPrice: flipkartResult.numericPrice,
                url,
              });
            }
          } catch (err) {
            console.error('Flipkart search error:', err.message);
          }
          if (!offers.some((o) => o.website === 'Flipkart')) {
            offers.push({
              website: 'Flipkart',
              price: 'Check store →',
              numericPrice: 99999,
              url: `https://www.flipkart.com/search?q=${encodeURIComponent(productName)}`,
            });
          }
        }
      } else if (query.includes('flipkart.com') || query.includes('dl.flipkart.com')) {
        try {
          const result = await scrapeFlipkart(query);
          if (result) {
            productName = result.name;
            productImage = result.image;
            offers.push({
              website: 'Flipkart',
              price: result.price,
              numericPrice: result.numericPrice,
              url: query,
            });
          }
        } catch (err) {
          console.error('Flipkart scrape error:', err.message);
        }
        if (!offers.some((o) => o.website === 'Flipkart')) {
          offers.push({ website: 'Flipkart', price: 'Check store →', numericPrice: 99999, url: query });
        }
        if (!productName) productName = extractSearchFromUrl(query);
        if (productName) {
          let amazonAdded = false;
          const amQuery = amazonSearchQuery(productName);
          try {
            const amazonResult = await searchProduct(amQuery, 'amazon');
            if (amazonResult && amazonResult.numericPrice > 0) {
              const url =
                amazonResult.url && amazonResult.url.startsWith('http')
                  ? amazonResult.url
                  : `https://www.amazon.in/s?k=${encodeURIComponent(amQuery)}`;
              offers.push({
                website: 'Amazon',
                price: amazonResult.price,
                numericPrice: amazonResult.numericPrice,
                url,
              });
              amazonAdded = true;
            }
          } catch (err) {
            console.error('Amazon search error:', err.message);
          }
          if (!amazonAdded) {
            try {
              const productUrl = await getFirstAmazonProductUrl(amQuery);
              if (productUrl) {
                const scraped = await scrapeAmazon(productUrl);
                if (scraped && scraped.numericPrice > 0) {
                  offers.push({
                    website: 'Amazon',
                    price: scraped.price,
                    numericPrice: scraped.numericPrice,
                    url: productUrl,
                  });
                  amazonAdded = true;
                }
              }
            } catch (err) {
              console.error('Amazon fallback scrape error:', err.message);
            }
          }
          if (!amazonAdded) {
            offers.push({
              website: 'Amazon',
              price: 'Check store →',
              numericPrice: 99999,
              url: `https://www.amazon.in/s?k=${encodeURIComponent(amQuery)}`,
            });
          }
        }
      }
    } else {
      const [amazonResult, flipkartResult] = await Promise.allSettled([
        searchProduct(query, 'amazon'),
        searchProduct(query, 'flipkart'),
      ]);

      if (amazonResult.status === 'fulfilled' && amazonResult.value) {
        const result = amazonResult.value;
        if (!productName) productName = result.name;
        if (!productImage) productImage = result.image;
        const amazonUrl =
          result.url && result.url.startsWith('http')
            ? result.url
            : `https://www.amazon.in/s?k=${encodeURIComponent(result.name || query)}`;
        offers.push({
          website: 'Amazon',
          price: result.price,
          numericPrice: result.numericPrice,
          url: amazonUrl,
        });
      } else if (amazonResult.status === 'rejected') {
        console.error('Amazon search error:', amazonResult.reason?.message);
      }

      if (flipkartResult.status === 'fulfilled' && flipkartResult.value) {
        const result = flipkartResult.value;
        if (!productName) productName = result.name;
        if (!productImage) productImage = result.image;
        const flipkartUrl =
          result.url && result.url.startsWith('http')
            ? result.url
            : `https://www.flipkart.com/search?q=${encodeURIComponent(result.name || query)}`;
        offers.push({
          website: 'Flipkart',
          price: result.price,
          numericPrice: result.numericPrice,
          url: flipkartUrl,
        });
      } else if (flipkartResult.status === 'rejected') {
        console.error('Flipkart search error:', flipkartResult.reason?.message);
      }
    }

    if (offers.length === 0) {
      const searchTerm = sanitizeProductName(query);
      return res.json({
        name: searchTerm.length > 50 ? `${searchTerm} – Compare` : `${searchTerm} – Compare on both stores`,
        image: 'https://placehold.co/800x800/f8fafc/6366f1?text=Check+Stores',
        offers: [
          { website: 'Amazon', price: 'Check store →', numericPrice: 99999, url: 'https://www.amazon.in/s?k=' + encodeURIComponent(searchTerm) },
          { website: 'Flipkart', price: 'Check store →', numericPrice: 99999, url: 'https://www.flipkart.com/search?q=' + encodeURIComponent(searchTerm) },
        ],
      });
    }

    return res.json({
      name: sanitizeProductName(productName) || 'Product',
      image: productImage || 'https://placehold.co/800x800/f8fafc/6366f1?text=Product',
      offers,
    });
  } catch (error) {
    console.error('Error in /api/compare:', error?.message || error);
    const searchTerm = sanitizeProductName(query);
    return res.json({
      name: searchTerm.length > 50 ? `${searchTerm} – Search` : `${searchTerm} – Search on stores`,
      image: 'https://placehold.co/800x800/f8fafc/6366f1?text=Check+Stores',
      offers: [
        { website: 'Amazon', price: 'Check store →', numericPrice: 99999, url: 'https://www.amazon.in/s?k=' + encodeURIComponent(searchTerm) },
        { website: 'Flipkart', price: 'Check store →', numericPrice: 99999, url: 'https://www.flipkart.com/search?q=' + encodeURIComponent(searchTerm) },
      ],
    });
  }
};
