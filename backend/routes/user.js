const userController = require("../controllers/user");

const router = require("express").Router();
const isAuth = require("../middlewares/isAuth");//驗證 token

router.get("/allUser", userController.allUser);

router.post("/signup", userController.signup);
router.post("/login", userController.login);
router.get("/profile", isAuth, userController.getProfile);
router.put("/profile", isAuth, userController.setProfile);
router.put("/password", isAuth, userController.setNewPwd);

// M5 5-2 5-3
router.get("/credit-package", isAuth, userController.userGetPackage);
router.get("/courses", isAuth, userController.userGetCourse);

module.exports = router;