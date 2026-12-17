// // backend/controllers/ThemeController.js
// const Theme = require('../models/Theme');

// // controllers/ThemeController.js

// const festivalColorDictionary = {
//   'Diwali': { 
//     navBg: '#1A0F00',        // Header ka background (Dark Brown)
//     btnBg: '#FF9933',        // Buttons ka background (Orange)
//     highlightText: '#FF9933' // "Lightning Deals" jese text (Orange)
//   },
//   'Christmas': { 
//     navBg: '#050D0A', 
//     btnBg: '#D32F2F', 
//     highlightText: '#D32F2F' 
//   },
//   'Default': { 
//     navBg: '#0A0A0A',        // Normal dino mein Black Header
//     btnBg: '#C8A253',        // Normal dino mein Gold Buttons
//     highlightText: '#C8A253' // Normal dino mein Gold Text
//   }
// };


// // 1. Theme fetch karne ka logic
// module.exports.getActiveTheme = async (req, res) => {
//   try {
//     const today = new Date();
//     const activeTheme = await Theme.findOne({
//       isActive: true,
//       startDate: { $lte: today },
//       endDate: { $gte: today }
//     });

//     if (activeTheme) {
//       const colors = festivalColorDictionary[activeTheme.festivalName] || festivalColorDictionary['Default'];
//       return res.status(200).json({
//         success: true,
//         data: {
//           ...activeTheme._doc,
//           colors: colors
//         }
//       });
//     }

//     res.status(200).json({ success: true, data: null });
//   } catch (error) {
//     res.status(500).json({ success: false, message: "Server Error" });
//   }
// };

// // ⚡ 2. NAYA: Theme create karne ka logic (Jo missing tha) ⚡
// module.exports.createTheme = async (req, res) => {
//   try {
//     const { campaignName, festivalName, startDate, endDate } = req.body;

//     // Validation
//     if (!campaignName || !festivalName || !startDate || !endDate) {
//       return res.status(400).json({ success: false, message: "All fields are required" });
//     }

//     const newTheme = new Theme({
//       campaignName,
//       festivalName,
//       startDate,
//       endDate,
//       isActive: true
//     });

//     await newTheme.save();
    
//     res.status(201).json({ 
//       success: true, 
//       message: "Theme successfully scheduled!",
//       data: newTheme 
//     });
//   } catch (error) {
//     console.error("Create Theme Error:", error);
//     res.status(500).json({ success: false, message: error.message });
//   }
// };

const mongoose = require('mongoose');
const { randomUUID } = require('crypto');
const sharp = require('sharp');

const {
  PutObjectCommand,
  DeleteObjectCommand,
} = require('@aws-sdk/client-s3');

const Theme = require('../models/Theme');
const r2 = require('../config/cloudConfig');

const positions = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
];

const colors = {
  Diwali: {
    navBg: '#1A0F00',
    btnBg: '#FF9933',
    highlightText: '#FF9933',
  },

  Christmas: {
    navBg: '#050D0A',
    btnBg: '#D32F2F',
    highlightText: '#D32F2F',
  },

  Default: {
    navBg: '#0A0A0A',
    btnBg: '#C8A253',
    highlightText: '#C8A253',
  },
};

function bad(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

function validId(id) {
  if (
    !/^[a-f\d]{24}$/i.test(id || '') ||
    !mongoose.Types.ObjectId.isValid(id)
  ) {
    bad('Invalid campaign ID.');
  }
}

function text(value, label, max) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.trim().length > max
  ) {
    bad(
      `${label} is required (maximum ${max} characters).`
    );
  }

  return value.trim();
}

function date(value) {
  if (
    value === null ||
    value === '' ||
    value === undefined
  ) {
    return null;
  }

  if (
    typeof value !== 'string' ||
    !/(Z|[+-]\d{2}:\d{2})$/i.test(value)
  ) {
    bad('Dates must include a time zone.');
  }

  const parsed = new Date(value);

  if (!Number.isFinite(parsed.getTime())) {
    bad('Invalid date.');
  }

  return parsed;
}

function number(value, min, max, fallback) {
  if (value === undefined) {
    return fallback;
  }

  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  ) {
    bad(`Settings must be between ${min} and ${max}.`);
  }

  return value;
}

