// src/services/firebase.js

import { initializeApp } from 'firebase/app';
import { getDatabase, ref, set, get, child } from 'firebase/database';
import { getAuth } from 'firebase/auth';

// Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyB4Y_6miq6n5PluX0zG9PjxGUv9S2wzyNk',
  authDomain: 'agripulse-e6d83.firebaseapp.com',
  databaseURL: 'https://agripulse-e6d83-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'agripulse-e6d83',
  storageBucket: 'agripulse-e6d83.appspot.com',
  messagingSenderId: '370626424097',
  appId: '1:370626424097:web:938599088c55e87b356260',
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// Save user profile (farmer or buyer) by UID
export const saveUserProfile = async (uid, data) => {
  const profileRef = ref(db, `users/${uid}`);
  await set(profileRef, { ...data, uid });
};

// Fetch user profile by UID
export const getUserProfile = async (uid) => {
  const snapshot = await get(child(ref(db), `users/${uid}`));
  return snapshot.exists() ? snapshot.val() : null;
};

export { app, db, auth };