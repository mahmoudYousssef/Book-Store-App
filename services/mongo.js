const mongoose = require("mongoose");

let capability;
let db;

function supportsTransactions() {
  const current = mongoose.connection.db;
  if (db !== current) {
    db = current;
    capability = undefined;
  }
  if (!capability) {
    capability = db.admin().command({ hello: 1 }).then((reply) => (
      Boolean(reply.setName || reply.msg === "isdbgrid")
    )).catch((error) => {
      capability = undefined;
      throw error;
    });
  }
  return capability;
}

module.exports = { supportsTransactions };
