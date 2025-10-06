const Test = require("../models/Test.js");
const mongoose = require("mongoose");
const {
  baseURL,
  USER_MANAGMENT_PORT,
  SCHOOL_PORT,
  TEST_PORT,
} = require("../../../common/constants.js");
const fetch = require("node-fetch");
const { response } = require("express");
const test = require("../models/Test.js");

class TestController {
  getTestDetails = async (req, res) => {
    try {
      const { testId } = req.query;
      const _id = new mongoose.Types.ObjectId(testId);
      let test = await Test.findById(_id);
      if (test) {
        const subjectId = test.subject;
        const subject = await this.getSubjectById(subjectId);
        test = {
          ...test._doc,
          subject,
        };
      }
      if (test.author) {
        const user = await this.getUserDataById(test.author);
        test = {
          ...test,
          author: {
            _id: user._id,
            firstName: user.firstName,
            lastName: user.lastName,
            profilePhoto: user.profilePhoto,
          },
        };
      }
      if (test?.results?.length) {
        const results = [];
        for (const result of test.results) {
          const userId = result.userId;
          const response = await fetch(
            `${baseURL}${TEST_PORT}/tests/getTestResultDetails?testId=${encodeURIComponent(
              test._id
            )}&userId=${encodeURIComponent(userId)}`,
            {
              method: "GET",
              headers: { "Content-Type": "application/json" },
            }
          );
          const resultDetails = await response.json();
          results.push(resultDetails);
        }
        test = {
          ...test,
          results,
        };
      }
      return res.status(200).json(test || null);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  createTest = async (req, res) => {
    try {
      const test = req.body;
      test.author = test.author._id;
      test.subjct = test.subject._id;
      const testId = new mongoose.Types.ObjectId()
      await Test.create({
        ...test,
        _id: testId,
        results: [],
      });
      const serviceResponse = await fetch(
        `${baseURL}${SCHOOL_PORT}/subjects/addTestToSubject`,
        {
          method: "PATCH",
          body: JSON.stringify({ subjectId: test.subject._id, testId: testId.toString() }),
          headers: { "Content-Type": "application/json" },
        }
      );
      const result = await serviceResponse.json();
      return res.status(200).json({ message: "TEST_CREATED_SUCCESSFULLY" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  lockTest = async (req, res) => {
    try {
      const { testDetails } = req.body;
      const subjectId = testDetails.subject._id;
      const results = testDetails.results;
      if (results?.length) {
        const grades = [];
        for (const result of results) {
          grades.push({
            userId: result.userId,
            value: result.grade,
          });
        }
        const data = {
          subjectId,
          grades,
        };
        await this.addGrades(data);
      }
      this.updateTestDetails(
        {
          body: {
            testDetails: {
              _id: testDetails._id,
              status: testDetails.status,
            },
          },
        },
        res
      );
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  updateTestDetails = async (req, res) => {
    try {
      const { testDetails } = req.body;
      const testId = testDetails._id;
      delete testDetails._id;
      const _id = new mongoose.Types.ObjectId(testId);
      const updatedTest = await Test.findByIdAndUpdate(
        _id,
        { $set: testDetails },
        { new: true }
      );
      if (updatedTest) {
        return res.status(200).json({ message: "TEST_UPDATED_SUCCESSFULLY" });
      }
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  getTestsByUserId = async (req, res) => {
    try {
      const { userId } = req.query;
      const tests = await Test.find({ author: userId });
      const response = [];
      if (tests?.length) {
        for (const test of tests) {
          const subject = await this.getSubjectById(test.subject);
          const subjectName = subject?.name || "";
          response.push({
            _id: test._id,
            subject: subjectName,
            name: test.name,
            duration: test.duration,
            createdAt: test.createdAt,
            totalPoints: test.totalPoints,
            status: test.status,
          });
        }
      }
      return res.status(200).json(response);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  loadTests = async (req, res) => {
    try {
      const { ids } = req.body;
      const tests = [];
      if (ids && ids.length > 0) {
        for (const id of ids) {
          const _id = new mongoose.Types.ObjectId(id);
          const test = await Test.findById(_id);
          if (test && test.status === 'ACTIVE') {
            tests.push({
              _id: test._id,
              name: test.name,
            });
          }
        }
      }
      return res.status(200).json(tests);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  checkTestPassword = async (req, res) => {
    try {
      const { testId, password } = req.body;
      const _id = new mongoose.Types.ObjectId(testId);
      const test = await Test.findById(_id);
      if (test.password && test.password !== password) {
        return res.status(200).json({ message: "TEST_PASSWORD_INCORRECT" });
      }
      return res.status(200).json({ message: "TEST_PASSWORD_CORRECT" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  loadTestForStudent = async (req, res) => {
    try {
      const { testId } = req.query;
      const _id = new mongoose.Types.ObjectId(testId);
      const test = await Test.findById(_id);
      if (!test) {
        return res.status(500).json({ message: "TEST_NOT_FOUND" });
      }
      const response = {
        _id: test._id,
        name: test.name,
        duration: test.duration,
        questions: test.questions.map((question) => ({
          text: question.text,
          answers: question.answers,
          type: question.type,
          points: question.points,
        })),
      };
      return res.status(200).json(response);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  loadFullTestData = async (req, res) => {
    try {
      const { testId } = req.params;
      const _id = new mongoose.Types.ObjectId(testId);
      const test = await Test.findById(_id);
      if (!test) {
        return res.status(500).json({ message: "TEST_NOT_FOUND" });
      }
      return res.status(200).json(test);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  finishTest = async (req, res) => {
    try {
      const { testData, userId } = req.body;
      const questions = testData.questions;
      const _id = new mongoose.Types.ObjectId(testData._id);
      const test = await Test.findById(_id);
      if (test?.questions && questions?.length) {
        let score = 0;
        let factor = 0;
        for (const question of questions) {
          if (question.type === "single_choice") {
            const correctAnswer = test.questions.find(
              (testQuestion) => testQuestion.text === question.text
            )?.correctAnswers?.[0];
            const userAnswer = question.userAnswers[0];
            factor = userAnswer === correctAnswer ? 1 : 0;
            question.correctAnswers = [correctAnswer];
          }
          if (question.type === "multiple_choice") {
            const correctAnswers =
              test.questions.find(
                (testQuestion) => testQuestion.text === question.text
              )?.correctAnswers || [];
            const userAnswers = question.userAnswers;
            question.correctAnswers = correctAnswers;
            const { correct, incorrect } =
              this.checkMultipleChoiceQuestionAnswers(
                userAnswers,
                correctAnswers
              );
            if (incorrect >= 1) factor = 0;
            else {
              factor = correct / correctAnswers.length;
            }
          }
          question.factor = factor;
          score += factor * question.points;
        }
        const result = {
          userId,
          questions,
          score,
          completedAt: new Date(),
        };
        await Test.findByIdAndUpdate(
          _id,
          {
            $push: { results: result },
          },
          {
            new: true,
            runValidators: true,
          }
        );
        return res.status(200).json({ message: "TEST_COMPLETED_SUCCESSFULLY" });
      }
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  getAllTeacherTests = async (req, res) => {
    try {
      const { userId } = req.query;

      if (!userId) {
        return res.status(400).json({ message: "MISSING_USER_ID" });
      }

      const tests = await Test.find({ author: userId });
      let response = [];
      if (tests?.length) {
        for (const test of tests) {
          const subjectId = test.subject;
          const subject = await this.getSubjectById(subjectId);
          const subjectName = subject?.name || "";
          if (test.results?.length) {
            for (const result of test.results) {
              const userId = result.userId;
              const user = await this.getUserDataById(userId);
              response.push({
                testId: test._id,
                subject: subjectName,
                userId,
                firstName: user?.firstName || "",
                lastName: user?.lastName || "",
                score: `${result.score} / ${test.totalPoints}`,
                grade: result.grade,
                completedAt: result.completedAt,
                isGraded: !!result.grade,
                isTestLocked: test.isTestLocked,
              });
            }
          }
        }
      }
      return res.status(200).json(response);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  getTestResultDetails = async (req, res) => {
    try {
      const { userId, testId } = req.query;
      const _id = new mongoose.Types.ObjectId(testId);
      const test = await Test.findById(_id);
      const { name } = await this.getSubjectById(test.subject);
      const user = await this.getUserDataById(userId);
      if (test?.results?.length) {
        const userResult = test.results.find(
          (result) => result.userId === userId
        );
        if (userResult) {
          return res.status(200).json({
            ...userResult,
            firstName: user?.firstName || "",
            lastName: user?.lastName || "",
            score: `${userResult.score} / ${test.totalPoints}`,
            subject: name,
            testId,
            status: test.status,
          });
        }
      }
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  updateTestResult = async (req, res) => {
    try {
      const { details } = req.body;
      const { testId, userId, score } = details;
      const _id = new mongoose.Types.ObjectId(testId);
      const test = await Test.findById(_id);
      const results = test?.results;
      const newScore = score.split("/")[0].trim();
      if (results?.length) {
        const index = results.findIndex((result) => result.userId === userId);
        if (index !== -1) {
          test.results[index] = {
            ...test.results[index],
            grade: details.grade,
            questions: details.questions,
            score: newScore,
          };
          const updatedTest = await Test.findByIdAndUpdate(
            _id,
            {
              $set: { results: test.results },
            },
            {
              new: true,
              runValidators: true,
            }
          );
          if (!updatedTest) {
            return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
          }
          return res
            .status(200)
            .json({ message: "TEST_RESULT_UPDATED_SUCCESSFULLY" });
        }
      }
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  getSubjectById = async (subjectId) => {
    try {
      const response = await fetch(
        `${baseURL}${SCHOOL_PORT}/subjects/getSubjectById?id=${encodeURIComponent(
          subjectId
        )}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
        }
      );
      return await response.json();
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  addGrades = async (data) => {
    try {
      const response = await fetch(
        `${baseURL}${USER_MANAGMENT_PORT}/userManagment/addGrades`,
        {
          method: "PATCH",
          body: JSON.stringify({ data }),
          headers: { "Content-Type": "application/json" },
        }
      );

      return await response.json();
    } catch (error) {
      console.log(error);
      throw Error({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  getUserDataById = async (userId) => {
    try {
      const response = await fetch(
        `${baseURL}${USER_MANAGMENT_PORT}/userManagment/getUserById`,
        {
          method: "POST",
          body: JSON.stringify({ id: userId }),
          headers: { "Content-Type": "application/json" },
        }
      );

      return await response.json();
    } catch (error) {
      console.log(error);
      res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  };

  checkMultipleChoiceQuestionAnswers = (userAnswers, correctAnswers) => {
    const correctCountMap = new Map();
    const userCountMap = new Map();
    for (const answer of correctAnswers) {
      correctCountMap.set(answer, (correctCountMap.get(answer) || 0) + 1);
    }

    for (const answer of userAnswers) {
      userCountMap.set(answer, (userCountMap.get(answer) || 0) + 1);
    }

    let correct = 0;
    let incorrect = 0;
    for (const [answer, userCount] of userCountMap) {
      const correctCount = correctCountMap.get(answer) || 0;

      if (correctCount > 0) {
        const matched = Math.min(userCount, correctCount);
        correct += matched;
        incorrect += userCount - matched;
      } else {
        incorrect += userCount;
      }
    }

    return { correct, incorrect };
  };

  deleteTest = async(req, res) => {
    try {
      const { testId } = req.query;
      await Test.findByIdAndDelete(new mongoose.Types.ObjectId(testId));
      return res.status(200).json({ message: "TEST_DELETED_SUCCESSFULLY" });
    } catch(error){
      console.log(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  }

  deleteAllUserTests = async(req, res) => {
    try {
      const { userId } = req.query;
      if (!userId) {
        return res.status(400).json({ message: "MISSING_USER_ID" });
      }
      const tests = await Test.find({author: userId});
      const testIds = (tests || []).map(test => test._id.toString());
      
      const serviceResponse = await fetch(
        `${baseURL}${SCHOOL_PORT}/subjects/removeTestsFromSubjects`,
        {
          method: "PATCH",
          body: JSON.stringify({ testIds }),
          headers: { "Content-Type": "application/json" },
        }
      );
      await serviceResponse.json();
      await Test.deleteMany({author: userId});
      return res.status(200).json({ message: "TESTS_DELETED_SUCCESSFULLY" });
    } catch(error){
      console.log(error);
      return res.status(500).json({ message: "INTERNAL_SERVER_ERROR" });
    }
  }
}

module.exports = TestController;
