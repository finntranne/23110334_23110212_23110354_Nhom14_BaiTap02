const mongoose = require("mongoose");

const CategorySchema = new mongoose.Schema({

    name: {
        type: String,
        required: true
    },

    slug: {
        type: String,
        unique: true
    },

});


module.exports = mongoose.models.Category || mongoose.model("Category", CategorySchema);
