const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    unique: true,
    required: [true, "Please enter a valid name...."],
    minlength: 3,
    trim: true,
  },
  email: {
    type: String,
    unique: true,
    lowercase: true,
    required: true,
    trim: true,
  },
  password: { type: String, required: true },
  profileName: { type: String, required: false },
  bio: { type: String, required: false, maxlength: 200 },
  accountStatus: {
    type: String,
    required: false,
    enum: ["active", "disabled", "banned"],
    default: "active",
  },
  isVerified: { type: Boolean, required: false, default: false },
  isPrivate: { type: Boolean, required: false, default: false },
  //   googleId: { type: String, unique: true },
  //   deliveryAddress: { type: String, required: false },
  gender: {
    type: String,
    enum: ["male", "female", "prefer not to say"],
    required: false,
  },
  //   refreshToken: { type: String },
  phoneNumber: { type: String, trim: true },
  refreshToken: { type: String },
  resetToken: { type: String },
  refreshTokenExpires: { type: Date },
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  following: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  followRequests: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
});

const User = mongoose.model("User", userSchema);

module.exports = User;
