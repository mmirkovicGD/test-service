const express = require("express");
const TestController = require("../controllers/test.controller");
const testRouter = express.Router();

testRouter
  .route("/createTest")
  .post((req, res) => new TestController().createTest(req, res));

testRouter
  .route("/loadTests")
  .post((req, res) => new TestController().loadTests(req, res));

testRouter
  .route("/checkTestPassword")
  .post((req, res) => new TestController().checkTestPassword(req, res));

testRouter
  .route("/loadTestForStudent")
  .get((req, res) => new TestController().loadTestForStudent(req, res));

testRouter
  .route("/loadFullTestData")
  .get((req, res) => new TestController().loadFullTestData(req, res));

testRouter
  .route("/getTestDetails")
  .get((req, res) => new TestController().getTestDetails(req, res));

testRouter
  .route("/finishTest")
  .post((req, res) => new TestController().finishTest(req, res));

testRouter
  .route("/getAllTeacherTests")
  .get((req, res) => new TestController().getAllTeacherTests(req, res));

testRouter
  .route("/getTestResultDetails")
  .get((req, res) => new TestController().getTestResultDetails(req, res));

testRouter
  .route("/updateTestResult")
  .patch((req, res) => new TestController().updateTestResult(req, res));

testRouter
  .route("/getTestsByUserId")
  .get((req, res) => new TestController().getTestsByUserId(req, res));

testRouter
  .route("/updateTestDetails")
  .patch((req, res) => new TestController().updateTestDetails(req, res));

testRouter
  .route("/lockTest")
  .patch((req, res) => new TestController().lockTest(req, res));

testRouter
  .route("/deleteTest")
  .delete((req, res) => new TestController().deleteTest(req, res));

testRouter
  .route("/deleteAllUserTests")
  .delete((req, res) => new TestController().deleteAllUserTests(req, res));

module.exports = testRouter;
