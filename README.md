# EC Shop — Local Filipino Marketplace

A full-stack online marketplace connecting local Filipino buyers and sellers.

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 19 + Vite |
| Styling | Tailwind CSS v4 |
| Auth | Firebase Authentication (email/password) |
| Database | Cloud Firestore |
| Storage | Firebase Cloud Storage |
| Hosting | Firebase Hosting |

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a new project
2. Enable **Authentication** → Email/Password provider
3. Enable **Firestore Database** (start in test mode, then deploy security rules)
4. Enable **Storage**

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your Firebase project credentials (from Firebase Console → Project Settings → General → Your apps → SDK setup).

### 4. Deploy Firestore security rules and indexes

```bash
npm install -g firebase-tools
firebase login
firebase use YOUR_PROJECT_ID
firebase deploy --only firestore
```

### 5. Create admin account

1. Register a normal account through the app UI
2. Open Firestore Console → `users` collection → find your user doc
3. Manually set the `role` field to `"admin"`

### 6. Run locally

```bash
npm run dev
```

### 7. Deploy to Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

---

## User Roles

| Role | Access |
|---|---|
| **Buyer** | Browse products, add to cart, checkout, track orders |
| **Seller** | Store setup, product CRUD, order management dashboard |
| **Admin** | User management, product moderation, all orders overview |

## Project Structure

```
src/
├── components/
│   ├── common/       # Navbar, Footer, ProtectedRoute, LoadingSpinner
│   ├── buyer/        # ProductCard
│   └── seller/       # ProductForm
├── pages/
│   ├── Home.jsx              # Storefront with search/filter/grid
│   ├── Login.jsx / Register.jsx
│   ├── ProductDetail.jsx
│   ├── StorePage.jsx
│   ├── Cart.jsx / Checkout.jsx
│   ├── buyer/MyOrders.jsx
│   ├── seller/               # Dashboard, Products, Orders, StoreSetup
│   └── admin/                # Dashboard, Users, Products, Orders
├── contexts/AuthContext.jsx   # Firebase Auth + user profile
├── hooks/
│   ├── useCart.js             # Cart state + Firestore sync
│   └── useFirestore.js        # Generic CRUD helpers
├── lib/firebase.js            # Firebase init
└── utils/
    ├── formatCurrency.js      # Philippine Peso formatting
    └── searchHelpers.js       # Keyword generation + category list
```

## Key Features

- **Search**: keyword-based search using `searchKeywords` array field on products
- **Multi-seller orders**: Cart items from multiple sellers split into separate orders at checkout
- **Stock management**: Firestore transactions during checkout prevent overselling
- **Live updates**: `onSnapshot` listeners on seller order list and buyer order tracking
- **Status timeline**: Order progress tracker with full history log
- **Payment**: No gateway — GCash / Cash on Pickup / Bank Transfer handled offline
