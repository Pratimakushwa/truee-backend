

// const User = require('../models/userModel');
// const Cart = require('../models/cartModel');
// const Coupon = require('../models/Coupon'); 
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');
// const wrapAsync = require('../utils/wrapAsync');
// const ExpressError = require('../utils/expressError');

// const otpGenerator = require('otp-generator');
// const sendEmail = require('../utils/sendEmail');

// // // ⚡ 1. Bloom Filter Import ⚡
// // const { emailFilter } = require('../utils/bloomFilter'); 

// const FRONTEND_URL = process.env.VITE_FRONTEND_URL || 'https://truee.in';
// const LOGO_URL = process.env.EMAIL_LOGO_URL || `${FRONTEND_URL}/Truee_Luxury_Logo.png`;

// const verifyGoogleRecaptcha = async (token) => {
//   if (!token) return false;
  
//   const secretKey = process.env.GOOGLE_RECAPTCHA_SECRET;
//   const verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';
  
//   const formData = new URLSearchParams();
//   formData.append('secret', secretKey);
//   formData.append('response', token);

//   try {
//     const response = await fetch(verifyUrl, {
//       method: 'POST',
//       body: formData,
//       headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
//     });
    
//     const data = await response.json();
//     return data.success; 
//   } catch (err) {
//     console.error('reCAPTCHA verification error:', err);
//     return false;
//   }
// };

// exports.login = wrapAsync(async (req, res) => {
//   const { email, password, captchaToken } = req.body;

//   if (!email || !password) {
//     throw new ExpressError(400, 'Email and password are required.');
//   }

//   if (!captchaToken) {
//     throw new ExpressError(400, 'Security captcha token is missing.');
//   }
  
//   const isCaptchaValid = await verifyGoogleRecaptcha(captchaToken);
//   if (!isCaptchaValid) {
//     throw new ExpressError(400, 'reCAPTCHA verification failed. Are you a bot?');
//   }

//   const user = await User.findOne({ email });
//   if (!user) {
//     throw new ExpressError(404, 'User not found.');
//   }

//   if (!user.isActive) {
//     throw new ExpressError(403, 'This account has been suspended.');
//   }

//   const isMatch = await bcrypt.compare(password, user.password);
//   if (!isMatch) {
//     throw new ExpressError(400, 'Invalid credentials.');
//   }

//   // ⚡ UPDATED: 30 Days Expiry
//   const token = jwt.sign(
//     { id: user._id, role: user.role },
//     process.env.JWT_SECRET,
//     { expiresIn: '30d' }
//   );

//   const cookieOptions = {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === 'production',
//     sameSite: 'lax',
//     maxAge: 1000 * 60 * 60 * 24 * 30, // 30 Days
//     path: '/'
//   };
//   res.cookie('token', token, cookieOptions);
//   console.log('✅ Token cookie set:', { userId: user._id, role: user.role });

//   const guestId = req.headers['x-guest-id'];
//   if (guestId) {
//     const guestCart = await Cart.findOne({ guestId: guestId });
//     if (guestCart) {
//       const userCart = await Cart.findOne({ user: user._id });
      
//       if (userCart) {
//         userCart.items.push(...guestCart.items);
//         await userCart.save();
//         await Cart.findByIdAndDelete(guestCart._id);
//       } else {
//         guestCart.guestId = null;
//         guestCart.user = user._id;
//         await guestCart.save();
//       }
//     }
//   }

//   res.status(200).json({
//     success: true,
//     token: token,
//     user: {
//       id: user._id,
//       name: user.name,
//       email: user.email,
//       role: user.role,
//       isFirstLogin: user.isFirstLogin
//     }
//   });
// });

// exports.getProfile = wrapAsync(async (req, res) => {
//     const userId = req.user?.id || req.user?._id;
//     const user = await User.findById(userId);
    
//     if (!user) {
//         throw new ExpressError(404, 'User not found.');
//     }
    
//     res.status(200).json({
//         success: true,
//         user: {
//             _id: user._id,
//             name: user.name,
//             email: user.email,
//             role: user.role,
//             phone: user.phone,
//             addresses: user.addresses || [],
//             coupons: user.coupons || [] 
//         }
//     });
// });

// exports.registerCustomer = wrapAsync(async (req, res) => {
//   const { name, email, password, phone, captchaToken } = req.body;

//   if (!name || !email || !password) {
//     throw new ExpressError(400, 'Name, email, and password are required.');
//   }

