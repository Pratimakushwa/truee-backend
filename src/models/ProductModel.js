

// const mongoose = require('mongoose');

// const productSchema = new mongoose.Schema(
//     {
//         name: {
//             type: String,
//             required: true,
//         },

//         description: {
//             type: String,
//             required: true,
//         },

//         // Optional product SEO.
//         // Blank values use the existing automatic SEO.
//         seoTitle: {
//             type: String,
//             trim: true,
//             maxlength: 200,
//             default: '',
//         },

//         seoDescription: {
//             type: String,
//             trim: true,
//             maxlength: 500,
//             default: '',
//         },

//         brand: {
//             type: String,
//         },

//         category: {
//             type: String,
//         },

//         price: {
//             type: Number,
//         },

//         discountPrice: {
//             type: Number,
//             default: 0,
//         },

//         stock: {
//             type: String,
//             default: 'Available',
//         },

//         isActive: {
//             type: Boolean,
//             default: true,
//         },

//         seller: {
//             type: mongoose.Schema.Types.ObjectId,
//             ref: 'User',
//         },

//         images: [
//             {
//                 public_id: String,
//                 url: String,
//             },
//         ],

//         // Lifestyle images
//         lifestyleImages: [
//             {
//                 image: {
//                     public_id: String,
//                     url: String,
//                 },
//                 title: {
//                     type: String,
//                     default: '',
//                 },
//                 description: {
//                     type: String,
//                     default: '',
//                 },
//             },
//         ],

//         // Product variants
//         variants: [
//             {
//                 color: String,
//                 size: String,
//                 stock: String,
//                 price: Number,
//                 images: [
//                     {
//                         public_id: String,
//                         url: String,
//                     },
//                 ],
//             },
//         ],

//         // Flash deal
//         flashDeal: {
//             isActive: Boolean,
//             dealPrice: Number,
//             startTime: Date,
//             endTime: Date,
//         },

//         // Technical specifications
//         techSpecs: [
//             {
//                 category: String,
//                 description: String,
//                 details: [String],
//             },
//         ],

//         // Lifestyle features
//         lifestyleFeatures: [
//             {
//                 title: String,
//                 description: String,
//                 imageUrl: String,
//             },
//         ],

//         // Highlights
//         highlights: [
//             {
//                 iconName: String,
//                 title: String,
//             },
//         ],

//         // Promotional video
//         promotionalVideo: {
//             videoUrl: {
//                 type: String,
//                 default: '',
//             },
//             thumbnailUrl: {
//                 type: String,
//                 default: '',
//             },
//         },

//         inTheBox: [String],

//         // Bought together products
//         boughtTogether: [
//             {
//                 type: mongoose.Schema.Types.ObjectId,
//                 ref: 'Product',
//             },
//         ],

//         // Review IDs linked by reviewController.js.
//         // Public rating is calculated from Approved reviews only.
//         reviews: [
//             {
//                 type: mongoose.Schema.Types.ObjectId,
//                 ref: 'Review',
//             },
//         ],
//     },
//     {
//         timestamps: true,
//     }
// );

// module.exports =
//     mongoose.models.Product ||
//     mongoose.model('Product', productSchema);

const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    // Existing SEO fields stay compatible.
    seoTitle: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },

    seoDescription: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },

    // SEO fields from Add/Edit Product.
    seo: {
      metaTitle: {
        type: String,
        trim: true,
        maxlength: 200,
        default: '',
      },

      metaDescription: {
        type: String,
        trim: true,
        maxlength: 500,
        default: '',
      },

      focusKeyword: {
        type: String,
        trim: true,
        maxlength: 200,
        default: '',
      },

      keywords: {
        type: [
          {
            type: String,
            trim: true,
            maxlength: 100,
          },
        ],
        default: [],
        validate: {
          validator: value =>
            Array.isArray(value) && value.length <= 50,
          message: 'Use at most 50 keywords.',
        },
      },

      canonicalUrl: {
        type: String,
        trim: true,
        maxlength: 2048,
        default: '',
        validate: {
          validator: value => {
            if (!value) return true;

            try {
              const url = new URL(value);

              return (
                ['http:', 'https:'].includes(url.protocol) &&
                !url.username &&
                !url.password &&
                !url.hash
              );
            } catch {
              return false;
            }
          },
          message:
            'Canonical URL must be a full HTTP/HTTPS URL without login details or a # fragment.',
        },
      },
    },

    brand: {
      type: String,
    },

    category: {
      type: String,
    },

    price: {
      type: Number,
    },

    discountPrice: {
      type: Number,
      default: 0,
    },

    stock: {
      type: String,
      default: 'Available',
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },

    images: [
      {
        public_id: String,
        url: String,
      },
    ],

    lifestyleImages: [
      {
        image: {
          public_id: String,
          url: String,
        },
        title: {
          type: String,
          default: '',
        },
        description: {
          type: String,
          default: '',
        },
      },
    ],

    variants: [
      {
        color: String,
        size: String,
        stock: String,
        price: Number,
        images: [
          {
            public_id: String,
            url: String,
          },
        ],
      },
    ],

    flashDeal: {
      isActive: Boolean,
      dealPrice: Number,
      startTime: Date,
      endTime: Date,
    },

    techSpecs: [
      {
        category: String,
        description: String,
        details: [String],
      },
    ],

    lifestyleFeatures: [
      {
        title: String,
        description: String,
        imageUrl: String,
      },
    ],

    highlights: [
      {
        iconName: String,
        title: String,
      },
    ],

    promotionalVideo: {
      videoUrl: {
        type: String,
        default: '',
      },
      thumbnailUrl: {
        type: String,
        default: '',
      },
    },

    inTheBox: [String],

    boughtTogether: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
      },
    ],

    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review',
      },
    ],
  },
  {
    timestamps: true,
  }
);

module.exports =
  mongoose.models.Product ||
  mongoose.model('Product', productSchema);