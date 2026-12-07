const courseController = require("../controllers/course");
const isAuth = require("../middlewares/isAuth");
const isCoach = require("../middlewares/isCoach");

const router = require("express").Router();
// M5 購買與報名 5-4 5-5
router.post("/:courseId", isAuth, courseController.courseBooking);
router.delete("/:courseId", isAuth, courseController.delBooking);

module.exports = router;