//   if (!captchaToken) {
//     throw new ExpressError(400, 'Security captcha token is missing.');
//   }
  
//   const isCaptchaValid = await verifyGoogleRecaptcha(captchaToken);
//   if (!isCaptchaValid) {
//     throw new ExpressError(400, 'reCAPTCHA verification failed. Are you a bot?');
//   }

//   // ⚡ 2. BLOOM FILTER CHECK LOGIC ⚡
//   // if (emailFilter.has(email)) {
//   //   // Agar filter ko lagta hai ki email hai, sirf tabhi DB check karo
//   //   const existingUser = await User.findOne({ email });
//   //   if (existingUser) {
//   //     throw new ExpressError(400, 'Email is already registered.');
//   //   }
//   // }
  
//   const existingUser = await User.findOne({ email });
//   if (existingUser) {
//     throw new ExpressError(400, 'Email is already registered.');
//   }

//   const salt = await bcrypt.genSalt(10);
//   const hashedPassword = await bcrypt.hash(password, salt);

 
//   // Check only active welcome/first-order coupons
//   const adminCoupon = await Coupon.findOne({
//     $or: [
//       { code: 'WELCOME500' },
//       { isFirstOrderOnly: true }
//     ],
//     status: 'Active'
//   });

//   // Assign coupon only if admin has activated one
//   const userCoupons = adminCoupon
//     ? [{ code: adminCoupon.code, status: 'Available' }]
//     : [];

//   const newUser = new User({
//     name,
//     email,
//     password: hashedPassword,
//     phone,
//     role: 'customer',
//     isFirstLogin: false,
//     coupons: userCoupons
//   });

//   await newUser.save();


//   // ⚡ 3. Add new user email to Bloom Filter ⚡
//   // emailFilter.add(email);

//   const guestId = req.headers['x-guest-id'];
//   if (guestId) {
//     const guestCart = await Cart.findOne({ guestId: guestId });
//     if (guestCart) {
//       guestCart.guestId = null;
//       guestCart.user = newUser._id;
//       await guestCart.save();
//     }
//   }

//   // ⚡ UPDATED: 30 Days Expiry
//   const token = jwt.sign(
//     { id: newUser._id, role: newUser.role },
//     process.env.JWT_SECRET,
//     { expiresIn: '30d' }
//   );

//   const cookieOptions = {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === 'production',
//     sameSite: 'lax',
//     maxAge: 1000 * 60 * 60 * 24 * 30, // 30 Days
//     path: '/'
//   };
//   res.cookie('token', token, cookieOptions);

//   res.status(201).json({
//     success: true,
//     message: 'Registration successful.',
//     token: token,
//     user: {
//       id: newUser._id,
//       name: newUser.name,
//       email: newUser.email,
//       role: newUser.role,
//       coupons: newUser.coupons 
//     }
//   });
// });

// exports.updateFirstPassword = wrapAsync(async (req, res) => {
//   const { currentPassword, newPassword } = req.body;
    
//   if (!currentPassword || !newPassword) {
//     throw new ExpressError(400, 'Current password and new password are required.');
//   }

//   const user = await User.findById(req.user.id);
//   if (!user) {
//     throw new ExpressError(404, 'User not found.');
//   }

//   const isMatch = await bcrypt.compare(currentPassword, user.password);
//   if (!isMatch) {
//     throw new ExpressError(400, 'Current password is incorrect.');
//   }

//   const salt = await bcrypt.genSalt(10);
//   user.password = await bcrypt.hash(newPassword, salt);
//   user.isFirstLogin = false;
//   await user.save();

//   res.status(200).json({
//     success: true,
//     message: 'Password successfully updated. You may now access the dashboard.'
//   });
// });

// exports.logout = wrapAsync(async (req, res) => {
//   res.cookie('token', 'none', {
//     expires: new Date(Date.now() + 10 * 1000),
//     httpOnly: true,
//   });

//   res.status(200).json({
//     success: true,
//     message: 'User logged out successfully'
//   });
// });

// exports.forgotPassword = wrapAsync(async (req, res) => {
//   const { email } = req.body;
  
//   const user = await User.findOne({ email });
//   if (!user) {
//     throw new ExpressError(404, 'Email Not Registered');
//   }

//   const otp = otpGenerator.generate(6, { 
//     upperCaseAlphabets: false, 
//     specialChars: false, 
//     lowerCaseAlphabets: false 
//   });

