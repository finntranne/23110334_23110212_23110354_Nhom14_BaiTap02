const mongoose = require("mongoose");

const CartItemSchema = new mongoose.Schema({

  cartId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Cart", required: true
  },
  courseId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Course", required: true
  },
  //  quantity: { type: Number, default: 1 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});



module.exports = mongoose.models.CartItem || mongoose.model("CartItem", CartItemSchema);
