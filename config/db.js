const mongoose = require("mongoose");

// Cached across invocations: on a serverless host the process is reused and
// reconnecting on every request would exhaust the connection pool.
let connection = null;

const connectDB = async () => {
  if (connection) return connection;

  connection = mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
      console.log("mongoDB conected successfully");
      return mongoose.connection;
    })
    .catch((error) => {
      connection = null;
      console.error("mongoDB connection failed:", error.message);
      throw error;
    });

  return connection;
};

module.exports = connectDB;