//   user.otp = otp;
//   user.otpExpire = Date.now() + 10 * 60 * 1000; 
//   await user.save({ validateBeforeSave: false });

//   const emailHTML = `
//     <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f3f4f6; padding: 50px 15px; width: 100%; margin: 0; box-sizing: border-box;">
//       <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.08); margin: auto;">
        
//         <!-- Header -->
//         <tr>
//           <td align="center" style="background-color: #0a0a0a; padding: 35px 20px; border-bottom: 3px solid #C8A253;">
//             <a href="${FRONTEND_URL}" style="text-decoration: none; display: inline-block;">
//               <img src="${LOGO_URL}" alt="TRUEE" width="60" style="width: 60px !important; max-width: 60px; height: auto; display: block; border: 0;" />
//             </a>
//               <h1 style="color: #C8A253; font-size: 28px; letter-spacing: 4px; margin: 0; font-family: 'Helvetica Neue', Arial, sans-serif;">TRUEE LUXURY</h1>
//           </td>
//         </tr>
        
//         <!-- Body Content -->
//         <tr>
//           <td style="padding: 45px 40px; color: #333333;">
//             <h2 style="font-size: 22px; font-weight: 600; margin: 0 0 20px; color: #111111; letter-spacing: -0.3px;">Reset Your Password</h2>
            
//             <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px; color: #555555;">Dear <strong>${user.name}</strong>,</p>
            
//             <p style="font-size: 15px; line-height: 1.6; margin: 0 0 35px; color: #555555;">
//               We received a request to reset the password associated with your Truee account. Please use the One-Time Password (OTP) below to proceed securely.
//             </p>

//             <!-- Stylish OTP Box -->
//             <div style="background-color: #fafafa; border: 1px solid #eaeaea; border-radius: 8px; padding: 25px; text-align: center; margin-bottom: 25px;">
//               <span style="font-size: 38px; font-weight: 600; letter-spacing: 12px; color: #C8A253; display: block; margin-left: 12px;">${otp}</span>
//             </div>

//             <p style="font-size: 14px; color: #444444; margin: 0 0 30px; text-align: center; font-weight: 500;">
//               This code is valid for exactly <span style="color: #C8A253;">10 minutes</span>.
//             </p>

//             <!-- Minimal Security Warning -->
//             <div style="background-color: #fefdfa; border-left: 3px solid #C8A253; padding: 16px 20px; margin-bottom: 30px;">
//               <p style="font-size: 13px; color: #8a6d3b; margin: 0 0 6px 0; font-weight: 600;">Security Note:</p>
//               <p style="font-size: 13px; color: #666666; margin: 0; line-height: 1.5;">
//                 Do not share this code with anyone. Truee will never ask for your OTP via phone, email, or SMS.
//               </p>
//             </div>

//             <p style="font-size: 13px; color: #888888; line-height: 1.6; margin: 0;">
//               If you did not request a password reset, please safely ignore this email. Your account remains secure.
//             </p>
//           </td>
//         </tr>
        
//         <!-- Contact Section -->
//         <tr>
//           <td style="background-color: #fdfdfd; border-top: 1px solid #eeeeee; padding: 25px 40px;">
//             <p style="font-size: 13px; color: #666666; margin: 0 0 8px 0;">
//               <strong>Need help?</strong> Contact us at <a href="mailto:support@trueeluxury.com" style="color: #C8A253; text-decoration: none;">support@trueeluxury.com</a>
//             </p>
//           </td>
//         </tr>

//         <!-- Footer -->
//         <tr>
//           <td align="center" style="background-color: #0a0a0a; padding: 20px;">
//             <p style="font-size: 11px; color: #777777; margin: 0; letter-spacing: 1px; text-transform: uppercase;">
//               &copy; ${new Date().getFullYear()} TRUEE LUXURY. ALL RIGHTS RESERVED.
//             </p>
//           </td>
//         </tr>

//       </table>
//     </div>
//   `;

//   try {
//     await sendEmail({
//       email: user.email,
//       subject: 'Action Required: Reset Your Truee Password', 
//       message: `Your OTP is ${otp}`, 
//       html: emailHTML 
//     });

//     res.status(200).json({ success: true, message: `OTP sent to ${user.email}` });
//   } catch (err) {
//     user.otp = null;
//     user.otpExpire = null;
//     await user.save({ validateBeforeSave: false });
//     console.error("Email send error:", err);
//     throw new ExpressError(500, 'Email could not be sent');
//   }
// });

