// const express = require('express');
// const router = express.Router();
// const ThemeController = require('../controllers/ThemeController');

// router.get('/active', ThemeController.getActiveTheme);
// router.post('/create',  ThemeController.createTheme);

// module.exports = router;

// const router =
//   require('express').Router();

// const multer = require('multer');

// const ThemeController = require(
//   '../controllers/ThemeController'
// );

// const {
//   protect,
// } = require(
//   '../middleware/authMiddleware'
// );

// const {
//   adminOnly,
// } = require(
//   '../middleware/roleMiddleware'
// );

// const uploadImage = multer({
//   storage: multer.memoryStorage(),

//   limits: {
//     fileSize:
//       5 * 1024 * 1024,

//     files: 1,
//     fields: 0,
//     parts: 2,
//   },
// }).single('image');

// router.get(
//   '/active',
//   ThemeController.getActiveTheme
// );

// router.use(
//   protect,
//   adminOnly
// );

// router.get(
//   '/manage',
//   ThemeController.getThemes
// );

// router.post(
//   '/upload',

//   (req, res, next) => {
//     uploadImage(
//       req,
//       res,

//       (error) => {
//         if (error) {
//           return res
//             .status(400)
//             .json({
//               success: false,

//               message:
//                 'Upload one image, maximum 5 MB.',
//             });
//         }

//         next();
//       }
//     );
//   },

//   ThemeController.uploadDecoration
// );

// router.post(
//   '/create',
//   ThemeController.createTheme
// );

// router.put(
//   '/:id',
//   ThemeController.updateTheme
// );

// router.patch(
//   '/:id/status',
//   ThemeController.setThemeStatus
// );

// module.exports = router;
const router = require('express').Router();
const multer = require('multer');
const ThemeController = require('../controllers/ThemeController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/roleMiddleware');
const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
}).single('image');

const uploadBannerImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
}).single('image');

router.get('/active', ThemeController.getActiveTheme);

// Only the public read endpoint above remains unauthenticated.
// All management operations are restricted to super-admin.
router.use(protect, adminOnly);
router.get('/manage', ThemeController.getThemes);
router.post('/upload', (req, res, next) => {
  uploadImage(req, res, error => {
    if (error) return res.status(400).json({
      success: false, message: 'Upload one image, maximum 5 MB.',
    });
    next();
  });
}, ThemeController.uploadDecoration);
router.post('/upload-banner', (req, res, next) => {
  uploadBannerImage(req, res, error => {
    if (error) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({
      success: false,
      message: error.code === 'LIMIT_FILE_SIZE'
        ? 'Banner must be 25 MB or smaller.'
        : 'Upload one image using the image field.',
    });
    next();
  });
}, ThemeController.uploadBanner);
router.post('/create', ThemeController.createTheme);
router.put('/:id', ThemeController.updateTheme);
router.patch('/:id/status', ThemeController.setThemeStatus);
router.delete('/:id', ThemeController.deleteTheme);
module.exports = router;
