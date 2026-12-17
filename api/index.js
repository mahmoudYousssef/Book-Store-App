// Vercel serverless entry: the Express app behind one function, with the
// database connection reused between invocations.
const app = require("../server");
const connectDB = require("../config/db");

module.exports = async (req, res) => {
  try {
    await connectDB();
  } catch (error) {
    res.status(500).json({ message: "Database connection failed" });
    return;
  }

  return app(req, res);
};
