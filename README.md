# Kisakye Market — Uganda Digital Marketplace

**BUY SMART. SELL MORE.** · Live domain: `https://kisakyemarket.online`

## Publishing with GitHub Pages

This repository is pre-configured to automatically build and publish to GitHub Pages on every push to `main`:

- `.github/workflows/deploy-pages.yml` — builds `./dist` with Vite and deploys to GitHub Pages.
- `public/CNAME` — keeps `kisakyemarket.online` connected automatically.
- `public/404.html` — redirects unknown routes cleanly back to the marketplace app.
- `public/.nojekyll` — serves all bundled assets cleanly.

### First-time setup in GitHub
1. Open your repository **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Ensure **Custom domain** shows `kisakyemarket.online` and **Enforce HTTPS** is enabled.
4. Keep your Namecheap DNS `@` A records and `www` CNAME pointing to GitHub Pages (and do **not** remove your Resend email DNS records).
5. Ensure `kisakyemarket.online` and `www.kisakyemarket.online` are listed in **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works.

### What works directly on GitHub Pages (via Firebase)
- Full storefront homepage, Flash Sales, Wholesale, Special Offers, search, categories, verified sellers & reviews
- Buyer & seller welcome tour and in-app page guides
- Google Sign-In, Accounts, Shopping Cart, Checkout, Order Tracking & Receipts, Wishlist, Real-Time Buyer ↔ Seller Chat
- Seller Registration, Seller Hub, Product management, Direct MoMo (`0755 576 121`) plans & Voucher code activation
- Privacy Policy, Terms & Conditions, Delete Account, and PWA installability

### Optional backend API (emails, Ssentezo, Pesapal, MoMo auto-sync)
GitHub Pages hosts static frontend files only. Whenever you host `server.ts` on Node.js / Cloud Run, add the backend URL under GitHub **Settings → Secrets and variables → Actions → Variables** as **`VITE_API_BASE_URL`** and re-run the deployment workflow.
