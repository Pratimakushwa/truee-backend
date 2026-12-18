

// const transporter = require('../config/mailConfig');
// const { baseLayout, ctaButton, FRONTEND_URL } = require('../templates/email/baseLayout');

// const getSender = (type = 'orders') => {
//   const map = {
//     orders: process.env.EMAIL_ORDERS_FROM || process.env.SMTP_FROM_EMAIL,
//     support: process.env.EMAIL_SUPPORT_FROM || process.env.SMTP_FROM_EMAIL,
//     help: process.env.EMAIL_HELP_FROM || process.env.SMTP_FROM_EMAIL,
//     admin: process.env.EMAIL_ADMIN_TO || process.env.SMTP_FROM_EMAIL,
//   };
//   return map[type] || process.env.SMTP_FROM_EMAIL;
// };

// const sendMail = async ({ to, subject, html, fromType = 'orders', replyTo }) => {
//   if (!process.env.SMTP_FROM_EMAIL || !process.env.SMTP_PASS || !to) return null;
//   try {
//     return await transporter.sendMail({
//       from: `"TRUEE" <${process.env.SMTP_FROM_EMAIL}>`,
//       to,
//       replyTo: replyTo || getSender('support'),
//       subject,
//       html,
//     });
//   } catch (err) {
//     console.error('Email send failed:', err.message);
//     return null;
//   }
// };

// // ⚡ LUXURY UI FIX: Bas Table ki styling premium ki hai
// const orderItemsTable = (order) => {
//   const rows = (order.orderItems || [])
//     .map(
//       (item) => `
//       <tr>
//         <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#111; font-size:14px; font-weight:500;">${item.name}</td>
//         <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#555; font-size:14px; text-align:center;">${item.quantity}</td>
//         <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#111; font-size:14px; font-weight:600; text-align:right;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
//       </tr>`
//     )
//     .join('');
  
//   return `
//     <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0; font-size:14px; border-collapse:collapse; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
//       <thead>
//         <tr>
//           <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:left;">Product</th>
//           <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:center;">Qty</th>
//           <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:right;">Amount</th>
//         </tr>
//       </thead>
//       <tbody>
//         ${rows}
//         <tr>
//           <td colspan="2" style="padding:20px 8px 12px; font-weight:600; text-align:right; color:#111; text-transform:uppercase; font-size:13px;">Total</td>
//           <td style="padding:20px 8px 12px; font-weight:800; text-align:right; color:#C8A253; font-size:18px;">₹${(order.payableAmount || order.totalAmount || 0).toLocaleString('en-IN')}</td>
//         </tr>
//       </tbody>
//     </table>`;
// };

// const sendOrderStatusEmail = async (order, user, statusLabel) => {
//   if (!user?.email) return null;
//   const orderId = order._id.toString().slice(-8).toUpperCase();
//   const body = `
//     <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
//       <p style="color:#555; font-size:15px;">Dear <strong style="color:#111;">${user.name || 'Customer'}</strong>,</p>
//       <p style="color:#555; font-size:15px;">Your order <strong style="color:#111;">#${orderId}</strong> status has been updated to:</p>
//       <p style="font-size:20px; font-weight:bold; color:#C8A253; margin:16px 0;">${statusLabel}</p>
//       ${orderItemsTable(order)}
//       ${ctaButton('Track Your Order', `${FRONTEND_URL}/profile/order/${order._id}`)}
//       <p style="color:#888; font-size:13px; margin-top:20px; text-align:center;">Questions? Contact us at <a href="mailto:${getSender('support')}" style="color:#C8A253; text-decoration:none;">${getSender('support')}</a></p>
//     </div>`;

//   return sendMail({
//     to: user.email,
//     subject: `TRUEE Order #${orderId} — ${statusLabel}`,
//     html: baseLayout({ title: `Order ${statusLabel}`, bodyContent: body }),
//     fromType: 'orders',
//   });
// };

