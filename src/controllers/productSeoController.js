// const mongoose = require('mongoose');
// const Product = require('../models/ProductModel');
// const wrapAsync = require('../utils/wrapAsync');
// const ExpressError = require('../utils/expressError');

// const SEO_FIELDS = ['seoTitle', 'seoDescription'];

// function validateProductId(id) {
//     if (
//         typeof id !== 'string' ||
//         !/^[a-fA-F0-9]{24}$/.test(id) ||
//         !mongoose.Types.ObjectId.isValid(id)
//     ) {
//         throw new ExpressError(400, 'Invalid product ID.');
//     }
// }

// function productSeoResponse(product) {
//     return {
//         _id: product._id,
//         name: product.name,
//         brand: product.brand || '',
//         category: product.category || '',
//         isActive: product.isActive,
//         seoTitle: product.seoTitle || '',
//         seoDescription: product.seoDescription || '',
//         canonicalUrl:
//             `https://truee.in/product/${product._id}`,
//         updatedAt: product.updatedAt,
//     };
// }

// // Keep SEO changes out of the existing general product-update route.
// // This runs after multipart form parsing and before updateProduct.
// exports.rejectSeoInProductUpdate = (req, res, next) => {
//     const body = req.body;

//     if (!body || typeof body !== 'object') {
//         return next();
//     }

//     for (const key of Object.keys(body)) {
//         const rootField = key.split('.')[0];

//         if (SEO_FIELDS.includes(rootField)) {
//             return next(
//                 new ExpressError(
//                     403,
//                     'Product SEO must be updated through the Super Admin SEO editor.'
//                 )
//             );
//         }

//         // Prevent update operators from bypassing the SEO restriction.
//         if (key.startsWith('$')) {
//             return next(
//                 new ExpressError(
//                     400,
//                     'Update operators are not allowed in product form data.'
//                 )
//             );
//         }
//     }

//     next();
// };

// // Super Admin: paginated product list for the SEO editor.
// exports.getSeoProducts = wrapAsync(async (req, res) => {
//     const page = Math.max(
//         1,
//         parseInt(req.query.page, 10) || 1
//     );

//     const limit = 20;

//     const search =
//         typeof req.query.search === 'string'
//             ? req.query.search.trim()
//             : '';

//     if (search.length > 200) {
//         throw new ExpressError(
//             400,
//             'Search must be 200 characters or fewer.'
//         );
//     }

//     const filter = {};

//     if (search) {
//         const escapedSearch = search.replace(
//             /[.*+?^${}()|[\]\\]/g,
//             '\\$&'
//         );

//         filter.$or = [
//             {
//                 name: {
//                     $regex: escapedSearch,
//                     $options: 'i',
//                 },
//             },
//             {
//                 brand: {
//                     $regex: escapedSearch,
//                     $options: 'i',
//                 },
//             },
//             {
//                 category: {
//                     $regex: escapedSearch,
//                     $options: 'i',
//                 },
//             },
//         ];
//     }

//     const [products, total] = await Promise.all([
//         Product.find(filter)
//             .select(
//                 'name brand category isActive seoTitle seoDescription updatedAt'
//             )
//             .sort({ createdAt: -1, _id: -1 })
//             .skip((page - 1) * limit)
//             .limit(limit)
//             .lean(),

//         Product.countDocuments(filter),
//     ]);

//     res.set('Cache-Control', 'no-store');

//     res.status(200).json({
//         success: true,
//         products: products.map(productSeoResponse),
//         pagination: {
//             page,
//             limit,
//             total,
//             totalPages: Math.ceil(total / limit),
//         },
//     });
// });

// // Super Admin: load one product's SEO.
// exports.getProductSeo = wrapAsync(async (req, res) => {
//     validateProductId(req.params.id);

//     const product = await Product.findById(req.params.id)
//         .select(
//             'name brand category isActive seoTitle seoDescription updatedAt'
//         )
//         .lean();

//     if (!product) {
//         throw new ExpressError(404, 'Product not found.');
//     }

//     res.set('Cache-Control', 'no-store');

//     res.status(200).json({
//         success: true,
//         product: productSeoResponse(product),
//     });
// });

// // Super Admin: save SEO fields only.
// exports.updateProductSeo = wrapAsync(async (req, res) => {
//     validateProductId(req.params.id);

//     const body = req.body;

//     if (
//         !body ||
//         typeof body !== 'object' ||
//         Array.isArray(body)
//     ) {
//         throw new ExpressError(400, 'Invalid request body.');
//     }

//     const keys = Object.keys(body);

