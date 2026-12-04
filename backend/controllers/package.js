const { dataSource } = require("../db/data-source");
const appError = require("../utils/appError");
const { isValidString } = require("../utils/validUtils");

const packageController = {
  async getPackage(req, res, next) {
    const packages = await dataSource.getRepository("Package").find({
      select:{ id: true, name: true, credit_amount: true, price: true},
      order: { created_at: "ASC" }
    });
    res.json({ status: "success", data: packages });
    return;//可寫可不寫，反正後面沒有程式碼了
  },

  async postPackage(req, res, next) {
    const { name, credit_amount, price } = req.body;

    const isValidCredit = Number.isInteger(credit_amount) && credit_amount > 0;
    const isValidPrice = Number.isInteger(price) && price >= 0;

    if (!isValidString(name) || !isValidCredit || !isValidPrice) {
      // return next(appError(400, "欄位未填寫正確"));
      // = OR =
      next(appError(400, "欄位未填寫正確"));
      return;
    }

    const packageRepo = dataSource.getRepository("Package");//這裡是name: "Skill" 不是 tableName 欄位
    const existing = await packageRepo.findOneBy({ name: name.trim() });
    if (existing) {
      next(appError(409, "資料重複"));
      return;
    }
    const package = await packageRepo.save({
      name: name.trim(),
      credit_amount,
      price
    });
    res.json({ status: "success", data: package });
  },

  async deletePackege(req, res, next) {
    try {
      const { packageId } = req.params;
      const result = await dataSource.getRepository("Package").delete(packageId);
      if (result.affected === 0) {
        next(appError(400, "ID錯誤"));
        return;
      }
      res.json({ status: "success" });
    } catch (error) {
      console.error(error);
      next(error);
    }
  },
};

module.exports = packageController;