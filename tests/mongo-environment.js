const { TestEnvironment } = require("jest-environment-node");
const mongoose = require("mongoose");

module.exports = class MongoEnvironment extends TestEnvironment {
  async setup() {
    await super.setup();
    // The MongoDB driver must run outside Jest's VM to encode BSON correctly.
    this.global.nativeMongoose = mongoose;
  }
};
