const packageController = require("../controllers/package");
const isAuth = require("../middlewares/isAuth");//驗證 token

const router = require("express").Router();

router.get("/",packageController.getPackage);
router.post("/",packageController.postPackage);
router.delete("/:packageId",packageController.deletePackege);

// M5 
// 5-1 購買堂數方案 
router.post("/:packageId", isAuth, packageController.buyPackege);

module.exports = router;