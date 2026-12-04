const packageController = require("../controllers/package");

const router = require("express").Router();

router.get("/",packageController.getPackage);
router.post("/",packageController.postPackage);
router.delete("/:packageId",packageController.deletePackege);

module.exports = router;