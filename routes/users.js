const express = require("express");
const User = require("../models/users");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middleware/auth");
const router = express.Router();
const sendEmail = require("../config/amazon-ses");
const sendSMTPEmail = require("../config/smtp");
module.exports = router;

router.post("/", async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res
      .status(400)
      .json({ message: "Missing Required Fields", success: false });
  }

  const user = await User.findOne({
    $or: [{ username: username }, { email: email }],
  });

  if (user) {
    return res.status(400).json({
      message:
        username === user.username
          ? "Username is already taken"
          : "Email is already registed",
      success: false,
    });
  }

  const hashPass = await bcrypt.hash(password, 10);

  const newUser = new User({
    username,
    email,
    password: hashPass,
  });

  //   await newUser.save();

  const { accessToken, refreshToken } = generateTokens({
    _id: newUser._id,
    username: newUser.username,
  });

  const newHashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  newUser.refreshToken = newHashedRefreshToken;
  await newUser.save();

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false, //Change it to true for production
    sameSite: "none",
    // domain: 'api.backend.com',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days expirtion date for cookie
  });

  return res.status(201).json({ token: accessToken, success: true });
});

router.post("/login", async (req, res) => {
  //find user by username
  const { username, password } = req.body;

  if (!username || !password) {
    return res
      .status(400)
      .json({ message: "Missing Required Fields", success: false });
  }

  const user = await User.findOne({ username: username });

  if (!user) {
    return res
      .status(401)
      .json({ message: "Invalid Username Credentials!!", success: false });
  }
  //compare encrypted password
  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) {
    return res
      .status(401)
      .json({ message: "Invalid Password!!!", success: false });
  }

  //create JSON web token and send it in response
  const { accessToken, refreshToken } = generateTokens({
    _id: user._id,
    username: user.username,
  });

  const newHashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  user.refreshToken = newHashedRefreshToken;
  await user.save();

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false, //Change it to true for production
    sameSite: "none",
    // domain: 'api.backend.com',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days expirtion date for cookie
  });

  res.status(200).json({ token: accessToken, success: true });
});

router.post("/refresh", async (req, res) => {
  const userRefreshToken = req.cookies.refreshToken;

  if (!userRefreshToken) {
    return res.status(400).json({ message: "No refresh token provided" });
  }

  let decodedUser;
  try {
    decodedUser = jwt.verify(userRefreshToken, process.env.REFRESH_TOKEN_KEY);
  } catch (error) {
    return res.status(403).json({ message: "Invalid Refresh Token" });
  }

  const user = await User.findById(decodedUser._id);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  const isValid = await bcrypt.compare(userRefreshToken, user.refreshToken);
  if (!isValid) {
    return res.status(403).json({ message: "Refresh Token not valid." });
  }

  //create JSON web token and send it in response
  const { accessToken, refreshToken } = generateTokens({
    _id: user._id,
    username: user.username,
  });

  const newHashedRefreshToken = await bcrypt.hash(refreshToken, 10);
  user.refreshToken = newHashedRefreshToken;
  await user.save();

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: false, //Change it to true for production
    sameSite: "none",
    // domain: 'api.backend.com',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days expirtion date for cookie
  });

  res.status(200).json({ token: accessToken, success: true });
});

router.post("/logout", async (req, res) => {
  const userRefreshToken = req.cookies.refreshToken;

  if (!userRefreshToken) {
    return res.status(400).json({ message: "No refresh token provided" });
  }

  let decodedUser;
  try {
    decodedUser = jwt.verify(userRefreshToken, process.env.REFRESH_TOKEN_KEY);
  } catch (error) {
    return res.status(403).json({ message: "Invalid Refresh Token" });
  }

  const user = await User.findById(decodedUser._id);
  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  const isValid = await bcrypt.compare(userRefreshToken, user.refreshToken);
  if (!isValid) {
    return res.status(403).json({ message: "Refresh Token not valid." });
  }

  user.refreshToken = null;
  await user.save();

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: false, //Change it to true for production
    sameSite: "none",
    // domain: 'api.backend.com',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days expirtion date for cookie
  });

  res.status(200).json({ message: "Logged out successfully", success: true });
});

