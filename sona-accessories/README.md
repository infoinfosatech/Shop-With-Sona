# ShopWithSona — Full-stack jewellery store starter

A responsive React + Express + SQLite e-commerce starter inspired by the supplied ShopWithSona reference image.

## Included
- Customer storefront, category browsing, search, sorting and price filter
- Product details, wishlist, cart and checkout
- Customer registration/login, detailed order history and saved Home / Work / Other addresses
- Checkout address picker for previously saved customer addresses
- Admin customer profiles with lifetime spend, purchase history and saved address details
- Admin payment screenshot thumbnail previews with full-size review
- Manual UPI/COD demo payment selection and optional payment-proof image upload
- Order tracking by order code
- Customer return requests for delivered orders, with admin approval/rejection/completion controls
- Server-generated PDF invoice sent to the customer by WhatsApp, plus a new-order WhatsApp alert to the admin (requires Meta WhatsApp Cloud API and approved templates)
- Separate `/admin` portal with dashboard, product management, customer list and order/payment status management
- SQLite database created automatically and seeded with sample jewellery products

## Requirements
- Node.js 20 LTS (or newer LTS)
- npm

## Run locally
1. Extract this ZIP.
2. Open the extracted `sona-accessories` folder in VS Code.
3. Open Terminal in that folder.
4. Run `npm install`.
5. Copy `.env.example` to `.env`.
6. Change `JWT_SECRET` and `ADMIN_PASSWORD` in `.env`.
7. Set `VITE_WHATSAPP_NUMBER` to the store WhatsApp number in international format (digits only, e.g. `91XXXXXXXXXX`) and restart Vite.
8. Set your verified contact details and payment information before launch.
9. Run `npm run dev`.
10. Customer site: http://localhost:5173
11. Admin portal: http://localhost:5173/admin

The first server start creates `server/data/sona.sqlite` and a starter admin account using the values in `.env`.

## Admin login
Use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` values in your `.env` file. Defaults are shown in `.env.example`; change them before using the project beyond local testing.

## New customer and admin features
- Customers can manage saved delivery addresses from My Account and choose them during checkout.
- Admin customer profiles show order history, saved addresses, order count and verified purchase value.
- Admin order management displays uploaded payment proof previews for review.
- WhatsApp support appears once `VITE_WHATSAPP_NUMBER` is configured.
- Admin styling now uses a warm premium dashboard layout inspired by the supplied jewellery management reference.

## Important before launch
This is a functional learning/MVP starter, not a production-certified store. Before taking real customer payments:
- Integrate a payment gateway such as Razorpay or Cashfree on the server side. Never trust a browser-only payment-success message.
- Replace sample UPI details, product data, images, contact details, shipping/return policies and store identity with verified business information.
- Add email/SMS order notifications, password reset, rate limiting, CSRF/security headers, stronger validation, audit logs, backups and privacy/terms pages.
- Restrict image uploads further, add image optimization and configure secure hosting/HTTPS.
- Confirm COD, returns, shipping and tax policies with the business.
- Have payment and legal flows reviewed before accepting real orders.

## Notes
- Product images in the seed data are remote sample images. Replace them with the store's own licensed product photos.
- The demo UPI checkout does not verify payment automatically. Admin must review proof and mark payment as Verified.
- Customer checkout can be used without an account. Order history requires customer login.
- SQLite is suitable for local learning and a small demo. Consider managed PostgreSQL for a larger production deployment.

## WhatsApp order notifications setup
The server sends messages through Meta's WhatsApp Cloud API. Add these values to `.env`: `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_ADMIN_NUMBER` (international digits, e.g. 91XXXXXXXXXX), `WHATSAPP_CUSTOMER_TEMPLATE`, `WHATSAPP_ADMIN_TEMPLATE`, and optionally `WHATSAPP_API_VERSION` (default `v27.0`) / `WHATSAPP_TEMPLATE_LANGUAGE` (default `en_US`). Never put the access token in a `VITE_` variable or browser code.

Create and get approval for two WhatsApp message templates in Meta Business Manager:
- Customer template (default name `sona_order_invoice`): a **document header** and body with three text placeholders in this order: order code, customer name, total.
- Admin template (default name `sona_new_order_admin`): body with four text placeholders in this order: order code, customer name, customer phone, total.

The invoice PDF is uploaded and sent as the document header on the customer template. The admin receives a new-order template alert. Test with opted-in recipient numbers before launch. If credentials/templates are missing or Meta rejects a message, the order is still saved; the server logs the notification failure. Return eligibility is currently limited to orders marked Delivered and within 7 days; change `RETURN_WINDOW_DAYS` in `.env` if needed.


### Smooth Blender scroll animation (V6)
The Blender animation is rendered from an optimised 150-frame, 720px WebP atlas sequence at 30fps on a canvas. It no longer seeks the MP4 on every scroll event. The original 368px source was upscaled with Lanczos and mild sharpening; this improves display size and edge crispness but cannot recreate detail absent from the original source.


## Signature luxury editorial refresh
The storefront now uses a deep forest-green, champagne-gold and warm-ivory visual system inspired by the supplied fashion-store reel. The home page has a full-bleed editorial campaign, a spacious brand statement, two image-led Women / Men collection panels with expandable categories, refined featured-product cards and a dark luxury footer. Existing customer routes, cart, wishlist, checkout and admin flows are retained.

## 4K scroll video optimization
The scroll-controlled hero uses `public/sona-blender-scroll-4k-scrub.mp4`, a 3840x2160 H.264 encode made from the supplied master with frequent keyframes for quicker scroll seeking. The original uploaded master `public/shop_with_sona_aesthetic_4k_master-original.mp4` is preserved unchanged. This is a 4K encode optimization (not a 720p downscale); actual smoothness still depends on device decoding performance and network delivery.
