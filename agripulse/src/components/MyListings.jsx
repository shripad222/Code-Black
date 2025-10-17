import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get, set, push, remove } from 'firebase/database';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useTranslation } from 'react-i18next';

const commodityList = [
  "wheat", "rice", "paddy", "maize", "barley", "jowar", "bajra", "ragi", "oats", "foxtailMillet", "kodoMillet", "littleMillet", "barnyardMillet", "prosoMillet", "buckwheat",
  "arhar", "moong", "urad", "masoor", "chana", "rajma", "kabuliChana", "lobia", "horseGram", "peas", "whitePeas",
  "groundnut", "soyabean", "mustardSeed", "sesame", "sunflowerSeed", "castorSeed", "linseed", "nigerSeed", "cottonSeed", "rapeseed", "safflower", "neemSeed",
  "onion", "potato", "tomato", "garlic", "ginger", "carrot", "beetroot", "radish", "turnip", "cabbage", "cauliflower", "brinjal", "ladyfinger", "pumpkin", "bottleGourd", "bitterGourd", "cucumber", "zucchini", "drumstick", "spinach", "fenugreekLeaves", "corianderLeaves", "amaranthus", "greenChilli", "capsicum", "sweetCorn", "frenchBeans", "clusterBeans", "yam", "tapioca",
  "apple", "banana", "mango", "papaya", "guava", "pomegranate", "orange", "sweetLime", "lemon", "watermelon", "muskmelon", "sapota", "jackfruit", "pineapple", "lychee", "pear", "peach", "plum", "apricot", "avocado", "ber", "jamun", "fig", "custardApple", "grapes", "strawberry", "mulberry", "kiwi", "dragonFruit",
  "coconut", "arecanut", "cashew", "almond", "walnut", "dryGrapes", "betelLeaves", "amla", "tamarind", "dates",
  "tea", "coffee", "cocoa", "sugarcane", "jaggery", "honey", "palmOil",
  "cotton", "jute", "sunhemp", "mesta",
  "ashwagandha", "isabgol", "stevia", "turmeric", "dryGinger", "blackPepper", "cardamom", "cinnamon", "clove", "nutmeg", "mace", "bayLeaf", "corianderSeed", "cumin", "fennel", "fenugreek", "ajwain", "kalonji", "longPepper", "myrobalan", "basil", "liquoriceRoot"
];
const metricOptions = ["kg", "units", "bunches", "liters", "quintals"];

