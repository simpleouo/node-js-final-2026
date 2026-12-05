const publicController = require("../controllers/public");
const isAuth = require("../middlewares/isAuth");
const isCoach = require("../middlewares/isCoach");

const router = require("express").Router();
// M4 公開瀏覽
router.get("/coaches",publicController.getCoaches);
router.get("/coaches/:coachId",publicController.getOneCoach);
router.get("/coaches/:coachId/courses",publicController.getCoachCourses);
router.get("/courses",publicController.getCourses);

module.exports = router;