const mongoose = require('mongoose');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { removeUploadedFile } = require('../middleware/uploadMiddleware');

/**
 * Attach comments and computed like fields to an array of Mongoose Post documents.
 */
const enrichPosts = async (posts, currentUserId) => {
  if (posts.length === 0) return [];

  const postIds = posts.map((p) => p._id);
  const comments = await Comment.find({ post: { $in: postIds } })
    .populate('user', 'username profilePicture')
    .sort({ createdAt: 1 });

  const commentsByPost = new Map();
  for (const comment of comments) {
    const key = comment.post.toString();
    if (!commentsByPost.has(key)) {
      commentsByPost.set(key, []);
    }
    commentsByPost.get(key).push(comment);
  }

  const currentIdStr = currentUserId.toString();
  return posts.map((post) => {
    const postComments = commentsByPost.get(post._id.toString()) || [];
    return {
      _id: post._id,
      user: post.user,
      content: post.content,
      image: post.image,
      likes: post.likes,
      likesCount: post.likes.length,
      isLiked: post.likes.some((id) => id.toString() === currentIdStr),
      comments: postComments,
      commentsCount: postComments.length,
      createdAt: post.createdAt
    };
  });
};

/**
 * GET /api/posts
 * Get all posts (newest first), optionally filtered by ?userId=...
 */
const getPosts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.userId) {
      if (!mongoose.Types.ObjectId.isValid(req.query.userId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid user ID filter.'
        });
      }
      filter.user = req.query.userId;
    }

    const posts = await Post.find(filter)
      .populate('user', 'username profilePicture')
      .sort({ createdAt: -1 });

    const enrichedPosts = await enrichPosts(posts, req.user._id);

    res.json({
      success: true,
      posts: enrichedPosts
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/posts
 * Create a new post with text content and/or an uploaded image.
 */
const createPost = async (req, res, next) => {
  try {
    const content = req.body.content ? String(req.body.content).trim() : '';
    const image = req.file ? `/uploads/${req.file.filename}` : '';

    if (!content && !image) {
      return res.status(400).json({
        success: false,
        message: 'Post must include text content or an image.'
      });
    }

    if (content.length > 2000) {
      if (image) removeUploadedFile(image);
      return res.status(400).json({
        success: false,
        message: 'Post content cannot exceed 2000 characters.'
      });
    }

    const post = await Post.create({
      user: req.user._id,
      content,
      image
    });

    const populated = await Post.findById(post._id).populate(
      'user',
      'username profilePicture'
    );

    const [enriched] = await enrichPosts([populated], req.user._id);

    res.status(201).json({
      success: true,
      message: 'Post created successfully.',
      post: enriched
    });
  } catch (error) {
    if (req.file) {
      removeUploadedFile(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
};

/**
 * DELETE /api/posts/:id
 * Delete own post along with its comments and uploaded image.
 */
const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.'
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.'
      });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to delete your own posts.'
      });
    }

    await Comment.deleteMany({ post: post._id });
    if (post.image) {
      removeUploadedFile(post.image);
    }
    await post.deleteOne();

    res.json({
      success: true,
      message: 'Post deleted successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/posts/:id/like
 * Toggle like/unlike on a post without duplicate likes.
 */
const toggleLike = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.'
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.'
      });
    }

    const alreadyLiked = post.likes.some(
      (likeId) => likeId.toString() === req.user._id.toString()
    );

    const update = alreadyLiked
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const updatedPost = await Post.findByIdAndUpdate(id, update, { new: true });

    res.json({
      success: true,
      isLiked: !alreadyLiked,
      likesCount: updatedPost.likes.length,
      likes: updatedPost.likes
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { enrichPosts, getPosts, createPost, deletePost, toggleLike };
