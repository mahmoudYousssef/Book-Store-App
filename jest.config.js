module.exports = {
  testEnvironment: "<rootDir>/tests/mongo-environment.js",
  roots: ["<rootDir>/tests"],
  moduleNameMapper: { "^mongoose$": "<rootDir>/tests/native-mongoose.js" },
};
