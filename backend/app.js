// ＊所有啟動資料庫或是api後端伺服器都在這裡設定並啟動
const config = require("./config/index");
const express = require("express");
const cors = require("cors");
const { dataSource } = require("./db/data-source");
const appError = require("./utils/appError");
const skillRouter = require("./routes/skill");
const packageRouter = require("./routes/package");
const userRouter = require("./routes/user");
const adminCoachRouter = require("./routes/adminCoach");
const publicRouter = require("./routes/public");
const courseRouter = require("./routes/course");

const uploadRouter = require("./routes/upload");

const app = express();
// 啟用跨來源資源共用（CORS）
app.use(cors());
// 前端傳送的是 JSON 格式，必須加上這行
app.use(express.json());

// M0 healthcheck（下一步實作）
app.get("/healthcheck", async (req, res) => {
  try {
    await dataSource.query("SELECT 1");
    res.status(200).send("OK");
  } catch {
    res.status(503).send("Service Unavailable");
  }
});

// 路由掛載（後續步驟逐一加入）
app.use("/api/coaches/skill",skillRouter);

app.use("/api/credit-package",packageRouter);
app.use("/api/users",userRouter);
app.use("/api/admin/coaches",adminCoachRouter);
app.use("/api",publicRouter);
app.use("/api/courses",courseRouter);

//= 上傳圖片 =
app.use('/api/upload', uploadRouter);

// 404 錯誤
app.use((req, res, next) => {
  next(appError(404,"無此路由i "))
  // res.status(404).json({ status: "failed", message: "無此路由" });
  // {status: 'error',message: "無此路由",}
  return;
});

// 全域錯誤處理
// ＊只要程式出錯 或是呼叫 next(err)，都會直接來到這裡做處理 err -> appError(...)
app.use((err, req, res, next) => {
  const statusCode = err.status || 500; // 400, 409, 500 ...
  res.status(statusCode).json({
    status: statusCode === 500 ? "error" : "failed",
    message: err.message || "伺服器錯誤",
  });
});

// 啟動
dataSource.initialize().then(() => {
  app.listen(config.get("web.port"), () => {
    console.log(`Server running on port ${config.get("web.port")}`);
  });
}).catch((err) => {
  console.error("資料庫連線失敗", err);
  process.exit(1);
});

//=== 任務參考筆記 ===
// https://app.notion.com/p/2026-nodeJS-1-aae4b348dd1a828c8eda81a8454a8f34

// 以上筆記由 "環境準備" 開始看

// config - 一些本機 .env 設定檔的資料
// controllers - 將資料庫溝通邏輯操作寫這在，讓 router 乾淨只單純設定路由位置
// db - 跟資料庫連結設定
// entuties - 設定資料庫 table 欄位 typeorm 設定，需至 db/data-source.js 內註冊，啟動時會去跑 controller 就可以使用
// routes - API路由導向位置設定
// utils - 一些小工具
// middleware - 中介驗證層，用於驗證是否登入或是符合身份可以使用 API

// 基礎架構設定好後，大致步驟都是
// 創建 entities，資料庫 table，丟入 db/data-source.js 內
// 1. 創建 controllers 檔案
// 2. 加入自 routes 路由設定
// 3. 在掛載到 app 路徑。