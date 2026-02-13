import { newPage } from './browser.js';

/** Get first product URL from Amazon search (for fallback scrape) */
export async function getFirstAmazonProductUrl(query) {
  let page = null;
  try {
    page = await newPage();
    const searchUrl = `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;
    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('[data-component-type="s-search-result"], .s-result-item', { timeout: 15000 }).catch(() => {});

    const url = await page.evaluate(() => {
      const links = document.querySelectorAll('a[href*="/dp/"], a[href*="/gp/product/"]');
      for (const a of links) {
        let href = (a.getAttribute('href') || '').trim();
        if (!href) continue;
        if (href.includes('/ref=')) href = href.split('/ref=')[0];
        if (href.startsWith('http')) return href;
        return 'https://www.amazon.in' + (href.startsWith('/') ? href : '/' + href);
      }
      return null;
    });
    return url;
  } catch (err) {
    console.error('getFirstAmazonProductUrl error:', err.message);
    return null;
  } finally {
    if (page) try { await page.close(); } catch (_) {}
  }
}

export async function searchProduct(query, store) {

  let page = null;

  try {

    page = await newPage();

    let searchUrl = '';

    if (store === 'amazon') {

      searchUrl =
        `https://www.amazon.in/s?k=${encodeURIComponent(query)}`;

    } else if (store === 'flipkart') {

      searchUrl =
        `https://www.flipkart.com/search?q=${encodeURIComponent(query)}`;

    } else {

      throw new Error('Invalid store name');
    }


    await page.goto(searchUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });


    // Wait for results - broader selectors
    await page.waitForSelector(
      '[data-component-type="s-search-result"], [data-id], .s-result-item, .tUxRFH',
      { timeout: 20000 }
    ).catch(() => {});

    // Delay for dynamic price/content (Amazon in particular)
    await new Promise(resolve => setTimeout(resolve, store === 'amazon' ? 2000 : 1200));


    const productData = await page.evaluate((storeName) => {


      // ========================
      // AMAZON SEARCH
      // ========================
      if (storeName === 'amazon') {

        const results =
          document.querySelectorAll(
            '[data-component-type="s-search-result"], .s-result-item'
          );

        const priceSelectors = [
          '.a-price .a-offscreen',
          '.a-price-whole',
          '.a-price .a-price-whole',
          '[data-a-color="price"]',
          '.a-price .aok-offscreen',
          '.a-price-range .a-offscreen'
        ];

        for (const result of results) {
          const nameEl =
            result.querySelector('h2 span, h2 a span, .s-title-instructions-style span');
          const name = nameEl ? nameEl.textContent.trim() : '';
          if (!name) continue;

          let priceText = '';
          let numericPrice = 0;
          for (const sel of priceSelectors) {
            const priceEl = result.querySelector(sel);
            if (priceEl) {
              const raw = priceEl.textContent.trim();
              const match = raw.replace(/[^\d]/g, '');
              if (match && parseInt(match) > 0) {
                numericPrice = parseInt(match);
                priceText = raw.includes('₹') ? raw : '₹' + numericPrice.toLocaleString('en-IN');
                break;
              }
            }
          }

          const linkEl = result.querySelector('h2 a, a.a-link-normal[href*="/dp/"]');
          let url = '';
          if (linkEl) {
            let href = (linkEl.getAttribute('href') || '').trim();
            if (href && !href.startsWith('javascript:') && (href.includes('/dp/') || href.includes('/gp/product/'))) {
              if (href.startsWith('http')) url = href;
              else if (href.startsWith('//')) url = 'https:' + href;
              else url = 'https://www.amazon.in' + (href.startsWith('/') ? href : '/' + href);
              if (url.includes('/ref=')) url = url.split('/ref=')[0];
            }
          }
          if (!url) url = 'https://www.amazon.in/s?k=' + encodeURIComponent(name);

          const imgEl = result.querySelector('img');
          const image = imgEl ? imgEl.src : '';

          if (numericPrice > 0) {
            if (!priceText) priceText = '₹' + numericPrice.toLocaleString('en-IN');
            return { name, price: priceText, numericPrice, url, image, store: 'amazon' };
          }
        }
        return null;
      }



      // ========================
      // FLIPKART SEARCH
      // ========================
      else {

        const result =
          document.querySelector(
            '[data-id], .tUxRFH, ._1AtVbE, [class*="_1AtVbE"]'
          );

        if (!result) return null;


        // Name - multiple selectors
        const nameEl =
          result.querySelector(
            '.KzDlHZ, ._4rR01T, .s1Q9rs, a[title], [class*="_4rR01T"]'
          );
        let name = '';

        if (nameEl) {
          name =
            nameEl.getAttribute('title') ||
            nameEl.textContent.trim() || '';
        }


        // Price - multiple selectors
        let priceText = '';
        let numericPrice = 0;

        const priceSelectors = [
          'div.Nx9bqj',
          '._30jeq3',
          '._1_WHN1',
          '[class*="_30jeq3"]'
        ];

        for (const sel of priceSelectors) {
          const priceEl = result.querySelector(sel);
          if (priceEl) {
            priceText = priceEl.textContent.trim();
            const match = priceText.replace(/[^\d]/g, '');
            if (match && parseInt(match) > 0) {
              numericPrice = parseInt(match);
              if (!priceText.includes('₹')) priceText = '₹' + numericPrice.toLocaleString('en-IN');
              break;
            }
          }
        }


        // URL - ensure valid absolute URL
        const linkEl = result.querySelector('a[href*="/p/"]');
        let url = '';

        if (linkEl) {
          let href = (linkEl.getAttribute('href') || '').trim();
          if (href && !href.startsWith('javascript:')) {
            if (href.startsWith('http://') || href.startsWith('https://')) {
              url = href;
            } else if (href.startsWith('//')) {
              url = 'https:' + href;
            } else {
              url = 'https://www.flipkart.com' + (href.startsWith('/') ? href : '/' + href);
            }
          }
        }
        if (!url) url = 'https://www.flipkart.com/search?q=' + encodeURIComponent(name);


        // Image
        const imgEl =
          result.querySelector('img');

        const image =
          imgEl ? imgEl.src : '';


        if (!name || numericPrice <= 0)
          return null;

        if (!priceText && numericPrice > 0) priceText = '₹' + numericPrice.toLocaleString('en-IN');

        return {
          name,
          price: priceText,
          numericPrice,
          url,
          image,
          store: 'flipkart'
        };
      }


    }, store);



    if (!productData) {

      throw new Error(
        `No product found for "${query}" on ${store}`
      );
    }


    return productData;


  } catch (error) {

    console.error(
      `${store} search error:`,
      error.message
    );

    throw error;

  } finally {

    if (page) {

      try {
        await page.close();
      } catch (_) {}
    }
  }
}