router.get("/", authMiddleware, async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");

  if (!user)
    return res.status(404).json({ message: "User not found", success: false });

  return res.json({ user: user, success: true });
});

router.post("/request-password-reset", async (req, res) => {
  const { email } = req.body;
  let user = await User.findOne({ email: email });

  if (!user)
    return res
      .status(404)
      .json({ message: "Email is not registered.", success: false });

  const resetToken = jwt.sign({ _id: user._id }, process.env.ACCESS_TOKEN_KEY, {
    expiresIn: "1h",
  });

  user.resetToken = resetToken;
  user.resetTokenExpires = Date.now() + 60 * 60 * 1000;
  await user.save();
  //Send email with this token

  const subject = "Password Reset Request for your Linkify Accoumt";
  const text = `Click this link to reset your password: https://ourlinkify.com/reset-password?resetToken=${resetToken}`;
  // sendEmail(user.email, subject, text);
  sendSMTPEmail(user.email, subject, text);

  return res.json({
    success: true,
    message: "Password reset link is sent to mail....",
    resetToken: resetToken,
  });
});

router.post("/reset-password", async (req, res) => {
  const { resetToken, newPassword } = req.body;
  // step1 - verify token
  const decodedUser = jwt.verify(resetToken, process.env.ACCESS_TOKEN_KEY);
  let user = await User.findById(decodedUser._id);

  if (
    !user ||
    user.resetToken !== resetToken ||
    user.resetTokenExpires <= Date.now()
  )
    return res
      .status(400)
      .json({ message: "Invalid or expired token.", success: false });

  // step2 - if token is verified then update pass
  user.password = await bcrypt.hash(newPassword, 10);
  user.resetToken = null;
  user.resetTokenExpires = null;
  await user.save();

  return res.json({ message: "Password reset successful." });
});

router.post("/:userId/follow", authMiddleware, async (req, res) => {
  const userId = req.params.userId;
  const currentUserId = req.user._id;

  if (userId === currentUserId) {
    return res.status(400).json({ message: "You can't follow yourself" });
  }

  const userToFollow = await User.findById(userId);
  if (!userToFollow) return res.status(404).json({ message: "User not found" });

  const currentUser = await User.findById(currentUserId);
  if (!currentUser) return res.status(404).json({ message: "User not found" });

  if (userToFollow.isPrivate) {
    //logic for private account
    if (userToFollow.followRequests.includes(currentUserId)) {
      return res.status(400).json({ message: "Follow Request already sent!" });
    } else {
      userToFollow.followRequests.push(currentUserId);
      await userToFollow.save();
      return res.json({ message: "Follow Request Sent." });
    }
  } else {
    //logic for public account

    if (userToFollow.following.includes(currentUserId)) {
      return res.status(400).json({ message: "User already following!" });
    } else {
      userToFollow.followers.push(currentUserId);
      currentUser.following.push(userId);
      await userToFollow.save();
      await currentUser.save();
      return res.json({ message: "User followed successfully." });
    }
  }
});

router.post(
  "/reject-request/:requestorId",
  authMiddleware,
  async (req, res) => {
    const requestorId = req.params.requestorId;
    const currentUserId = req.user._id;
    if (requestorId === currentUserId) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }

    const requestorUser = await User.findById(requestorId);
    if (!requestorUser)
      return res.status(404).json({ message: "User not found" });

    const currentUser = await User.findById(currentUserId);
    if (!currentUser)
      return res.status(404).json({ message: "User not found" });

    if (!currentUser.followRequests.includes(requestorId)) {
      return res.status(400).json({ message: "No follow request found!" });
    }

    const updatedFollowRequests = currentUser.followRequests.filter(
      (id) => id.toString() !== requestorId,
    );
    currentUser.followRequests = updatedFollowRequests;
    await currentUser.save();
    return res.json({ message: "Follow Request Rejected." });
  },
);