//     if (
//         keys.length === 0 ||
//         keys.some((key) => !SEO_FIELDS.includes(key))
//     ) {
//         throw new ExpressError(
//             400,
//             'Only seoTitle and seoDescription can be updated here.'
//         );
//     }

//     const changes = {};

//     for (const field of keys) {
//         if (typeof body[field] !== 'string') {
//             throw new ExpressError(
//                 400,
//                 `${field} must be text.`
//             );
//         }

//         const value = body[field].trim();
//         const maxLength =
//             field === 'seoTitle' ? 200 : 500;

//         if (value.length > maxLength) {
//             throw new ExpressError(
//                 400,
//                 `${field} must be ${maxLength} characters or fewer.`
//             );
//         }

//         changes[field] = value;
//     }

//     const product = await Product.findByIdAndUpdate(
//         req.params.id,
//         {
//             $set: changes,
//         },
//         {
//             new: true,
//             runValidators: true,
//         }
//     )
//         .select(
//             'name brand category isActive seoTitle seoDescription updatedAt'
//         )
//         .lean();

//     if (!product) {
//         throw new ExpressError(404, 'Product not found.');
//     }

//     res.set('Cache-Control', 'no-store');

//     res.status(200).json({
//         success: true,
//         message: 'Product SEO updated successfully.',
//         product: productSeoResponse(product),
//     });
// });

const mongoose = require('mongoose');
const Product = require('../models/ProductModel');
const wrapAsync = require('../utils/wrapAsync');
const ExpressError = require('../utils/expressError');

const SEO_FIELDS = [
  'metaTitle',
  'metaDescription',
  'focusKeyword',
  'keywords',
  'canonicalUrl',
];

const EDITOR_FIELDS = {
  seoTitle: 'metaTitle',
  seoDescription: 'metaDescription',
  focusKeyword: 'focusKeyword',
  keywords: 'keywords',
  canonicalUrl: 'canonicalUrl',
};

const PRODUCT_FIELDS =
  'name brand category isActive seoTitle seoDescription seo updatedAt';

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

function validateProductId(id) {
  if (
    typeof id !== 'string' ||
    !/^[a-fA-F0-9]{24}$/.test(id) ||
    !mongoose.Types.ObjectId.isValid(id)
  ) {
    throw new ExpressError(400, 'Invalid product ID.');
  }
}

function validateSeo(input) {
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input)
  ) {
    throw new ExpressError(400, 'SEO must be an object.');
  }

  if (
    Object.keys(input).some(
      key => !SEO_FIELDS.includes(key)
    )
  ) {
    throw new ExpressError(400, 'Unknown SEO field.');
  }

  const result = {};

  for (const field of Object.keys(input)) {
    if (field === 'keywords') {
      const list =
        typeof input[field] === 'string'
          ? input[field].split(',')
          : input[field];

      if (
        !Array.isArray(list) ||
        list.length > 50 ||
        list.some(
          value =>
            typeof value !== 'string' ||
            value.trim().length > 100
        )
      ) {
        throw new ExpressError(
          400,
          'Use at most 50 keywords, each up to 100 characters.'
        );
      }

      result.keywords = [
        ...new Set(
          list
            .map(value => value.trim())
            .filter(Boolean)
        ),
      ];

      continue;
    }

    if (typeof input[field] !== 'string') {
      throw new ExpressError(
        400,
        `${field} must be text.`
      );
    }

    const value = input[field].trim();

    const limit =
      field === 'metaDescription'
        ? 500
        : field === 'canonicalUrl'
          ? 2048
          : 200;

    if (value.length > limit) {
      throw new ExpressError(
        400,
        `${field} must be ${limit} characters or fewer.`
      );
    }

    if (field === 'canonicalUrl' && value) {
      let parsed;

      try {
        parsed = new URL(value);
      } catch {
        throw new ExpressError(
          400,
          'Canonical URL must be a full http:// or https:// URL.'
        );
      }

      if (
        !['http:', 'https:'].includes(parsed.protocol) ||
        parsed.username ||
        parsed.password ||
        parsed.hash
      ) {
        throw new ExpressError(
          400,
          'Canonical URL must use HTTP/HTTPS, without login details or a # fragment.'
        );
      }
    }

    result[field] = value;
  }

  return result;
}

function seoChanges(seo) {
  const changes = {};

  for (const [key, value] of Object.entries(seo)) {
    changes[`seo.${key}`] = value;
  }

  // Keep the existing SEO editor and public readers compatible.
  if (hasOwn(seo, 'metaTitle')) {
    changes.seoTitle = seo.metaTitle;
  }

  if (hasOwn(seo, 'metaDescription')) {
    changes.seoDescription = seo.metaDescription;
  }

  return changes;
}

