const express = require('express');
const {
  getComments,
  addComment,
  deleteComment
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/posts/:id/comments', protect, getComments);
router.post('/posts/:id/comments', protect, addComment);
router.delete('/comments/:id', protect, deleteComment);

module.exports = router;