router.post(
  "/accept-request/:requestorId",
  authMiddleware,
  async (req, res) => {
    const requestorId = req.params.requestorId;
    const currentUserId = req.user._id;
    if (requestorId === currentUserId) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }

    const requestorUser = await User.findById(requestorId);
    if (!requestorUser)
      return res.status(404).json({ message: "User not found" });

    const currentUser = await User.findById(currentUserId);
    if (!currentUser)
      return res.status(404).json({ message: "User not found" });

    if (!currentUser.followRequests.includes(requestorId)) {
      return res.status(400).json({ message: "No follow request found!" });
    }

    const updatedFollowRequests = currentUser.followRequests.filter(
      (id) => id.toString() !== requestorId,
    );
    currentUser.followRequests = updatedFollowRequests;
    currentUser.followers.push(requestorId);
    requestorUser.following.push(currentUserId);
    await currentUser.save();
    await requestorUser.save();
    return res.json({ message: "Follow Request Accepted." });
  },
);

router.get("/:userId/followers", authMiddleware, async (req, res) => {
  const requestedUserId = req.params.userId;
  const currentUserId = req.user._id;

  const requestedUser = await User.findById(requestedUserId).populate(
    "followers",
    "_id username",
  );
  if (!requestedUser)
    return res.status(404).json({ message: "User not found" });

  const currentUser = await User.findById(currentUserId);
  if (!currentUser) return res.status(404).json({ message: "User not found" });

  if (
    currentUser.following.includes(requestedUserId) ||
    !requestedUser.isPrivate
  ) {
    return res.json(requestedUser.followers);
  } else {
    return res.status(400).json({
      message: "Can't get followers list. Account is Private ",
    });
  }
  console.log(requestedUser.length);
});

router.get("/:userId/following", authMiddleware, async (req, res) => {
  const requestedUserId = req.params.userId;
  const currentUserId = req.user._id;

  const requestedUser = await User.findById(requestedUserId).populate(
    "following",
    "_id username",
  );
  if (!requestedUser)
    return res.status(404).json({ message: "User not found" });

  const currentUser = await User.findById(currentUserId);
  if (!currentUser) return res.status(404).json({ message: "User not found" });

  if (
    currentUser.following.includes(requestedUserId) ||
    !requestedUser.isPrivate
  ) {
    return res.json(requestedUser.following);
  } else {
    return res.status(400).json({
      message: "Can't get following list. Account is Private ",
    });
  }
  console.log(requestedUser.length);
});

router.post("/:userId/unfollow", authMiddleware, async (req, res) => {
  const userToUnfollowId = req.params.userId;
  const currentUserId = req.user._id;
  if (userToUnfollowId === currentUserId) {
    return res.status(400).json({ message: "You can't unfollow yourself" });
  }

  const userToUnfollow = await User.findById(userToUnfollowId);
  if (!userToUnfollow)
    return res.status(404).json({ message: "User not found" });

  const currentUser = await User.findById(currentUserId);
  if (!currentUser) return res.status(404).json({ message: "User not found" });

  if (userToUnfollow.followers.includes(currentUserId)) {
    const updatedFollowers = userToUnfollow.followers.filter(
      (id) => id.toString() !== currentUserId,
    );
    const updatedFollowing = currentUser.following.filter(
      (id) => id.toString() !== userToUnfollowId,
    );
    userToUnfollow.followers = updatedFollowers;
    currentUser.following = updatedFollowing;
    await userToUnfollow.save();
    await currentUser.save();

    return res.json(`User ${userToUnfollow.username} is unfollowed`);
  } else {
    return res
      .status(400)
      .json({ message: `User is not following ${userToUnfollow.username}` });
  }
});

const generateTokens = (data) => {
  const accessToken = jwt.sign(data, process.env.ACCESS_TOKEN_KEY);
  const refreshToken = jwt.sign(
    { _id: data._id },
    process.env.REFRESH_TOKEN_KEY,
    {
      expiresIn: "30d",
    },
  );

  return { accessToken, refreshToken };
};
