const mongoose = require("mongoose");

const Schema = mongoose.Schema;
let Test = new Schema({
  _id: Object,
  name: String,
  author: String,
  subject: String,
  password: String,
  duration: Number,
  questions: Array,
  visibility: Boolean,
  totalPoints: Number,
  results: Array,
  status: String,
  createdAt: { type: Date, default: Date.now },
});

const test = mongoose.model("Test", Test, "tests");
module.exports = test;
