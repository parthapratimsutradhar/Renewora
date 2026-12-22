const path = require("node:path");
const { app } = require("electron");

const userData = process.env.RENEWORA_TEST_USER_DATA;
const projectRoot = process.env.RENEWORA_PROJECT_ROOT;
if (
  !userData ||
  !path.isAbsolute(userData) ||
  !projectRoot ||
  !path.isAbsolute(projectRoot)
) {
  throw new Error("Provide absolute isolated test user-data and project paths");
}

app.setPath("userData", userData);
require(path.join(projectRoot, "electron", "main.cjs"));
