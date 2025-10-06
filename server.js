const express = require("express");
const mongoose = require("mongoose");
const testRouter = require("./routes/test.route");
const cors = require("cors");
const bodyParser = require("body-parser");
const app = express();
const corsOptions = {
  origin: "http://localhost:4200",
  credentials: true
};
const { db, TEST_PORT } = require("../../common/constants");
app.use(cors(corsOptions));
app.use(bodyParser.json());

mongoose.connect(db.url).catch((err) => console.error(err));

app.use("/tests", testRouter);

app.listen(TEST_PORT, () => {
  console.log(
    `Test Service is running on port ${TEST_PORT}`
  );
});