// exports.verifyOTP = wrapAsync(async (req, res) => {
//   const { email, otp } = req.body;

//   const user = await User.findOne({ email });
//   if (!user) {
//     throw new ExpressError(404, 'User not found');
//   }

//   if (user.otp !== otp) {
//     throw new ExpressError(400, 'Invalid OTP');
//   }
  
//   if (user.otpExpire < Date.now()) {
//     throw new ExpressError(400, 'OTP has expired. Please request a new one.');
//   }

//   res.status(200).json({ success: true, message: 'OTP Verified Successfully!' });
// });

// exports.resetPassword = wrapAsync(async (req, res) => {
//   const { email, password } = req.body;

//   const user = await User.findOne({ email });
//   if (!user) {
//     throw new ExpressError(404, 'User not found');
//   }

//   const salt = await bcrypt.genSalt(10);
//   const hashedPassword = await bcrypt.hash(password, salt);

//   user.password = hashedPassword;
//   user.otp = null;
//   user.otpExpire = null;
  
//   await user.save({ validateBeforeSave: false });

//   res.status(200).json({ success: true, message: 'Password Changed Successfully! You can now login.' });
// });

const User = require('../models/userModel');
const Cart = require('../models/cartModel');
const Coupon = require('../models/Coupon');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const wrapAsync = require('../utils/wrapAsync');
const ExpressError = require('../utils/expressError');

const otpGenerator = require('otp-generator');
const sendEmail = require('../utils/sendEmail');

// // ⚡ 1. Bloom Filter Import ⚡
// const { emailFilter } = require('../utils/bloomFilter');

const FRONTEND_URL = process.env.VITE_FRONTEND_URL || 'https://truee.in';
const LOGO_URL = process.env.EMAIL_LOGO_URL || `${FRONTEND_URL}/Truee_Luxury_Logo.png`;

const verifyGoogleRecaptcha = async (token) => {
  if (!token) return false;

  const secretKey = process.env.GOOGLE_RECAPTCHA_SECRET;
  const verifyUrl = 'https://www.google.com/recaptcha/api/siteverify';

  const formData = new URLSearchParams();
  formData.append('secret', secretKey);
  formData.append('response', token);

  try {
    const response = await fetch(verifyUrl, {
      method: 'POST',
      body: formData,
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });

    const data = await response.json();
    return data.success;
  } catch (err) {
    console.error('reCAPTCHA verification error:', err);
    return false;
  }
};

exports.login = wrapAsync(async (req, res) => {
  const { email, password, captchaToken } = req.body;

  if (!email || !password) {
    throw new ExpressError(400, 'Email and password are required.');
  }

  if (!captchaToken) {
    throw new ExpressError(400, 'Security captcha token is missing.');
  }

  const isCaptchaValid = await verifyGoogleRecaptcha(captchaToken);
  if (!isCaptchaValid) {
    throw new ExpressError(400, 'reCAPTCHA verification failed. Are you a bot?');
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new ExpressError(404, 'User not found.');
  }

  if (!user.isActive) {
    throw new ExpressError(403, 'This account has been suspended.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ExpressError(400, 'Invalid credentials.');
  }

  // ⚡ UPDATED: 30 Days Expiry
  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 30,
    path: '/'
  };

  res.cookie('token', token, cookieOptions);
  console.log('✅ Token cookie set:', { userId: user._id, role: user.role });

  const guestId = req.headers['x-guest-id'];

  if (guestId) {
    const guestCart = await Cart.findOne({ guestId: guestId });

    if (guestCart) {
      const userCart = await Cart.findOne({ user: user._id });

      if (userCart) {
        userCart.items.push(...guestCart.items);
        await userCart.save();
        await Cart.findByIdAndDelete(guestCart._id);
      } else {
        guestCart.guestId = null;
        guestCart.user = user._id;
        await guestCart.save();
      }
    }
  }

  res.status(200).json({
    success: true,
    token: token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isFirstLogin: user.isFirstLogin
    }
  });
});

exports.getProfile = wrapAsync(async (req, res) => {
  const userId = req.user?.id || req.user?._id;
  const user = await User.findById(userId);

  if (!user) {
    throw new ExpressError(404, 'User not found.');
  }

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      addresses: user.addresses || [],
      coupons: user.coupons || []
    }
  });
});


// ==========================================
// CUSTOMER REGISTRATION
// ==========================================

