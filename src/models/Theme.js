// // // models/Theme/Theme.js
// // const mongoose = require('mongoose');

// // const themeSchema = new mongoose.Schema({
// //   campaignName: { type: String, required: true },
// //   festivalName: { type: String, required: true }, // 👈 Ye add karna zaroori hai
// //   startDate: { type: Date, required: true },
// //   endDate: { type: Date, required: true },
// //   isActive: { type: Boolean, default: true }
// //   // Notice: 'colors' wala object yahan se hata diya hai
// // }, { timestamps: true });

// // module.exports = mongoose.model('Theme', themeSchema);

// const mongoose = require('mongoose');

// const decorationSchema = new mongoose.Schema(
//   {
//     imageUrl: {
//       type: String,
//       required: true,
//       maxlength: 2048,
//     },

//     target: {
//       type: String,
//       enum: ['hero', 'header'],
//       required: true,
//     },

//     position: {
//       type: String,
//       enum: [
//         'top-left',
//         'top-center',
//         'top-right',
//         'bottom-left',
//         'bottom-center',
//         'bottom-right',
//       ],
//       default: 'top-right',
//     },

//     width: {
//       type: Number,
//       min: 24,
//       max: 500,
//       default: 140,
//     },

//     mobileWidth: {
//       type: Number,
//       min: 24,
//       max: 200,
//       default: 64,
//     },

//     opacity: {
//       type: Number,
//       min: 10,
//       max: 100,
//       default: 100,
//     },

//     showOnMobile: {
//       type: Boolean,
//       default: true,
//     },
//   },
//   {
//     _id: false,
//   }
// );

// const animationSchema = new mongoose.Schema(
//   {
//     enabled: {
//       type: Boolean,
//       default: false,
//     },

//     type: {
//       type: String,
//       enum: ['snow', 'sparkles', 'confetti'],
//       default: 'snow',
//     },

//     target: {
//       type: String,
//       enum: ['hero', 'header', 'both'],
//       default: 'hero',
//     },

//     density: {
//       type: Number,
//       min: 10,
//       max: 80,
//       default: 35,
//     },

//     speed: {
//       type: Number,
//       min: 0.5,
//       max: 2,
//       default: 1,
//     },

//     showOnMobile: {
//       type: Boolean,
//       default: true,
//     },

//   santa: {
//   type: Boolean,
//   default: false,
// },

// santaImageUrl: {
//   type: String,
//   trim: true,
//   maxlength: 2048,
//   default: '',
// },
//   },
//   {
//     _id: false,
//   }
// );

// const themeSchema = new mongoose.Schema(
//   {
//     campaignName: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 120,
//     },

//     festivalName: {
//       type: String,
//       required: true,
//       trim: true,
//       maxlength: 80,
//     },

//     startDate: {
//       type: Date,
//       default: null,
//     },

//     endDate: {
//       type: Date,
//       default: null,
//     },

//     isActive: {
//       type: Boolean,
//       default: false,
//     },

//     decorations: {
//       type: [decorationSchema],
//       default: [],
//     },

//     animation: {
//       type: animationSchema,
//       default: () => ({}),
//     },
//   },
//   {
//     timestamps: true,
//   }
// );

// themeSchema.index({
//   isActive: 1,
//   updatedAt: -1,
// });

// module.exports =
//   mongoose.models.Theme ||
//   mongoose.model('Theme', themeSchema);

const mongoose = require('mongoose');

const decorationSchema = new mongoose.Schema({
  imageUrl: { type: String, required: true, maxlength: 2048 },
  enabled: { type: Boolean, default: true },
  target: { type: String, enum: ['hero', 'header'], required: true },
  position: {
    type: String,
    enum: ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'],
    default: 'top-right',
  },
  width: { type: Number, min: 24, max: 500, default: 140 },
  mobileWidth: { type: Number, min: 24, max: 200, default: 64 },
  opacity: { type: Number, min: 0, max: 100, default: 100 },
  showOnMobile: { type: Boolean, default: true },
}, { _id: false });

const animationSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: false },
  type: { type: String, enum: ['snow', 'sparkles', 'confetti'], default: 'snow' },
  target: { type: String, enum: ['hero', 'header', 'both'], default: 'hero' },
  density: { type: Number, min: 5, max: 100, default: 30 },
  // No default: old records still use their existing density.
  particleCount: { type: Number, min: 5, max: 100 },
  speed: { type: Number, min: 0.5, max: 2, default: 1 },
  fallDurationSeconds: { type: Number, min: 3, max: 25, default: 12 },
  particleSize: { type: Number, min: 1, max: 10, default: 4 },
  opacity: { type: Number, min: 0, max: 1, default: 0.6 },
  color: { type: String, match: /^#[0-9a-f]{6}$/i, default: '#D4AF37' },
  showOnMobile: { type: Boolean, default: true },
  santa: { type: Boolean, default: false },
  santaImageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
}, { _id: false });

const heroSchema = new mongoose.Schema({
  mode: { type: String, enum: ['original', 'replace', 'append'], default: 'original' },
  desktopImageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  mobileImageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  alt: { type: String, trim: true, maxlength: 200, default: '' },
  linkUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  ctaLabel: { type: String, trim: true, maxlength: 80, default: '' },
}, { _id: false });

const themeSchema = new mongoose.Schema({
  campaignName: { type: String, required: true, trim: true, maxlength: 120 },
  festivalName: { type: String, required: true, trim: true, maxlength: 80 },
  startDate: { type: Date, default: null },
  endDate: { type: Date, default: null },
  isActive: { type: Boolean, default: false },
  decorations: { type: [decorationSchema], default: [] },
  animation: { type: animationSchema, default: () => ({}) },
  hero: { type: heroSchema, default: () => ({}) },
}, { timestamps: true });

themeSchema.index({ isActive: 1, updatedAt: -1 });

module.exports = mongoose.models.Theme || mongoose.model('Theme', themeSchema);