// const sendOrderPlacedEmail = async (order, user) => {
//   if (!user?.email) return null;
//   const orderId = order._id.toString().slice(-8).toUpperCase();
//   const body = `
//     <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
//       <p style="color:#555; font-size:15px;">Dear <strong style="color:#111;">${user.name || 'Customer'}</strong>,</p>
//       <p style="color:#555; font-size:15px;">Thank you for shopping with TRUEE! Your order has been placed successfully.</p>
//       <div style="background:#f9f9f9; padding:15px; border-radius:8px; margin:20px 0;">
//         <p style="margin:0 0 8px 0; color:#555; font-size:14px;"><strong>Order ID:</strong> <span style="color:#111;">#${orderId}</span></p>
//         <p style="margin:0; color:#555; font-size:14px;"><strong>Payment:</strong> <span style="color:#111;">${order.paymentInfo?.paymentStatus || 'Pending'}</span></p>
//       </div>
//       ${orderItemsTable(order)}
//       ${ctaButton('View Order', `${FRONTEND_URL}/profile/order/${order._id}`)}
//       <p style="color:#888; font-size:13px; text-align:center; margin-top:20px;">GST invoice available upon delivery.</p>
//     </div>`;

//   await sendMail({
//     to: user.email,
//     subject: `TRUEE — Order Confirmed #${orderId}`,
//     html: baseLayout({ title: 'Order Confirmed', preheader: `Order #${orderId} confirmed`, bodyContent: body }),
//     fromType: 'orders',
//   });

//   // Notify admin
//   const adminTo = process.env.EMAIL_ADMIN_TO;
//   if (adminTo) {
//     await sendMail({
//       to: adminTo,
//       subject: `New Order #${orderId} — ₹${order.totalAmount}`,
//       html: baseLayout({
//         title: 'New Order',
//         bodyContent: `<p style="color:#555;">New order received from <strong style="color:#111;">${user.name}</strong> (<a href="mailto:${user.email}" style="color:#C8A253; text-decoration:none;">${user.email}</a>)</p>${orderItemsTable(order)}`,
//       }),
//       fromType: 'admin',
//     });
//   }
// };

// module.exports = {
//   sendMail,
//   sendOrderStatusEmail,
//   sendOrderPlacedEmail,
//   getSender,
// };



const transporter = require('../config/mailConfig');
const { baseLayout, ctaButton, FRONTEND_URL } = require('../templates/email/baseLayout');

const getSender = (type = 'orders') => {
  const map = {
    orders: process.env.EMAIL_ORDERS_FROM || process.env.SMTP_FROM_EMAIL,
    support: process.env.EMAIL_SUPPORT_FROM || process.env.SMTP_FROM_EMAIL,
    help: process.env.EMAIL_HELP_FROM || process.env.SMTP_FROM_EMAIL,
    admin: process.env.EMAIL_ADMIN_TO || process.env.SMTP_FROM_EMAIL,
  };
  return map[type] || process.env.SMTP_FROM_EMAIL;
};

const sendMail = async ({ to, bcc, subject, html, fromType = 'orders', replyTo }) => {
  if (!process.env.SMTP_FROM_EMAIL || !process.env.SMTP_PASS || !to) return null;
  try {
    return await transporter.sendMail({
      from: `"TRUEE" <${process.env.SMTP_FROM_EMAIL}>`,
      to,
      ...(bcc && { bcc }),
      replyTo: replyTo || getSender('support'),
      subject,
      html,
    });
  } catch (err) {
    console.error('Email send failed:', err.message);
    return null;
  }
};

