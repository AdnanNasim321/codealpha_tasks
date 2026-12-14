const mongoose = require('mongoose');
const Comment = require('../models/Comment');
const Post = require('../models/Post');

/**
 * GET /api/posts/:id/comments
 * Fetch all comments for a specific post.
 */
const getComments = async (req, res, next) => {
  try {
    const postId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.'
      });
    }

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.'
      });
    }

    const comments = await Comment.find({ post: postId })
      .populate('user', 'username profilePicture')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      comments
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/posts/:id/comments
 * Add a comment to a post.
 */
const addComment = async (req, res, next) => {
  try {
    const postId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid post ID.'
      });
    }

    const text = req.body.text ? String(req.body.text).trim() : '';
    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty.'
      });
    }

    if (text.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Comment cannot exceed 500 characters.'
      });
    }

    const postExists = await Post.exists({ _id: postId });
    if (!postExists) {
      return res.status(404).json({
        success: false,
        message: 'Post not found.'
      });
    }

    const comment = await Comment.create({
      post: postId,
      user: req.user._id,
      text
    });

    const populated = await Comment.findById(comment._id).populate(
      'user',
      'username profilePicture'
    );

    res.status(201).json({
      success: true,
      message: 'Comment added.',
      comment: populated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/comments/:id
 * Delete own comment.
 */
const deleteComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid comment ID.'
      });
    }

    const comment = await Comment.findById(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found.'
      });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to delete your own comments.'
      });
    }

    await comment.deleteOne();

    res.json({
      success: true,
      message: 'Comment deleted.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getComments, addComment, deleteComment };
