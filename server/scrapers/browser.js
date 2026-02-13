import puppeteer from 'puppeteer';

let browserInstance = null;

const launchOptions = {
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-accelerated-2d-canvas',
    '--disable-gpu',
    '--disable-blink-features=AutomationControlled',
    '--window-size=1280,800',
  ],
};

export async function getBrowser() {
  try {
    if (browserInstance && browserInstance.connected) {
      return browserInstance;
    }
    if (browserInstance) {
      try {
        await browserInstance.close();
      } catch (_) {}
    }
    browserInstance = await puppeteer.launch(launchOptions);
    return browserInstance;
  } catch (error) {
    console.error('Browser launch error:', error.message);
    throw error;
  }
}

export async function newPage() {
  const browser = await getBrowser();
  const page = await browser.newPage();
  await page.setUserAgent(
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  );
  await page.setViewport({ width: 1280, height: 800 });
  await page.setExtraHTTPHeaders({ 'Accept-Language': 'en-IN,en;q=0.9' });
  return page;
}

export async function closeBrowser() {
  try {
    if (browserInstance) {
      await browserInstance.close();
      browserInstance = null;
    }
  } catch (error) {
    console.error('Browser close error:', error.message);
  }
}