// Order Items Table
const orderItemsTable = (order) => {
  const rows = (order.orderItems || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#111; font-size:14px; font-weight:500;">${item.name}</td>
        <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#555; font-size:14px; text-align:center;">${item.quantity}</td>
        <td style="padding:16px 8px; border-bottom:1px solid #f0f0f0; color:#111; font-size:14px; font-weight:600; text-align:right;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0; font-size:14px; border-collapse:collapse; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
      <thead>
        <tr>
          <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:left;">Product</th>
          <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:center;">Qty</th>
          <th style="padding:12px 8px; border-bottom:2px solid #e5e5e5; color:#888; font-size:12px; text-transform:uppercase; letter-spacing:1px; text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
        <tr>
          <td colspan="2" style="padding:20px 8px 12px; font-weight:600; text-align:right; color:#111; text-transform:uppercase; font-size:13px;">Total</td>
          <td style="padding:20px 8px 12px; font-weight:800; text-align:right; color:#C8A253; font-size:18px;">₹${(order.payableAmount || order.totalAmount || 0).toLocaleString('en-IN')}</td>
        </tr>
      </tbody>
    </table>`;
};

const sendOrderStatusEmail = async (order, user, statusLabel) => {
  if (!user?.email) return null;

  const orderId = order._id.toString().slice(-8).toUpperCase();

  const body = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
      <p style="color:#555; font-size:15px;">Dear <strong style="color:#111;">${user.name || 'Customer'}</strong>,</p>
      <p style="color:#555; font-size:15px;">Your order <strong style="color:#111;">#${orderId}</strong> status has been updated to:</p>
      <p style="font-size:20px; font-weight:bold; color:#C8A253; margin:16px 0;">${statusLabel}</p>
      ${orderItemsTable(order)}
      ${ctaButton('Track Your Order', `${FRONTEND_URL}/profile/order/${order._id}`)}
      <p style="color:#888; font-size:13px; margin-top:20px; text-align:center;">Questions? Contact us at <a href="mailto:${getSender('support')}" style="color:#C8A253; text-decoration:none;">${getSender('support')}</a></p>
    </div>`;

  return sendMail({
    to: user.email,
    subject: `TRUEE Order #${orderId} — ${statusLabel}`,
    html: baseLayout({ title: `Order ${statusLabel}`, bodyContent: body }),
    fromType: 'orders',
  });
};

const sendOrderPlacedEmail = async (order, user) => {
  if (!user?.email) return null;

  const orderId = order._id.toString().slice(-8).toUpperCase();

  const body = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
      <p style="color:#555; font-size:15px;">Dear <strong style="color:#111;">${user.name || 'Customer'}</strong>,</p>
      <p style="color:#555; font-size:15px;">Thank you for shopping with TRUEE! Your order has been placed successfully.</p>
      <div style="background:#f9f9f9; padding:15px; border-radius:8px; margin:20px 0;">
        <p style="margin:0 0 8px 0; color:#555; font-size:14px;"><strong>Order ID:</strong> <span style="color:#111;">#${orderId}</span></p>
        <p style="margin:0; color:#555; font-size:14px;"><strong>Payment:</strong> <span style="color:#111;">${order.paymentInfo?.paymentStatus || 'Pending'}</span></p>
      </div>
      ${orderItemsTable(order)}
      ${ctaButton('View Order', `${FRONTEND_URL}/profile/order/${order._id}`)}
      <p style="color:#888; font-size:13px; text-align:center; margin-top:20px;">GST invoice available upon delivery.</p>
    </div>`;

  // Customer Order Confirmation
  await sendMail({
    to: user.email,
    subject: `TRUEE — Order Confirmed #${orderId}`,
    html: baseLayout({
      title: 'Order Confirmed',
      preheader: `Order #${orderId} confirmed`,
      bodyContent: body,
    }),
    fromType: 'orders',
  });

  // Notify Admin + BCC Email
  const adminTo = process.env.EMAIL_ADMIN_TO;
  const adminBcc = process.env.EMAIL_ADMIN_BCC;

  if (adminTo) {
    await sendMail({
      to: adminTo,
      bcc: adminBcc,
      subject: `New Order #${orderId} — ₹${order.totalAmount}`,
      html: baseLayout({
        title: 'New Order',
        bodyContent: `<p style="color:#555;">New order received from <strong style="color:#111;">${user.name}</strong> (<a href="mailto:${user.email}" style="color:#C8A253; text-decoration:none;">${user.email}</a>)</p>${orderItemsTable(order)}`,
      }),
      fromType: 'admin',
    });
  }
};

module.exports = {
  sendMail,
  sendOrderStatusEmail,
  sendOrderPlacedEmail,
  getSender,
};
