const puppeteer = require("puppeteer");
const scrapeFullProduct = require("./scrapeFullProduct");
const Product = require("../models/scraper");
const { removeSpinPopup } = require("../popupModal/removeSpinPopup");
const { createPage } = require("../scraper/createPage");

const CATEGORY_URL = process.env.CATEGORY_URL;

const scrape6ixiceProduct = async () => {
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
  });

  try {
    const page = await createPage(browser);

    await page.goto(CATEGORY_URL, {
      waitUntil: "networkidle2",
      timeout: 99999999,
    });

    let pageCount = 1;

    while (true) {
      await removeSpinPopup(page);

      console.log(`📄 Scraping page ${pageCount}`);

      const productLinks = await page.evaluate(() =>
        Array.from(document.querySelectorAll(".product-item-info a[href]")).map(
          (a) => a.href
        )
      );

      console.log(`🛍 Found ${productLinks.length} products`);

      for (const productUrl of productLinks) {
        try {
          console.log(`🔍 Scraping → ${productUrl}`);

          const productData = await scrapeFullProduct(productUrl);

          await Product.findOneAndUpdate(
            { productHandleGroup: productData.productHandleGroup },
            productData,
            { upsert: true, new: true, overwrite: true }
          );

          console.log(" Saved:", productData.productName);
        } catch (err) {
          console.error(" Product failed:", productUrl, err.message);
        }
      }

      const nextBtn = await page.$(".pagination-next");
      if (!nextBtn) {
        console.log("🏁 Category scraping completed");
        break;
      }

      const firstProductBefore = productLinks[0];

      const nextPageUrl = await page.evaluate(() => {
        const next = document.querySelector("a.pagination-next");
        return next ? next.href : null;
      });

      if (!nextPageUrl) {
        console.log("🏁 Category scraping completed");
        break;
      }

      console.log("➡ Going to next page:", nextPageUrl);

      await page.goto(nextPageUrl, {
        waitUntil: "networkidle2",
        timeout: 99999999,
      });

      pageCount++;
    }
  } catch (err) {
    console.error(" Fatal Error:", err.message);
  } finally {
    await browser.close();
  }
};

module.exports = scrape6ixiceProduct;
