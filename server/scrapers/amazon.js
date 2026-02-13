import { newPage } from './browser.js';

export async function scrapeAmazon(url) {

  let page = null;

  try {

    page = await newPage();

    await page.goto(url, {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });


    // Wait for title or price
    await page.waitForSelector(
      '#productTitle, .a-price .a-offscreen, h1',
      { timeout: 15000 }
    ).catch(() => {});


    // Small delay
    await new Promise(resolve => setTimeout(resolve, 1200));


    const productData = await page.evaluate(() => {

      let name = '';
      let priceText = '';
      let numericPrice = 0;
      let image = '';


      // -------------------------
      // Product Name
      // -------------------------
      const nameSelectors = [
        '#productTitle',
        '#title',
        'h1.a-size-large',
        'h1 span',
        '[data-feature-name="title"]'
      ];

      for (const selector of nameSelectors) {

        const el = document.querySelector(selector);

        if (el && el.textContent.trim().length > 3) {

          name = el.textContent.trim();
          break;
        }
      }


      // -------------------------
      // Price extraction
      // -------------------------
      const priceSelectors = [

        '.a-price .a-offscreen',
        '#priceblock_ourprice',
        '#priceblock_dealprice',
        '#priceblock_saleprice',
        '#corePrice_feature_div .a-offscreen',
        '.a-price-whole'

      ];

      for (const selector of priceSelectors) {

        const el = document.querySelector(selector);

        if (el) {

          const raw = el.textContent.trim();

          const match = raw.replace(/[^\d]/g, '');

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


      // -------------------------
      // JSON-LD fallback
      // -------------------------
      if (numericPrice <= 0) {

        const scripts = document.querySelectorAll(
          'script[type="application/ld+json"]'
        );

        for (const script of scripts) {

          try {

            const data = JSON.parse(script.textContent);

            const product =
              Array.isArray(data)
                ? data.find(p => p['@type'] === 'Product')
                : data;

            if (product) {

              if (!name && product.name)
                name = product.name;

              if (product.offers) {

                const offer =
                  Array.isArray(product.offers)
                    ? product.offers[0]
                    : product.offers;

                if (offer.price) {

                  numericPrice =
                    parseInt(
                      String(offer.price).replace(/\D/g, '')
                    );

                  priceText =
                    `₹${numericPrice.toLocaleString('en-IN')}`;
                }
              }
            }

          } catch (_) {}
        }
      }


      // -------------------------
      // Image extraction
      // -------------------------
      const imageSelectors = [

        '#landingImage',
        '#imgBlkFront',
        '#main-image',
        '.a-dynamic-image',
        '#imgTagWrapperId img',
        '#ppd img'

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
        'Failed to extract Amazon product data'
      );
    }


    return productData;

  } catch (error) {

    console.error(
      'Amazon scraping error:',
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