function productSeoResponse(product) {
  return {
    _id: product._id,
    name: product.name,
    brand: product.brand || '',
    category: product.category || '',
    isActive: product.isActive,

    seoTitle:
      product.seo?.metaTitle ||
      product.seoTitle ||
      '',

    seoDescription:
      product.seo?.metaDescription ||
      product.seoDescription ||
      '',

    focusKeyword: product.seo?.focusKeyword || '',
    keywords: product.seo?.keywords || [],

    canonicalUrl:
      product.seo?.canonicalUrl ||
      `https://truee.in/product/${product._id}`,

    updatedAt: product.updatedAt,
  };
}

// Runs after upload.any(), on both create and update routes.
exports.rejectSeoInProductUpdate = (req, res, next) => {
  try {
    const body = req.body;

    if (!body || typeof body !== 'object') {
      return next();
    }

    for (const key of Object.keys(body)) {
      if (key.startsWith('$')) {
        throw new ExpressError(
          400,
          'Update operators are not allowed in product form data.'
        );
      }

      const root = key.split('.')[0];

      if (
        ['seoTitle', 'seoDescription'].includes(root)
      ) {
        throw new ExpressError(
          403,
          'Use the Super Admin SEO editor or the product form SEO section.'
        );
      }

      if (root === 'seo' && key !== 'seo') {
        throw new ExpressError(
          400,
          'Send SEO as a single object, not dotted fields.'
        );
      }
    }

    // Normal product edits can continue without an SEO payload.
    if (!hasOwn(body, 'seo')) {
      return next();
    }

    if (req.user?.role !== 'super-admin') {
      throw new ExpressError(
        403,
        'Only Super Admin can change product SEO.'
      );
    }

    let input = body.seo;

    if (typeof input === 'string') {
      try {
        input = JSON.parse(input);
      } catch {
        throw new ExpressError(
          400,
          'SEO contains invalid JSON.'
        );
      }
    }

    req.productSeo = validateSeo(input);
    req.productSeoChanges = seoChanges(req.productSeo);

    delete body.seo;

    next();
  } catch (err) {
    next(err);
  }
};

exports.getSeoProducts = wrapAsync(async (req, res) => {
  const page = Math.max(
    1,
    parseInt(req.query.page, 10) || 1
  );

  const limit = 20;

  const search =
    typeof req.query.search === 'string'
      ? req.query.search.trim()
      : '';

  if (search.length > 200) {
    throw new ExpressError(
      400,
      'Search must be 200 characters or fewer.'
    );
  }

  const filter = {};

  if (search) {
    const escaped = search.replace(
      /[.*+?^${}()|[\]\\]/g,
      '\\$&'
    );

    filter.$or = ['name', 'brand', 'category'].map(
      field => ({
        [field]: {
          $regex: escaped,
          $options: 'i',
        },
      })
    );
  }

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select(PRODUCT_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Product.countDocuments(filter),
  ]);

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    success: true,
    products: products.map(productSeoResponse),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
});

exports.getProductSeo = wrapAsync(async (req, res) => {
  validateProductId(req.params.id);

  const product = await Product.findById(req.params.id)
    .select(PRODUCT_FIELDS)
    .lean();

  if (!product) {
    throw new ExpressError(404, 'Product not found.');
  }

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    success: true,
    product: productSeoResponse(product),
  });
});

exports.updateProductSeo = wrapAsync(async (req, res) => {
  validateProductId(req.params.id);

  const body = req.body;

  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    throw new ExpressError(
      400,
      'Invalid request body.'
    );
  }

  const keys = Object.keys(body);

  if (
    !keys.length ||
    keys.some(key => !hasOwn(EDITOR_FIELDS, key))
  ) {
    throw new ExpressError(
      400,
      'Only seoTitle, seoDescription, focusKeyword, keywords and canonicalUrl can be updated here.'
    );
  }

  const input = {};

  for (const key of keys) {
    input[EDITOR_FIELDS[key]] = body[key];
  }

  const product = await Product.findByIdAndUpdate(
    req.params.id,
    {
      $set: seoChanges(validateSeo(input)),
    },
    {
      new: true,
      runValidators: true,
    }
  )
    .select(PRODUCT_FIELDS)
    .lean();

  if (!product) {
    throw new ExpressError(404, 'Product not found.');
  }

  res.set('Cache-Control', 'no-store');

  res.status(200).json({
    success: true,
    message: 'Product SEO updated successfully.',
    product: productSeoResponse(product),
  });
});