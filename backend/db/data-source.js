// db/data-source.js
const { DataSource } = require("typeorm");
const config = require("../config/index");

// entities 中，資料庫表設定好後，需要來這加上
const User = require("../entities/User");
const Skill = require("../entities/Skill");
const Coach = require("../entities/Coach");
const Package = require("../entities/Package");
const CoachSkill = require("../entities/CoachSkill");
const Course = require("../entities/Course");
const Purchase = require("../entities/Purchase");
const CourseBooking = require("../entities/CourseBooking");

const dataSource = new DataSource({
  type: "postgres",
  host: config.get("db.host"),
  port: Number(config.get("db.port")),
  username: config.get("db.username"),
  password: config.get("db.password"),
  database: config.get("db.database"),
  synchronize: config.get("db.synchronize"),
  // ＊ synchronize: true 會讓 TypeORM 啟動時自動建表，不用手動寫 CREATE TABLE。
  // 開發初期方便，但當產品上線、資料庫裡已經有使用者資料的時候，
  // 就應該改成 synchronize: false，改用 Migration 來管理結構變更，避免意外遺失資料。
  ssl: config.get("db.ssl"),
  entities: [
    User,
    Skill,
    Coach,
    Package,
    CoachSkill,
    Course,
    Purchase,
    CourseBooking
    // require("../entities/User"),
    // require("../entities/Skill"),
    // ... 把 8 個 Entity 都 require 進來
    // 這裡加上 entities 的檔案，就會建表，api 就可以使用了。
  ],
});

module.exports = { dataSource };