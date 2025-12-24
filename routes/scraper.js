const scrape6ixiceProduct = require("../controllers/scrape6ixiceProduct");



const router = require("express").Router();

router.post("/scrappedProductData", scrape6ixiceProduct);

module.exports = router;
