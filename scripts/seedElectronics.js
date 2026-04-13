import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCmZKPYsj-zrXspoZxJ26TVi42UtySi8MY",
  authDomain: "ec-shop-ph.firebaseapp.com",
  projectId: "ec-shop-ph",
  messagingSenderId: "474909511611",
  appId: "1:474909511611:web:0d1910b09b7f04698bfe9e",
};

// Seller account for the electronics store
const SELLER_EMAIL = "techstore@ecshop.ph";
const SELLER_PASSWORD = "techstore123";
const SELLER_NAME = "TechHub PH";

const STORE = {
  storeName: "TechHub PH",
  storeDescription: "Your go-to store for the latest gadgets and electronics in the Philippines.",
  storeLogo: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=200&h=200&fit=crop",
  contactPhone: "0917-123-4567",
  contactEmail: "techstore@ecshop.ph",
  address: "123 Techno Hub, BGC, Taguig City",
  acceptedPayments: ["gcash", "bank_transfer", "cash_on_pickup"],
  isActive: true,
};

const PRODUCTS = [
  {
    name: "Wireless Bluetooth Earbuds",
    description: "Premium wireless earbuds with active noise cancellation, 30-hour battery life, and crystal-clear sound. Compatible with all Bluetooth devices. Includes charging case.",
    price: 1299.00,
    stockQuantity: 50,
    images: [
      "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&fit=crop",
      "https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=600&fit=crop",
    ],
  },
  {
    name: "Mechanical Gaming Keyboard",
    description: "RGB backlit mechanical keyboard with blue switches. Anti-ghosting, full N-key rollover. Perfect for gaming and fast typing. USB-C connection.",
    price: 2499.00,
    stockQuantity: 30,
    images: [
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&fit=crop",
      "https://images.unsplash.com/photo-1601445638532-3c6f6c3aa1d6?w=600&fit=crop",
    ],
  },
  {
    name: "20000mAh Power Bank",
    description: "High-capacity power bank with dual USB-A and one USB-C output. Fast charging 22.5W. Slim design, LED battery indicator. Charges phones up to 5 times.",
    price: 899.00,
    stockQuantity: 75,
    images: [
      "https://images.unsplash.com/photo-1585338107529-13afc5f02586?w=600&fit=crop",
    ],
  },
  {
    name: "Smart Watch Pro",
    description: "Feature-packed smartwatch with heart rate monitor, SpO2 tracking, GPS, and 7-day battery life. Water resistant up to 50 meters. Compatible with iOS and Android.",
    price: 3499.00,
    stockQuantity: 20,
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&fit=crop",
      "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=600&fit=crop",
    ],
  },
  {
    name: "USB-C 7-in-1 Hub",
    description: "Multi-port USB-C hub with 4K HDMI, 3x USB 3.0, SD card reader, TF card slot, and 100W PD charging pass-through. Perfect for laptops and tablets.",
    price: 749.00,
    stockQuantity: 60,
    images: [
      "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=600&fit=crop",
    ],
  },
  {
    name: "Portable Bluetooth Speaker",
    description: "360° surround sound portable speaker, waterproof IPX7, 24-hour playtime, built-in mic for calls. Compact design perfect for outdoor use.",
    price: 1599.00,
    stockQuantity: 40,
    images: [
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&fit=crop",
      "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=600&fit=crop",
    ],
  },
  {
    name: "Laptop Stand Adjustable",
    description: "Ergonomic aluminum laptop stand with 6 height adjustments. Foldable and portable, compatible with 10–17 inch laptops and tablets. Improves posture and airflow.",
    price: 599.00,
    stockQuantity: 100,
    images: [
      "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=600&fit=crop",
    ],
  },
  {
    name: "Gaming Mouse 16000 DPI",
    description: "High-precision gaming mouse with 16000 DPI optical sensor, 7 programmable buttons, RGB lighting, and ergonomic design for right-handed users.",
    price: 1199.00,
    stockQuantity: 45,
    images: [
      "https://images.unsplash.com/photo-1527814050087-3793815479db?w=600&fit=crop",
    ],
  },
];

function generateSearchKeywords(name) {
  const lower = name.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);
  return Array.from(new Set([lower, ...words]));
}

async function seedElectronics() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  let sellerId;

  // Step 1: Create seller account
  try {
    console.log('Creating seller account...');
    const credential = await createUserWithEmailAndPassword(auth, SELLER_EMAIL, SELLER_PASSWORD);
    sellerId = credential.user.uid;

    await setDoc(doc(db, 'users', sellerId), {
      uid: sellerId,
      email: SELLER_EMAIL,
      displayName: SELLER_NAME,
      role: 'seller',
      phone: STORE.contactPhone,
      avatarURL: '',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('✓ Seller account created:', sellerId);
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('✓ Seller account already exists, skipping...');
      // Can't easily get UID without signing in — just exit and let user re-run after clearing
      console.log('  If you want to re-seed, delete the seller in Firebase Console first.');
      process.exit(0);
    } else {
      console.error('✗ Failed to create seller:', err.message);
      process.exit(1);
    }
  }

  // Step 2: Create store
  try {
    console.log('Creating store...');
    await setDoc(doc(db, 'stores', sellerId), {
      ...STORE,
      sellerId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('✓ Store created: TechHub PH');
  } catch (err) {
    console.error('✗ Failed to create store:', err.message);
    process.exit(1);
  }

  // Step 3: Add products
  console.log('Adding electronics products...');
  let count = 0;
  for (const product of PRODUCTS) {
    try {
      await addDoc(collection(db, 'products'), {
        ...product,
        sellerId,
        storeName: STORE.storeName,
        category: 'Electronics',
        isAvailable: true,
        searchKeywords: generateSearchKeywords(product.name),
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log(`  ✓ ${product.name}`);
      count++;
    } catch (err) {
      console.error(`  ✗ Failed to add "${product.name}": ${err.message}`);
    }
  }

  console.log('');
  console.log(`✓ Done! ${count} products added to Electronics category.`);
  console.log('');
  console.log('Seller login:');
  console.log('  Email   :', SELLER_EMAIL);
  console.log('  Password:', SELLER_PASSWORD);
  process.exit(0);
}

seedElectronics();