function uploadBase() {
  const raw = String(
    process.env.R2_PUBLIC_URL || ''
  ).replace(/\/+$/, '');

  let parsed;

  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(
      'R2 public URL is not configured.'
    );
  }

  if (
    parsed.protocol !== 'https:' ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash
  ) {
    throw new Error(
      'R2 public URL must use HTTPS.'
    );
  }

  return raw;
}

function imageUrl(value) {
  if (
    typeof value !== 'string' ||
    value.length > 2048
  ) {
    bad('Invalid decoration image.');
  }

  const prefix =
    `${uploadBase()}/Themes/Decorations/`;

  if (
    !value.startsWith(prefix) ||
    !/^[a-f\d-]+\.(png|jpg|webp|gif)$/i.test(
      value.slice(prefix.length)
    )
  ) {
    bad(
      'Upload a decoration image using this page.'
    );
  }

  return value;
}

function animationSettings(value) {
  if (value === undefined) return undefined;

  if (
    !value ||
    typeof value !== 'object' ||
    Array.isArray(value)
  ) {
    bad('Invalid animation settings.');
  }

  const allowed = [
    'enabled',
    'type',
    'target',
    'density',
    'speed',
    'showOnMobile',
    'santa',
    'santaImageUrl',
  ];

  if (Object.keys(value).some((key) => !allowed.includes(key))) {
    bad('Unknown animation setting.');
  }

  if (
    typeof value.enabled !== 'boolean' ||
    typeof value.showOnMobile !== 'boolean' ||
    typeof value.santa !== 'boolean'
  ) {
    bad('Animation switches must be true or false.');
  }

  if (
    !['snow', 'sparkles', 'confetti'].includes(value.type) ||
    !['hero', 'header', 'both'].includes(value.target)
  ) {
    bad('Choose a valid animation and location.');
  }

  return {
    enabled: value.enabled,
    type: value.type,
    target: value.target,
    density: number(value.density, 10, 80, 35),
    speed: number(value.speed, 0.5, 2, 1),
    showOnMobile: value.showOnMobile,
    santa: value.santa,
    santaImageUrl:
      value.santaImageUrl === undefined ||
      value.santaImageUrl === ''
        ? ''
        : imageUrl(value.santaImageUrl),
  };
}

function payload(body) {
  if (
    !body ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    bad('Invalid campaign data.');
  }

  const allowed = [
    'campaignName',
    'festivalName',
    'startDate',
    'endDate',
    'isActive',
    'decorations',
    'animation',
  ];

  if (
    Object.keys(body).some(
      (key) => !allowed.includes(key)
    )
  ) {
    bad('Unknown campaign field.');
  }

  if (
    typeof body.isActive !== 'boolean'
  ) {
    bad('Active must be true or false.');
  }

  const decorations =
    body.decorations === undefined
      ? []
      : body.decorations;

  if (
    !Array.isArray(decorations) ||
    decorations.length > 8
  ) {
    bad(
      'You can add up to 8 decoration images.'
    );
  }

  const startDate = date(body.startDate);
  const endDate = date(body.endDate);

  if (
    startDate &&
    endDate &&
    startDate >= endDate
  ) {
    bad(
      'End time must be after start time.'
    );
  }

  if (
    body.isActive &&
    endDate &&
    endDate <= new Date()
  ) {
    bad(
      'Change the end time before activating an expired campaign.'
    );
  }

  return {
    campaignName: text(
      body.campaignName,
      'Campaign name',
      120
    ),

    festivalName: text(
      body.festivalName,
      'Festival name',
      80
    ),

    startDate,
    endDate,

    isActive: body.isActive,

    ...(body.animation === undefined
      ? {}
      : {
          animation:
            animationSettings(
              body.animation
            ),
        }),

    decorations: decorations.map(
      (item) => {
        if (
          !item ||
          typeof item !== 'object' ||
          Array.isArray(item)
        ) {
          bad('Invalid image settings.');
        }

        if (
          !['hero', 'header'].includes(
            item.target
          ) ||
          !positions.includes(
            item.position
          )
        ) {
          bad(
            'Choose a valid image location.'
          );
        }

        if (
          typeof item.showOnMobile !==
          'boolean'
        ) {
          bad(
            'Choose mobile visibility.'
          );
        }

        return {
          imageUrl:
            imageUrl(item.imageUrl),

          target: item.target,
          position: item.position,

          width: number(
            item.width,
            24,
            500,
            140
          ),

          mobileWidth: number(
            item.mobileWidth,
            24,
            200,
            64
          ),

          opacity: number(
            item.opacity,
            10,
            100,
            100
          ),

          showOnMobile:
            item.showOnMobile,
        };
      }
    ),
  };
}

