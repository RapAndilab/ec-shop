import {
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export function useFirestore() {
  async function addDocument(collectionName, data) {
    const ref = await addDoc(collection(db, collectionName), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  }

  async function setDocument(collectionName, docId, data) {
    await setDoc(doc(db, collectionName, docId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async function updateDocument(collectionName, docId, data) {
    await updateDoc(doc(db, collectionName, docId), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  }

  async function deleteDocument(collectionName, docId) {
    await deleteDoc(doc(db, collectionName, docId));
  }

  async function getDocument(collectionName, docId) {
    const snap = await getDoc(doc(db, collectionName, docId));
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  }

  async function getCollection(collectionName, constraints = []) {
    const q = query(collection(db, collectionName), ...constraints);
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  return {
    addDocument,
    setDocument,
    updateDocument,
    deleteDocument,
    getDocument,
    getCollection,
    // re-export Firestore helpers for convenience
    where,
    orderBy,
    limit,
    serverTimestamp,
  };
}
