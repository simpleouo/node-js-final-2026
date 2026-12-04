const courseController = require("../controllers/course");
const isAuth = require("../middlewares/isAuth");
const isCoach = require("../middlewares/isCoach");

const router = require("express").Router();

router.get("/",courseController.getCourse);


module.exports = router;