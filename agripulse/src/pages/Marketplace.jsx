import React, { useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function Marketplace() {
  const [selectedState, setSelectedState] = useState('');
  const [buyer, setBuyer] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [filteredFarmers, setFilteredFarmers] = useState([]);
  const [cropFilters, setCropFilters] = useState([]);
  const [activeCrop, setActiveCrop] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [priceLookup, setPriceLookup] = useState({});
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const snapshot = await get(ref(db, `users/${user.uid}`));
        const profile = snapshot.val();
        if (profile?.role === 'buyer') {
          setBuyer(profile);
          fetchFarmers(profile.region);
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

  const fetchFarmers = async (regionInput) => {
    const snapshot = await get(ref(db, 'users'));
    const allUsers = snapshot.val() || {};
    const state = regionInput.split(',').pop().trim().toLowerCase();

    const filtered = Object.values(allUsers).filter(
      (u) => u.role === 'farmer' && u.region?.toLowerCase().includes(state)
    );

    setFarmers(filtered);
    setFilteredFarmers(filtered);

    const crops = new Set();
    filtered.forEach(f => {
      f.crops?.split(',').forEach(c => {
        const clean = c.trim();
        if (clean) crops.add(clean);
      });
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
              max: `₹${record.max_price}/kg`,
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
    applyFilters(crop, searchQuery);
  };

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    applyFilters(activeCrop, query);
  };

  const applyFilters = (crop, query) => {
    let filtered = [...farmers];
    if (crop) {
      filtered = filtered.filter(f =>
        f.crops?.toLowerCase().includes(crop.toLowerCase())
      );
    }
    if (query) {
      filtered = filtered.filter(f =>
        f.name?.toLowerCase().includes(query.toLowerCase()) ||
        f.crops?.toLowerCase().includes(query.toLowerCase())
      );
    }
    setFilteredFarmers(filtered);
  };

  return (
    <div className="container mt-4">
      {buyer && (
        <>
          <h2 className="mb-2">🛒 {t('marketplace.title')}</h2>
          <p className="text-muted mb-4">{t('marketplace.region')}: {buyer.region}</p>

          <h5 className="mb-3">{t('marketplace.trendsTitle')}</h5>
          {Object.keys(priceLookup).length > 0 ? (
            <div className="row mb-4">
              {Object.entries(priceLookup).map(([crop, price], idx) => (
                <div className="col-md-3 mb-3" key={idx}>
                  <div className="card shadow-sm text-center">
                    <div className="card-body">
                      <h6>{crop.charAt(0).toUpperCase() + crop.slice(1)}</h6>
                      <p className="mb-1 text-success">Modal: {price.modal}</p>
                      <p className="mb-1 text-muted">Min: {price.min}</p>
                      <p className="mb-0 text-muted">Max: {price.max}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="alert alert-warning mb-4" role="alert">
              {t('marketplace.trendsFallback')}
            </div>
          )}

          <div className="d-flex flex-wrap align-items-center mb-4">
            <input
              type="text"
              className="form-control me-3 mb-2"
              placeholder={t('marketplace.searchPlaceholder')}
              value={searchQuery}
              onChange={handleSearch}
              style={{ maxWidth: '300px' }}
            />
            <input
              type="text"
              className="form-control me-3 mb-2"
              placeholder={t('marketplace.statePlaceholder')}
              value={selectedState}
              onChange={(e) => {
                const state = e.target.value;
                setSelectedState(state);
                fetchFarmers(state || buyer.region);
              }}
              style={{ maxWidth: '250px' }}
            />
            <button
              className={`btn btn-sm me-2 mb-2 ${activeCrop === '' ? 'btn-dark' : 'btn-outline-dark'}`}
              onClick={() => handleCropFilter('')}
            >
              {t('marketplace.allButton')}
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

          <h5 className="mb-3">{t('marketplace.listingsTitle')}</h5>
          {filteredFarmers.length === 0 ? (
            <p>{t('marketplace.noListings')}</p>
          ) : (
            <div className="row">
              {filteredFarmers.map((farmer, idx) => (
                <div className="col-md-6 mb-4" key={idx}>
                  <div className="card shadow-sm h-100">
                    <div className="card-body">
                      <h5 className="mb-1">{farmer.name}</h5>
                      <p className="text-muted mb-2">{farmer.region}</p>

                      <div className="mb-2">
                        <strong>{t('marketplace.crops')}:</strong>{' '}
                        {farmer.crops?.split(',').map((crop, i) => {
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

                      <div className="mb-3">
                        <strong>{t('marketplace.produce')}:</strong>{' '}
                        {farmer.produce?.split(',').map((item, i) => (
                          <span key={i} className="badge bg-light text-dark border me-1">
                            {item.trim()}
                          </span>
                        ))}
                      </div>

                      <button
                        className="btn btn-outline-primary me-2"
                        onClick={() => navigate('/chat')}
                      >
                        {t('marketplace.chat')}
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

export default Marketplace;