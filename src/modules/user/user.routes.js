const express = require("express");

const authMiddleware = require("../../middleware/auth");
const router = express.Router();
const {
  registerUser,
  userLogin,
  refreshUserToken,
  userLogout,
  getUser,
  requestUserPassword,
  resetUserPassword,
  followUser,
  rejectFollowRequest,
  acceptFollowRequest,
  getFollowers,
  getFollowing,
  unfollowUser,
} = require("./user.controller");

router.post("/", registerUser);
router.post("/login", userLogin);
router.post("/refresh", refreshUserToken);
router.post("/logout", userLogout);
router.get("/", authMiddleware, getUser);
router.post("/request-password-reset", requestUserPassword);
router.post("/reset-password", resetUserPassword);
router.post("/:userId/follow", authMiddleware, followUser);
router.post(
  "/reject-request/:requestorId",
  authMiddleware,
  rejectFollowRequest,
);
router.post(
  "/accept-request/:requestorId",
  authMiddleware,
  acceptFollowRequest,
);
router.get("/:userId/followers", authMiddleware, getFollowers);
router.get("/:userId/following", authMiddleware, getFollowing);
router.post("/:userId/unfollow", authMiddleware, unfollowUser);

module.exports = router;
