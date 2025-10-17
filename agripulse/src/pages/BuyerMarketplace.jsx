import React, { useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get, set } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function BuyerMarketplace() {
  const [buyer, setBuyer] = useState(null);
  const [buyers, setBuyers] = useState([]);
  const [filteredBuyers, setFilteredBuyers] = useState([]);
  const [cropFilters, setCropFilters] = useState([]);
  const [activeCrop, setActiveCrop] = useState('');
  const [priceLookup, setPriceLookup] = useState({});
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const snapshot = await get(ref(db, `users/${user.uid}`));
        const profile = snapshot.val();
        if (profile?.role === 'farmer') {
          setBuyer(profile);
          fetchBuyers(profile.region);
          fetchAgmarknetPrices(profile.region);
        } else {
          navigate('/login');
        }
      } else {
        navigate('/login');
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  const fetchBuyers = async (farmerRegion) => {
    const snapshot = await get(ref(db, 'users'));
    const allUsers = snapshot.val() || {};
    const state = farmerRegion.split(',').pop().trim().toLowerCase();

    const filtered = Object.values(allUsers).filter(
      (u) => u.role === 'buyer' && u.region.toLowerCase().includes(state)
    );

    setBuyers(filtered);
    setFilteredBuyers(filtered);

    const crops = new Set();
    filtered.forEach((b) => {
      b.requirements?.split(',').forEach((c) => crops.add(c.trim()));
    });
    setCropFilters([...crops]);
  };

  const fetchAgmarknetPrices = async (region) => {
    const state = region.split(',').pop().trim();
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    const formatDate = (d) => d.toISOString().split('T')[0];

    const baseUrl = 'https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070';
    const apiKey = '579b464db66ec23bdd000001f8161b6b7f0146b14b5a3a5614e11f79';

    const tryFetch = async (url) => {
      try {
        const response = await fetch(url);
        const data = await response.json();
        const lookup = {};
        data.records.forEach((record) => {
          const crop = record.commodity?.trim();
          if (crop) {
            lookup[crop.toLowerCase()] = {
              modal: `₹${record.modal_price}/kg`,
              min: `₹${record.min_price}/kg`,
              max: `₹${record.max_price}/kg`
            };
          }
        });
        return lookup;
      } catch (error) {
        console.error('Error fetching Agmarknet data:', error);
        return {};
      }
    };

    const datedUrl = `${baseUrl}?api-key=${apiKey}&format=json&limit=100&filters[state.keyword]=${encodeURIComponent(state)}&filters[arrival_date]=${formatDate(sevenDaysAgo)}`;
    let lookup = await tryFetch(datedUrl);

    if (Object.keys(lookup).length === 0) {
      const fallbackUrl = `${baseUrl}?api-key=${apiKey}&format=json&limit=100&filters[state.keyword]=${encodeURIComponent(state)}`;
      lookup = await tryFetch(fallbackUrl);
    }

    setPriceLookup(lookup);
  };

  const handleCropFilter = (crop) => {
    setActiveCrop(crop);
    if (crop === '') {
      setFilteredBuyers(buyers);
    } else {
      const filtered = buyers.filter((b) =>
        b.requirements?.toLowerCase().includes(crop.toLowerCase())
      );
      setFilteredBuyers(filtered);
    }
  };

  const handleBookmark = async (buyerId) => {
    if (!buyer?.uid) return;
    await set(ref(db, `bookmarks/${buyer.uid}/${buyerId}`), true);
    alert(t('buyerMarketplace.bookmarked'));
  };

  return (
    <div className="container mt-4">
      {buyer && (
        <>
          <h2 className="mb-2">{t('buyerMarketplace.heading')}</h2>
          <p className="text-muted mb-4">{t('buyerMarketplace.region')}: {buyer.region}</p>

          {/* Price Trends */}
          <h5 className="mb-3">{t('buyerMarketplace.priceTrends')}</h5>
          {Object.keys(priceLookup).length > 0 ? (
            <div className="row mb-4">
              {Object.entries(priceLookup).map(([crop, price], idx) => (
                <div className="col-md-3 mb-3" key={idx}>
                  <div className="card shadow-sm text-center">
                    <div className="card-body">
                      <h6>{crop.charAt(0).toUpperCase() + crop.slice(1)}</h6>
                      <p className="mb-1 text-success">{t('buyerMarketplace.modal')}: {price.modal}</p>
                      <p className="mb-1 text-muted">{t('buyerMarketplace.min')}: {price.min}</p>
                      <p className="mb-0 text-muted">{t('buyerMarketplace.max')}: {price.max}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="alert alert-warning mb-4">{t('buyerMarketplace.noPriceData')}</div>
          )}

          {/* Crop Filters */}
          <h5 className="mb-3">{t('buyerMarketplace.filterHeading')}</h5>
          <div className="mb-4">
            <button
              className={`btn btn-sm me-2 mb-2 ${activeCrop === '' ? 'btn-dark' : 'btn-outline-dark'}`}
              onClick={() => handleCropFilter('')}
            >
              {t('buyerMarketplace.all')}
            </button>
            {cropFilters.map((crop, idx) => (
              <button
                key={idx}
                className={`btn btn-sm me-2 mb-2 ${activeCrop === crop ? 'btn-dark' : 'btn-outline-dark'}`}
                onClick={() => handleCropFilter(crop)}
              >
                {crop}
              </button>
            ))}
          </div>

          {/* Buyer Listings */}
          <h4 className="mb-3">{t('buyerMarketplace.requirements')}</h4>
          {filteredBuyers.length === 0 ? (
            <p>{t('buyerMarketplace.noBuyers')}</p>
          ) : (
            <div className="row">
              {filteredBuyers.map((b, idx) => (
                <div className="col-md-6 mb-4" key={idx}>
                  <div className="card shadow-sm h-100">
                    <div className="card-body">
                      <h5 className="mb-1">{b.name}</h5>
                      <p className="text-muted mb-2">{b.region}</p>

                      <div className="mb-2">
                        <strong>{t('buyerMarketplace.requirementsLabel')}:</strong>{' '}
                        {b.requirements?.split(',').map((crop, i) => {
                          const price = priceLookup[crop.trim().toLowerCase()];
                          return (
                            <span key={i} className="badge bg-secondary me-1">
                              {crop.trim()}
                              {price && (
                                <span className="ms-2 text-light small">
                                  ({price.modal})
                                </span>
                              )}
                            </span>
                          );
                        })}
                      </div>

                      <button className="btn btn-outline-primary me-2" onClick={() => navigate('/chat')}>
                        {t('buyerMarketplace.chat')}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default BuyerMarketplace;