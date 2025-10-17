import { getDatabase, ref, push, get, child } from 'firebase/database';
import { app } from './firebase';
const db = getDatabase(app);

export const saveFarmerListing = async (data) => {
  const refPath = ref(db, 'marketplace/farmers');
  await push(refPath, data);
};

export const saveBuyerRequest = async (data) => {
  const refPath = ref(db, 'marketplace/buyers');
  await push(refPath, data);
};

export const getFarmerListings = async () => {
  const snapshot = await get(child(ref(db), 'marketplace/farmers'));
  if (snapshot.exists()) {
    return Object.values(snapshot.val());
  }
  return [];
};

export const getBuyerRequests = async () => {
  const snapshot = await get(child(ref(db), 'marketplace/buyers'));
  if (snapshot.exists()) {
    return Object.values(snapshot.val());
  }
  return [];
};