function MyListings() {
  const [listings, setListings] = useState([]);
  const [userId, setUserId] = useState('');
  const [newCrop, setNewCrop] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [newMetric, setNewMetric] = useState('kg');
  const [newPrice, setNewPrice] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editQuantity, setEditQuantity] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
        const db = getDatabase();
        const snapshot = await get(ref(db, `listings/${user.uid}`));
        const data = snapshot.val() || {};
        const structured = Object.entries(data).map(([id, l]) => ({ id, ...l }));
        setListings(structured);
      }
    });
    return () => unsubscribe();
  }, []);

  const startEditing = (item) => {
    setEditingId(item.id);
    setEditQuantity(item.quantity);
    setEditPrice(item.price);
  };
  const handleSaveEdit = async (id) => {
    const db = getDatabase();
    const listingRef = ref(db, `listings/${userId}/${id}`);
    const listing = listings.find(item => item.id === id);

    const updatedListing = {
      crop: listing.crop,
      quantity: editQuantity,
      price: editPrice,
      status: listing.status || 'Available'
    };

    console.log("Saving listing:", updatedListing);
    await set(listingRef, updatedListing);

    const normalizedQty = editQuantity.trim().match(/^\d+/)
      ? `${editQuantity.trim()}`
      : `${editQuantity.trim()} kg`;

    const userRef = ref(db, `users/${userId}`);
    const userSnap = await get(userRef);

    if (!userSnap.exists()) {
      console.error("User data not found for UID:", userId);
      return;
    }

    const userData = userSnap.val();
    let produce = userData.produce || '';
    console.log("Original produce string:", produce);

    const cropRegex = new RegExp(`${listing.crop}\\s*\\(([^)]+)\\)`, 'i');
    const newProduce = produce.match(cropRegex)
      ? produce.replace(cropRegex, `${listing.crop} (${normalizedQty})`)
      : produce.length > 0
        ? `${produce}, ${listing.crop} (${normalizedQty})`
        : `${listing.crop} (${normalizedQty})`;

    console.log("Updated produce string:", newProduce);

    await set(userRef, { ...userData, produce: newProduce });
    console.log("Produce field updated in Firebase");

    setListings(prev =>
      prev.map(item =>
        item.id === id ? { ...item, quantity: editQuantity, price: editPrice } : item
      )
    );
    setEditingId(null);
  };

  const handleAddListing = async () => {
    if (!newCrop || !newQuantity || !newPrice) return;
    const db = getDatabase();
    const newRef = push(ref(db, `listings/${userId}`));
    const fullQty = `${newQuantity}${newMetric ? ' ' + newMetric : ''}`;
    const newListing = {
      crop: newCrop,
      quantity: fullQty,
      price: newPrice,
      status: 'Available'
    };

    await set(newRef, newListing);
    setListings(prev => [...prev, { id: newRef.key, ...newListing }]);

    // ✅ Update produce field in user profile
    const userRef = ref(db, `users/${userId}`);
    const userSnap = await get(userRef);

    if (!userSnap.exists()) {
      console.error("User not found for UID:", userId);
      return;
    }

    const userData = userSnap.val();
    let produce = userData.produce || '';

    // Normalize quantity (e.g. "50 kg")
    const normalizedQty = fullQty.trim();

    const cropRegex = new RegExp(`${newCrop}\\s*\\(([^)]+)\\)`, 'i');
    const newProduce = produce.match(cropRegex)
      ? produce.replace(cropRegex, `${newCrop} (${normalizedQty})`)
      : produce.length > 0
        ? `${produce}, ${newCrop} (${normalizedQty})`
        : `${newCrop} (${normalizedQty})`;

    await set(userRef, { ...userData, produce: newProduce });

    // ✅ Reset form
    setNewCrop('');
    setNewQuantity('');
    setNewPrice('');
    setNewMetric('kg');
  };
  
  const handleDelete = async (id) => {
    const db = getDatabase();
    const listing = listings.find(item => item.id === id);
    const listingRef = ref(db, `listings/${userId}/${id}`);
    await remove(listingRef);
    console.log("Listing removed:", listing);

    const userRef = ref(db, `users/${userId}`);
    const userSnap = await get(userRef);

    if (!userSnap.exists()) {
      console.error("User data not found for UID:", userId);
      return;
    }

    const userData = userSnap.val();
    let produce = userData.produce || '';
    console.log("Original produce string:", produce);

    const cropRegex = new RegExp(`${listing.crop}\\s*\\(([^)]+)\\)`, 'i');
    let newProduce = produce.replace(cropRegex, '').replace(/,\s*,/g, ',').replace(/^,|,$/g, '').trim();
    newProduce = newProduce.split(',').map(p => p.trim()).filter(Boolean).join(', ');

    console.log("Updated produce string after delete:", newProduce);

    await set(userRef, { ...userData, produce: newProduce });
    console.log("Produce field updated in Firebase after delete");

    setListings(prev => prev.filter(item => item.id !== id));
  };

  const filteredCommodities = commodityList.filter(crop =>
    crop.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mt-4">
      <h4 className="mb-4">🧺 {t('myListings.title')}</h4>

      {/* Add New Listing */}
      <div className="card mb-4 shadow-sm">
        <div className="card-body">
          <h6 className="mb-3">➕ {t('myListings.addTitle')}</h6>
          <input
            type="text"
            className="form-control mb-2"
            placeholder={t('myListings.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="form-select mb-2"
            value={newCrop}
            onChange={(e) => setNewCrop(e.target.value)}
          >
            <option value="">{t('myListings.selectCommodity')}</option>
            {filteredCommodities.map((crop, index) => (
              <option key={index} value={crop}>{t(`commodities.${crop}`)}</option>
            ))}
          </select>
          <div className="row">
            <div className="col-md-6 mb-2">
              <input
                type="text"
                className="form-control"
                placeholder={t('myListings.quantity')}
                value={newQuantity}
                onChange={(e) => setNewQuantity(e.target.value)}
              />
            </div>
            <div className="col-md-6 mb-2">
              <select
                className="form-select"
                value={newMetric}
                onChange={(e) => setNewMetric(e.target.value)}
              >
                {metricOptions.map((unit, i) => (
                  <option key={i} value={unit}>{unit}</option>
                ))}
              </select>
            </div>
          </div>
          <input
            type="text"
            className="form-control mb-2"
            placeholder={t('myListings.price')}
            value={newPrice}
            onChange={(e) => setNewPrice(e.target.value)}
          />
          <button className="btn btn-success w-100" onClick={handleAddListing}>
            {t('myListings.addButton')}
          </button>
        </div>
      </div>

      {/* Structured Listings */}
      {listings.length === 0 ? (
        <p className="text-muted">{t('myListings.empty')}</p>
      ) : (
        <div className="row">
          {listings.map((item) => {
            const isEditing = item.id === editingId;
            return (
              <div className="col-md-6 mb-3" key={item.id}>
                <div className="card shadow-sm">
                  <div className="card-body">
                    <h6>{item.crop}</h6>
                    <p className="mb-1">
                      {t('myListings.quantity')}:{' '}
                      {isEditing ? (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={editQuantity}
                          onChange={(e) => setEditQuantity(e.target.value)}
                        />
                      ) : (
                        item.quantity
                      )}
                    </p>
                    <p className="mb-1">
                      {t('myListings.price')}:{' '}
                      {isEditing ? (
                        <input
                          type="text"
                          className="form-control form-control-sm"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                        />
                      ) : (
                        `₹${item.price}`
                      )}
                    </p>
                    <p className="mb-1">{t('myListings.status')}: {item.status || t('myListings.available')}</p>
                    <div className="d-flex gap-2 mt-2">
                      {isEditing ? (
                        <>
                          <button className="btn btn-sm btn-success" onClick={() => handleSaveEdit(item.id)}>
                            {t('myListings.save')}
                          </button>
                          <button className="btn btn-sm btn-secondary" onClick={() => setEditingId(null)}>
                            {t('myListings.cancel')}
                          </button>
                        </>
                      ) : (
                        <>
                          <button className="btn btn-sm btn-outline-primary" onClick={() => startEditing(item)}>
                            {t('myListings.edit')}
                          </button>
                          <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(item.id)}>
                            {t('myListings.delete')}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default MyListings;