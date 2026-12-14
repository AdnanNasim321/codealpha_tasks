const express = require('express');
const {
  getPosts,
  createPost,
  deletePost,
  toggleLike
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getPosts);
router.post('/', upload.single('image'), createPost);
router.delete('/:id', deletePost);
router.post('/:id/like', toggleLike);

module.exports = router;