function failure(res, error) {
  console.error(
    'Theme error:',
    error.message
  );

  return res
    .status(error.status || 500)
    .json({
      success: false,

      message: error.status
        ? error.message
        : 'Theme could not be saved. Check backend configuration.',
    });
}

exports.getActiveTheme = async (
  req,
  res
) => {
  try {
    res.set(
      'Cache-Control',
      'no-store'
    );

    const theme =
      await Theme.findOne({
        isActive: true,
      })
        .sort({
          updatedAt: -1,
          _id: -1,
        })
        .lean();

    const now = Date.now();

    const visible =
      theme &&
      (
        !theme.startDate ||
        new Date(
          theme.startDate
        ).getTime() <= now
      ) &&
      (
        !theme.endDate ||
        new Date(
          theme.endDate
        ).getTime() > now
      );

    return res.json({
      success: true,

      data: visible
        ? {
            ...theme,

            colors:
              colors[
                theme.festivalName
              ] || colors.Default,
          }
        : null,
    });
  } catch (error) {
    return failure(res, error);
  }
};

exports.getThemes = async (
  req,
  res
) => {
  try {
    res.set(
      'Cache-Control',
      'no-store'
    );

    const themes =
      await Theme.find()
        .sort({
          updatedAt: -1,
          _id: -1,
        })
        .limit(100)
        .lean();

    return res.json({
      success: true,
      data: themes,
    });
  } catch (error) {
    return failure(res, error);
  }
};

exports.createTheme = async (
  req,
  res
) => {
  try {
    const changes =
      payload(req.body);

    const theme =
      await Theme.create(changes);

    if (changes.isActive) {
      await Theme.updateMany(
        {
          _id: {
            $ne: theme._id,
          },

          isActive: true,
        },
        {
          $set: {
            isActive: false,
          },
        }
      );
    }

    return res.status(201).json({
      success: true,
      message: 'Campaign saved.',
      data: theme,
    });
  } catch (error) {
    return failure(res, error);
  }
};

exports.updateTheme = async (
  req,
  res
) => {
  try {
    validId(req.params.id);

    const changes =
      payload(req.body);

    const theme =
      await Theme.findByIdAndUpdate(
        req.params.id,

        {
          $set: changes,
        },

        {
          new: true,
          runValidators: true,
        }
      );

    if (!theme) {
      return res.status(404).json({
        success: false,

        message:
          'Campaign not found.',
      });
    }

    if (changes.isActive) {
      await Theme.updateMany(
        {
          _id: {
            $ne: theme._id,
          },

          isActive: true,
        },
        {
          $set: {
            isActive: false,
          },
        }
      );
    }

    return res.json({
      success: true,

      message:
        'Campaign updated.',

      data: theme,
    });
  } catch (error) {
    return failure(res, error);
  }
};

exports.setThemeStatus = async (
  req,
  res
) => {
  try {
    validId(req.params.id);

    if (
      !req.body ||
      typeof req.body.isActive !==
        'boolean' ||
      Object.keys(
        req.body
      ).length !== 1
    ) {
      bad(
        'Send only the Active setting.'
      );
    }

    const theme =
      await Theme.findById(
        req.params.id
      );

    if (!theme) {
      return res.status(404).json({
        success: false,

        message:
          'Campaign not found.',
      });
    }

    if (
      req.body.isActive &&
      theme.endDate &&
      theme.endDate <=
        new Date()
    ) {
      bad(
        'Edit the expired end time before switching ON.'
      );
    }

    theme.isActive =
      req.body.isActive;

    await theme.save();

    if (theme.isActive) {
      await Theme.updateMany(
        {
          _id: {
            $ne: theme._id,
          },

          isActive: true,
        },
        {
          $set: {
            isActive: false,
          },
        }
      );
    }

    return res.json({
      success: true,
      data: theme,
    });
  } catch (error) {
    return failure(res, error);
  }
};

