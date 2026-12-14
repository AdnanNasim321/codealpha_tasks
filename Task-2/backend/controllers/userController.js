const mongoose = require('mongoose');
const User = require('../models/User');
const Post = require('../models/Post');
const { enrichPosts } = require('./postController');
const { removeUploadedFile } = require('../middleware/uploadMiddleware');

const formatUserSummary = (targetUser, currentUserId) => {
  const followerIds = (targetUser.followers || []).map((id) => id.toString());
  const followingIds = (targetUser.following || []).map((id) => id.toString());
  const currentIdStr = currentUserId.toString();
  const isSelf = targetUser._id.toString() === currentIdStr;

  const summary = {
    _id: targetUser._id,
    username: targetUser.username,
    profilePicture: targetUser.profilePicture || '',
    bio: targetUser.bio || '',
    followersCount: followerIds.length,
    followingCount: followingIds.length,
    isFollowing: followerIds.includes(currentIdStr),
    isSelf,
    createdAt: targetUser.createdAt
  };

  if (isSelf && targetUser.email) {
    summary.email = targetUser.email;
  }

  return summary;
};

/**
 * GET /api/users?search=...
 * Discover or search users on the platform.
 */
const searchUsers = async (req, res, next) => {
  try {
    const search = req.query.search ? String(req.query.search).trim() : '';
    const filter = search
      ? { username: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }
      : {};

    const users = await User.find(filter)
      .select('username profilePicture bio followers following createdAt')
      .sort({ createdAt: -1 })
      .limit(20);

    const formatted = users.map((u) => formatUserSummary(u, req.user._id));
    res.json({ success: true, users: formatted });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

/**
 * GET /api/users/:id
 * Fetch a user's profile details, counts, and all posts created by that user.
 */
const getUserProfile = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.'
      });
    }

    const user = await User.findById(id).select('-password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    const posts = await Post.find({ user: user._id })
      .populate('user', 'username profilePicture')
      .sort({ createdAt: -1 });

    const enrichedPosts = await enrichPosts(posts, req.user._id);

    const summary = formatUserSummary(user, req.user._id);
    summary.postCount = posts.length;

    res.json({
      success: true,
      user: summary,
      posts: enrichedPosts
    });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

/**
 * PUT /api/users/profile
 * Update the authenticated user's own profile (username, bio, profilePicture).
 */
const updateProfile = async (req, res, next) => {
  try {
    const cleanupNewUpload = () => {
      if (req.file) {
        removeUploadedFile(`/uploads/${req.file.filename}`);
      }
    };

    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      cleanupNewUpload();
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    const { username, bio, removePicture } = req.body;

    if (username !== undefined) {
      const trimmedUsername = String(username).trim();
      if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
        cleanupNewUpload();
        return res.status(400).json({
          success: false,
          message: 'Username must be between 3 and 30 characters.'
        });
      }
      if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
        cleanupNewUpload();
        return res.status(400).json({
          success: false,
          message: 'Username can only contain letters, numbers, and underscores.'
        });
      }

      if (trimmedUsername !== user.username) {
        const existing = await User.findOne({ username: trimmedUsername });
        if (existing) {
          cleanupNewUpload();
          return res.status(409).json({
            success: false,
            message: 'Username is already taken.'
          });
        }
        user.username = trimmedUsername;
      }
    }

    if (bio !== undefined) {
      const trimmedBio = String(bio).trim();
      if (trimmedBio.length > 200) {
        cleanupNewUpload();
        return res.status(400).json({
          success: false,
          message: 'Bio cannot exceed 200 characters.'
        });
      }
      user.bio = trimmedBio;
    }

    if (req.file) {
      if (user.profilePicture) {
        removeUploadedFile(user.profilePicture);
      }
      user.profilePicture = `/uploads/${req.file.filename}`;
    } else if (removePicture === 'true' || removePicture === true) {
      if (user.profilePicture) {
        removeUploadedFile(user.profilePicture);
      }
      user.profilePicture = '';
    }

    await user.save();

    const postCount = await Post.countDocuments({ user: user._id });
    const formatted = formatUserSummary(user, req.user._id);
    formatted.postCount = postCount;

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: formatted
    });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

/**
 * POST /api/users/:id/follow
 * Follow or unfollow another user. Prevents self-following.
 */
const toggleFollow = async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.'
      });
    }

    if (targetId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself.'
      });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    const alreadyFollowing = req.user.following.some(
      (id) => id.toString() === targetId
    );

    if (alreadyFollowing) {
      await User.findByIdAndUpdate(req.user._id, {
        $pull: { following: targetUser._id }
      });
      await User.findByIdAndUpdate(targetUser._id, {
        $pull: { followers: req.user._id }
      });
    } else {
      await User.findByIdAndUpdate(req.user._id, {
        $addToSet: { following: targetUser._id }
      });
      await User.findByIdAndUpdate(targetUser._id, {
        $addToSet: { followers: req.user._id }
      });
    }

    const [updatedCurrentUser, updatedTargetUser] = await Promise.all([
      User.findById(req.user._id).select('following followers'),
      User.findById(targetUser._id).select('followers following')
    ]);

    res.json({
      success: true,
      message: alreadyFollowing
        ? `Unfollowed @${targetUser.username}.`
        : `Now following @${targetUser.username}.`,
      isFollowing: !alreadyFollowing,
      followersCount: updatedTargetUser.followers.length,
      followingCount: updatedTargetUser.following.length,
      currentUserFollowingCount: updatedCurrentUser.following.length
    });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

/**
 * Shared helper for GET /api/users/:id/followers and /following.
 */
const getFollowList = async (req, res, next, field) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID.'
      });
    }

    const user = await User.findById(id)
      .select('username profilePicture followers following')
      .populate(field, 'username profilePicture bio followers following createdAt');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    const list = (user[field] || [])
      .filter(Boolean)
      .map((item) => formatUserSummary(item, req.user._id));

    res.json({
      success: true,
      owner: {
        _id: user._id,
        username: user.username,
        profilePicture: user.profilePicture || '',
        followersCount: user.followers.length,
        followingCount: user.following.length
      },
      users: list
    });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

const getFollowers = (req, res, next) => getFollowList(req, res, next, 'followers');
const getFollowing = (req, res, next) => getFollowList(req, res, next, 'following');

module.exports = {
  searchUsers,
  getUserProfile,
  updateProfile,
  toggleFollow,
  getFollowers,
  getFollowing
};
