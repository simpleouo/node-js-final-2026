const courseController = require("../controllers/course");
const isAuth = require("../middlewares/isAuth");
const isCoach = require("../middlewares/isCoach");

const router = require("express").Router();
// M5 購買與報名
router.post("/:courseId",courseController.courseBooking);


module.exports = router;