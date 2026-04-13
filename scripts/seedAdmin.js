import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCmZKPYsj-zrXspoZxJ26TVi42UtySi8MY",
  authDomain: "ec-shop-ph.firebaseapp.com",
  projectId: "ec-shop-ph",
  messagingSenderId: "474909511611",
  appId: "1:474909511611:web:0d1910b09b7f04698bfe9e",
};

const ADMIN_EMAIL = "gloriabencila@gmail.com";
const ADMIN_PASSWORD = "renielbencilaiyaa";
const ADMIN_NAME = "Gloria Bencila";

async function seedAdmin() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  try {
    console.log('Creating admin account...');

    const credential = await createUserWithEmailAndPassword(auth, ADMIN_EMAIL, ADMIN_PASSWORD);
    const uid = credential.user.uid;

    await setDoc(doc(db, 'users', uid), {
      uid,
      email: ADMIN_EMAIL,
      displayName: ADMIN_NAME,
      role: 'admin',
      phone: '',
      avatarURL: '',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log('');
    console.log('✓ Admin account created successfully!');
    console.log('  Email   :', ADMIN_EMAIL);
    console.log('  Password:', ADMIN_PASSWORD);
    console.log('  UID     :', uid);
    console.log('');
    console.log('You can now log in at /login with these credentials.');
    process.exit(0);
  } catch (err) {
    if (err.code === 'auth/email-already-in-use') {
      console.log('✓ Admin account already exists — nothing to do.');
      process.exit(0);
    }
    console.error('✗ Error:', err.message);
    process.exit(1);
  }
}

seedAdmin();
