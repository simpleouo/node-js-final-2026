const adminCoachController = require("../controllers/adminCoach");
const isAuth = require("../middlewares/isAuth");
const isCoach = require("../middlewares/isCoach");

const router = require("express").Router();

router.get("/all",adminCoachController.allCoach);

//一個小坑，像這種動態路由，如果後面有/we，的路由就會被誤認而進這裡，所以要擺在後面
// router.post("/:userId",adminCoachController.beCoach);
router.get("/", isAuth, isCoach, adminCoachController.getCoach);
router.put("/", isAuth, isCoach, adminCoachController.updateCoach);

router.get("/courses", isAuth, isCoach, adminCoachController.getCoachCourse);
router.post("/courses", isAuth, isCoach, adminCoachController.addCoachCourse);

router.get("/courses/:courseId", isAuth, isCoach, adminCoachController.getOneCoachCourse);
router.put("/courses/:courseId", isAuth, isCoach, adminCoachController.putCoachCourse);

router.post("/:userId",adminCoachController.beCoach);

// = M6 = 
router.get("/revenue", isAuth, isCoach, adminCoachController.getRevenue);

module.exports = router;