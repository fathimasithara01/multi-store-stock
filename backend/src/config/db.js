// const mongoose = require('mongoose');

// async function connectDB(uri) {
//   mongoose.set('strictQuery', true);
//   await mongoose.connect(uri);
//   return mongoose.connection;
// }

// module.exports = connectDB;

const mongoose = require("mongoose");

const connectDB = async (uri) => {
  try {
    mongoose.set("strictQuery", true);

    await mongoose.connect(uri);

    console.log("MongoDB Connected");
  } catch (error) {
    console.error("MongoDB Connection Failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;