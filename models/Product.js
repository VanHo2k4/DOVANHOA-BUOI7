const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  quantity: Number,
  // other fields
});

module.exports = mongoose.model('Product', productSchema);