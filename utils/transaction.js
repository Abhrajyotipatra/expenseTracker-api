const mongoose = require("mongoose");

// runs fn(session) so that all the writes happen together or not at all
const runInTransaction = async (fn) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(() => fn(session));
  } finally {
    await session.endSession();
  }
};

module.exports = { runInTransaction };