exports.registerCustomer = wrapAsync(async (req, res) => {
  const { name, email, password, phone, captchaToken } = req.body;

  if (!name || !email || !password) {
    throw new ExpressError(400, 'Name, email, and password are required.');
  }

  if (!captchaToken) {
    throw new ExpressError(400, 'Security captcha token is missing.');
  }

  const isCaptchaValid = await verifyGoogleRecaptcha(captchaToken);

  if (!isCaptchaValid) {
    throw new ExpressError(400, 'reCAPTCHA verification failed. Are you a bot?');
  }

  // ⚡ 2. BLOOM FILTER CHECK LOGIC ⚡
  // if (emailFilter.has(email)) {
  //   // Agar filter ko lagta hai ki email hai, sirf tabhi DB check karo
  //   const existingUser = await User.findOne({ email });
  //   if (existingUser) {
  //     throw new ExpressError(400, 'Email is already registered.');
  //   }
  // }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ExpressError(400, 'Email is already registered.');
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);


  // ⚡ DYNAMIC WELCOME COUPON FROM ADMIN PANEL ⚡
  // Sirf Active aur valid First Order coupon select hoga.

  const currentDate = new Date();

  const adminCoupon = await Coupon.findOne({
    isFirstOrderOnly: true,
    status: 'Active',
    startDate: { $lte: currentDate },
    expiryDate: { $gte: currentDate }
  }).sort({ createdAt: -1 });


  // User ko coupon assign karna
  const userCoupons = adminCoupon
    ? [{ code: adminCoupon.code, status: 'Available' }]
    : [];


  const newUser = new User({
    name,
    email,
    password: hashedPassword,
    phone,
    role: 'customer',
    isFirstLogin: false,
    coupons: userCoupons
  });

  await newUser.save();


  // ⚡ 3. Add new user email to Bloom Filter ⚡
  // emailFilter.add(email);

  const guestId = req.headers['x-guest-id'];

  if (guestId) {
    const guestCart = await Cart.findOne({ guestId: guestId });

    if (guestCart) {
      guestCart.guestId = null;
      guestCart.user = newUser._id;
      await guestCart.save();
    }
  }

  // ⚡ UPDATED: 30 Days Expiry
  const token = jwt.sign(
    { id: newUser._id, role: newUser.role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );

  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 * 30,
    path: '/'
  };

  res.cookie('token', token, cookieOptions);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    token: token,

    user: {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      coupons: newUser.coupons
    },

    // Admin Panel ka actual discount frontend ko bhejna
    welcomeCoupon: adminCoupon
      ? {
          name: adminCoupon.name,
          code: adminCoupon.code,
          discountType: adminCoupon.discountType,
          discountValue: adminCoupon.discountValue,
          maxDiscount: adminCoupon.maxDiscount,
          minOrderValue: adminCoupon.minOrderValue,
          description: adminCoupon.description
        }
      : null
  });
});


// ==========================================
// UPDATE FIRST PASSWORD
// ==========================================

exports.updateFirstPassword = wrapAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ExpressError(400, 'Current password and new password are required.');
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    throw new ExpressError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password);

  if (!isMatch) {
    throw new ExpressError(400, 'Current password is incorrect.');
  }

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);
  user.isFirstLogin = false;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password successfully updated. You may now access the dashboard.'
  });
});


// ==========================================
// LOGOUT
// ==========================================

exports.logout = wrapAsync(async (req, res) => {
  res.cookie('token', 'none', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true,
  });

  res.status(200).json({
    success: true,
    message: 'User logged out successfully'
  });
});


// ==========================================
// FORGOT PASSWORD
// ==========================================

