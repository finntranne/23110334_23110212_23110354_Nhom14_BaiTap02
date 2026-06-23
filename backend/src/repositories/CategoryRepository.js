const Category = require("../models/category");

class CategoryRepository {
    async findByName(name) {
        return await Category.findOne({
            name: {
                $regex: new RegExp(
                    "^" +
                    name.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&") +
                    "$",
                    "i"
                )
            }
        });
    }

    async createCategory(data) {
        return await Category.create(data);
    }
}

module.exports = new CategoryRepository();