// Your supplied Illustrator SVGs contain
// one embedded PNG. Extract that artwork.
function embeddedSvgImage(buffer) {
  const source =
    buffer.toString('utf8');

  if (!/<svg\b/i.test(source)) {
    bad(
      'The SVG file is invalid.'
    );
  }

  const images =
    source.match(/<image\b/gi) ||
    [];

  const matches = [
    ...source.matchAll(
      /\b(?:xlink:)?href\s*=\s*(["'])data:image\/png;base64,([A-Za-z0-9+/=\s]+)\1/gi
    ),
  ];

  if (
    images.length !== 1 ||
    matches.length !== 1
  ) {
    bad(
      'This SVG format is not supported. Export it as transparent PNG or WebP.'
    );
  }

  const encoded =
    matches[0][2].replace(
      /\s/g,
      ''
    );

  if (
    !encoded ||
    encoded.length % 4 !== 0 ||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(
      encoded
    )
  ) {
    bad(
      'Invalid embedded SVG image.'
    );
  }

  const png = Buffer.from(
    encoded,
    'base64'
  );

  const signature = Buffer.from([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
  ]);

  if (
    png.length < 8 ||
    !png
      .subarray(0, 8)
      .equals(signature)
  ) {
    bad(
      'Invalid embedded PNG image.'
    );
  }

  return png;
}

exports.uploadDecoration = async (
  req,
  res
) => {
  let uploadedKey;

  try {
    if (
      !req.file?.buffer?.length
    ) {
      bad(
        'Choose an image to upload.'
      );
    }

    if (
      !process.env.R2_BUCKET_NAME
    ) {
      throw new Error(
        'R2 bucket is not configured.'
      );
    }

    const base = uploadBase();

    const svgUpload =
      /\.svg$/i.test(
        req.file.originalname ||
          ''
      ) ||
      req.file.mimetype ===
        'image/svg+xml' ||
      /<svg\b/i.test(
        req.file.buffer
          .subarray(0, 4096)
          .toString('utf8')
      );

    const input = svgUpload
      ? embeddedSvgImage(
          req.file.buffer
        )
      : req.file.buffer;

    let metadata;

    try {
      metadata = await sharp(
        input,
        {
          limitInputPixels:
            16000000,
        }
      ).metadata();
    } catch {
      bad(
        'The uploaded file is not a valid image.'
      );
    }

    const types = {
      png: [
        'png',
        'image/png',
      ],

      jpeg: [
        'jpg',
        'image/jpeg',
      ],

      webp: [
        'webp',
        'image/webp',
      ],

      gif: [
        'gif',
        'image/gif',
      ],
    };

    if (
      !types[metadata.format]
    ) {
      bad(
        'Choose a PNG, JPG, WebP or GIF image.'
      );
    }

    let [
      extension,
      contentType,
    ] = types[metadata.format];

    let imageBuffer = input;

    if (svgUpload) {
      try {
        imageBuffer =
          await sharp(
            input,
            {
              limitInputPixels:
                16000000,
            }
          )
            .webp({
              quality: 90,
            })
            .toBuffer();
      } catch {
        bad(
          'This SVG image could not be processed.'
        );
      }

      extension = 'webp';
      contentType =
        'image/webp';
    }

    const key =
      `Themes/Decorations/${randomUUID()}.${extension}`;

    await r2.send(
      new PutObjectCommand({
        Bucket:
          process.env.R2_BUCKET_NAME,

        Key: key,

        Body:
          imageBuffer,

        ContentType:
          contentType,

        CacheControl:
          'public, max-age=31536000, immutable',
      })
    );

    uploadedKey = key;

    return res.status(201).json({
      success: true,

      imageUrl:
        `${base}/${key}`,
    });
  } catch (error) {
    if (uploadedKey) {
      await r2
        .send(
          new DeleteObjectCommand({
            Bucket:
              process.env.R2_BUCKET_NAME,

            Key:
              uploadedKey,
          })
        )
        .catch(() => {});
    }

    return failure(res, error);
  }
};