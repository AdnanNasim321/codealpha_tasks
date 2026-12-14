const express = require('express');
const {
  searchUsers,
  getUserProfile,
  updateProfile,
  toggleFollow,
  getFollowers,
  getFollowing
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', searchUsers);
router.put('/profile', upload.single('profilePicture'), updateProfile);
router.get('/:id', getUserProfile);
router.post('/:id/follow', toggleFollow);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);

module.exports = router;