exports.forgotPassword = wrapAsync(async (req, res) => {
  const { email } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ExpressError(404, 'Email Not Registered');
  }

  const otp = otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    specialChars: false,
    lowerCaseAlphabets: false
  });

  user.otp = otp;
  user.otpExpire = Date.now() + 10 * 60 * 1000;

  await user.save({ validateBeforeSave: false });

  const emailHTML = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f3f4f6; padding: 50px 15px; width: 100%; margin: 0; box-sizing: border-box;">
      <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 8px 30px rgba(0,0,0,0.08); margin: auto;">

        <!-- Header -->
        <tr>
          <td align="center" style="background-color: #0a0a0a; padding: 35px 20px; border-bottom: 3px solid #C8A253;">
            <a href="${FRONTEND_URL}" style="text-decoration: none; display: inline-block;">
              <img src="${LOGO_URL}" alt="TRUEE" width="60" style="width: 60px !important; max-width: 60px; height: auto; display: block; border: 0;" />
            </a>
            <h1 style="color: #C8A253; font-size: 28px; letter-spacing: 4px; margin: 0; font-family: 'Helvetica Neue', Arial, sans-serif;">TRUEE LUXURY</h1>
          </td>
        </tr>

        <!-- Body Content -->
        <tr>
          <td style="padding: 45px 40px; color: #333333;">
            <h2 style="font-size: 22px; font-weight: 600; margin: 0 0 20px; color: #111111; letter-spacing: -0.3px;">Reset Your Password</h2>

            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 20px; color: #555555;">Dear <strong>${user.name}</strong>,</p>

            <p style="font-size: 15px; line-height: 1.6; margin: 0 0 35px; color: #555555;">
              We received a request to reset the password associated with your Truee account. Please use the One-Time Password (OTP) below to proceed securely.
            </p>

            <!-- Stylish OTP Box -->
            <div style="background-color: #fafafa; border: 1px solid #eaeaea; border-radius: 8px; padding: 25px; text-align: center; margin-bottom: 25px;">
              <span style="font-size: 38px; font-weight: 600; letter-spacing: 12px; color: #C8A253; display: block; margin-left: 12px;">${otp}</span>
            </div>

            <p style="font-size: 14px; color: #444444; margin: 0 0 30px; text-align: center; font-weight: 500;">
              This code is valid for exactly <span style="color: #C8A253;">10 minutes</span>.
            </p>

            <!-- Minimal Security Warning -->
            <div style="background-color: #fefdfa; border-left: 3px solid #C8A253; padding: 16px 20px; margin-bottom: 30px;">
              <p style="font-size: 13px; color: #8a6d3b; margin: 0 0 6px 0; font-weight: 600;">Security Note:</p>
              <p style="font-size: 13px; color: #666666; margin: 0; line-height: 1.5;">
                Do not share this code with anyone. Truee will never ask for your OTP via phone, email, or SMS.
              </p>
            </div>

            <p style="font-size: 13px; color: #888888; line-height: 1.6; margin: 0;">
              If you did not request a password reset, please safely ignore this email. Your account remains secure.
            </p>
          </td>
        </tr>

        <!-- Contact Section -->
        <tr>
          <td style="background-color: #fdfdfd; border-top: 1px solid #eeeeee; padding: 25px 40px;">
            <p style="font-size: 13px; color: #666666; margin: 0 0 8px 0;">
              <strong>Need help?</strong> Contact us at <a href="mailto:support@trueeluxury.com" style="color: #C8A253; text-decoration: none;">support@trueeluxury.com</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td align="center" style="background-color: #0a0a0a; padding: 20px;">
            <p style="font-size: 11px; color: #777777; margin: 0; letter-spacing: 1px; text-transform: uppercase;">
              &copy; ${new Date().getFullYear()} TRUEE LUXURY. ALL RIGHTS RESERVED.
            </p>
          </td>
        </tr>

      </table>
    </div>
  `;

  try {
    await sendEmail({
      email: user.email,
      subject: 'Action Required: Reset Your Truee Password',
      message: `Your OTP is ${otp}`,
      html: emailHTML
    });

    res.status(200).json({ success: true, message: `OTP sent to ${user.email}` });

  } catch (err) {
    user.otp = null;
    user.otpExpire = null;

    await user.save({ validateBeforeSave: false });

    console.error("Email send error:", err);
    throw new ExpressError(500, 'Email could not be sent');
  }
});


// ==========================================
// VERIFY OTP
// ==========================================

exports.verifyOTP = wrapAsync(async (req, res) => {
  const { email, otp } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ExpressError(404, 'User not found');
  }

  if (user.otp !== otp) {
    throw new ExpressError(400, 'Invalid OTP');
  }

  if (user.otpExpire < Date.now()) {
    throw new ExpressError(400, 'OTP has expired. Please request a new one.');
  }

  res.status(200).json({
    success: true,
    message: 'OTP Verified Successfully!'
  });
});


// ==========================================
// RESET PASSWORD
// ==========================================

exports.resetPassword = wrapAsync(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (!user) {
    throw new ExpressError(404, 'User not found');
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  user.password = hashedPassword;
  user.otp = null;
  user.otpExpire = null;

  await user.save({ validateBeforeSave: false });

  res.status(200).json({
    success: true,
    message: 'Password Changed Successfully! You can now login.'
  });
});