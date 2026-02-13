import { newPage } from './browser.js';

export async function scrapeFlipkart(url) {
  let page = null;

  try {
    // Create new browser page
    page = await newPage();

    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });

    // Wait for product title or price to appear
    await page.waitForSelector(
      'span.B_NuCI, .VU-ZEz, div.Nx9bqj, h1',
      { timeout: 15000 }
    ).catch(() => {});

    // Small delay to ensure content is rendered
    await new Promise(resolve => setTimeout(resolve, 1500));

    // Extract product information
    const productData = await page.evaluate(() => {

      let name = '';
      let priceText = '';
      let numericPrice = 0;
      let image = '';

      // -------------------------
      // 1. Try JSON-LD (Best method)
      // -------------------------
      const jsonLdScripts = document.querySelectorAll(
        'script[type="application/ld+json"]'
      );

      for (const script of jsonLdScripts) {
        try {
          const data = JSON.parse(script.textContent);

          const product =
            Array.isArray(data)
              ? data.find(item => item['@type'] === 'Product')
              : data;

          if (product) {

            if (product.name && !name) {
              name = product.name.trim();
            }

            if (product.offers) {
              const offer =
                Array.isArray(product.offers)
                  ? product.offers[0]
                  : product.offers;

              if (offer && offer.price) {
                numericPrice = parseInt(
                  String(offer.price).replace(/\D/g, '')
                );

                if (numericPrice > 0) {
                  priceText =
                    `₹${numericPrice.toLocaleString('en-IN')}`;
                }
              }
            }

            if (product.image && !image) {
              image =
                Array.isArray(product.image)
                  ? product.image[0]
                  : product.image;
            }
          }

        } catch (e) {}
      }

      // -------------------------
      // 2. Product Name fallback
      // -------------------------
      if (!name) {

        const nameSelectors = [
          'span.VU-ZEz',
          'span.B_NuCI',
          'h1.yhB1nd',
          'h1',
          '[class*="product-title"]'
        ];

        for (const selector of nameSelectors) {
          const el = document.querySelector(selector);

          if (el && el.textContent.trim().length > 2) {
            name = el.textContent.trim();
            break;
          }
        }
      }

      // -------------------------
      // 3. Price fallback
      // -------------------------
      if (numericPrice <= 0) {

        const priceSelectors = [
          'div.Nx9bqj',              // NEW Flipkart price class
          'div._30jeq3._16Jk6d',
          '._30jeq3',
          '[class*="_30jeq3"]',
          '.CxhGGd',
          '[class*="price"]'
        ];

        for (const selector of priceSelectors) {

          const el = document.querySelector(selector);

          if (el) {

            const raw = el.textContent.trim();

            const match =
              raw.replace(/[^\d]/g, '');

            if (match && parseInt(match) > 0) {

              numericPrice = parseInt(match);

              priceText =
                raw.includes('₹')
                  ? raw
                  : `₹${numericPrice.toLocaleString('en-IN')}`;

              break;
            }
          }
        }
      }

      // -------------------------
      // 4. Image fallback
      // -------------------------
      if (!image) {

        const imageSelectors = [
          'img._396cs4',
          '.CXW8mj img',
          'img[src*="flipkart"]',
          'img'
        ];

        for (const selector of imageSelectors) {

          const el = document.querySelector(selector);

          if (el) {

            const src =
              el.src ||
              el.getAttribute('data-src');

            if (src && src.startsWith('http')) {

              image = src;
              break;
            }
          }
        }
      }

      return {
        name,
        price: priceText,
        numericPrice,
        image
      };
    });

    // Validate result
    if (
      !productData.name ||
      !productData.price ||
      productData.numericPrice <= 0
    ) {
      throw new Error(
        'Failed to extract Flipkart product data'
      );
    }

    return productData;

  } catch (error) {

    console.error(
      'Flipkart scraping error:',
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
