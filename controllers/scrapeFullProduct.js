const puppeteer = require("puppeteer");
const scrapeColorVariant = require("./scrapeColorVariant");

async function scrapeFullProduct(productUrl) {
  const handle = productUrl.split("/products/")[1];

  const whiteGold = await scrapeColorVariant(handle, "White Gold");
  const yellowGold = await scrapeColorVariant(handle, "Yellow Gold");

  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-blink-features=AutomationControlled",
    ],
  });

  const page = await browser.newPage();

  /* ---------- RATINGS ---------- */
  await page.goto(productUrl, {
    waitUntil: "domcontentloaded",
    timeout: 99999999,
  });

  const ratings = await page.evaluate(() => {
    const ratingText = document.querySelector(".okeReviews-a11yText")?.innerText;
    const reviewText = document.querySelector(
      ".okeReviews-reviewsSummary-ratingCount span[aria-hidden='true']"
    )?.innerText;

    return {
      average: ratingText
        ? Number(ratingText.match(/Rated ([\d.]+)/)?.[1])
        : 0,
      reviewCount: reviewText
        ? Number(reviewText.match(/\d+/)?.[0])
        : 0,
    };
  });

  /* ---------- JSON DATA ---------- */
  await page.goto(`${productUrl}.js`, { waitUntil: "networkidle2" });

  const rawData = await page.evaluate(() =>
    JSON.parse(document.body.innerText)
  );

  await browser.close();

  return {
    productName: rawData.title,
    productHandleGroup: rawData.handle.replace(/-\d+$/, ""),
    productImages: rawData.images,
    productDetails: {
      descriptionHtml: rawData.body_html,
      tags: rawData.tags,
      vendor: rawData.vendor,
      productType: rawData.product_type,
      shippingInfo: "Ships within 48 working hours",
    },
    ratings,
    variants: [whiteGold, yellowGold],
  };
}

module.exports = scrapeFullProduct;
