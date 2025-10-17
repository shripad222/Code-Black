import React, { useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get, set } from 'firebase/database';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function BuyerDashboard() {
  const [searchParams] = useSearchParams();
  const [buyer, setBuyer] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [filteredFarmers, setFilteredFarmers] = useState([]);
  const [priceLookup, setPriceLookup] = useState({});
  const [activeCrop, setActiveCrop] = useState('');
  const [quantity, setQuantity] = useState('');
  const [price, setPrice] = useState('');
  const [requirements, setRequirements] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const snapshot = await get(ref(db, `users/${user.uid}`));
        const profile = snapshot.val();
        if (profile?.role === 'buyer') {
          setBuyer({ ...profile, uid: user.uid });
          fetchFarmers(profile.region);
          fetchAgmarknetPrices(profile.region);
          fetchRequirements(user.uid);
        } else {
          navigate('/login');
        }
      } else {
        navigate('/login');
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  useEffect(() => {
    if (farmers.length && requirements.length) {
      matchFarmers(requirements);
    }
  }, [farmers, requirements]);

  const fetchFarmers = async (region) => {
    const snapshot = await get(ref(db, 'users'));
    const allUsers = snapshot.val() || {};
    const state = region.split(',').pop().trim().toLowerCase();
    const filtered = Object.values(allUsers).filter(
      (u) => u.role === 'farmer' && u.region.toLowerCase().includes(state)
    );
    setFarmers(filtered);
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

  const fetchRequirements = async (buyerId) => {
    const snapshot = await get(ref(db, `requirements/${buyerId}`));
    const data = snapshot.val() || {};
    const list = Object.entries(data).map(([id, r]) => ({ id, ...r }));
    setRequirements(list);
  };

  const saveRequirement = async () => {
    if (!buyer?.uid || !activeCrop || !quantity || !price) return;
    const formatted = { crop: activeCrop.trim(), quantity, price };
    const id = editingId || Date.now().toString();
    await set(ref(db, `requirements/${buyer.uid}/${id}`), formatted);
    setActiveCrop('');
    setQuantity('');
    setPrice('');
    setEditingId(null);
    fetchRequirements(buyer.uid);
  };

  const deleteRequirement = async (id) => {
    await set(ref(db, `requirements/${buyer.uid}/${id}`), null);
    fetchRequirements(buyer.uid);
  };

  const editRequirement = (r) => {
    setActiveCrop(r.crop);
    setQuantity(r.quantity);
    setPrice(r.price);
    setEditingId(r.id);
  };

  const matchFarmers = (reqs) => {
    const requestedCrops = reqs.map((r) => r.crop.toLowerCase());
    const matched = farmers.filter((farmer) => {
      const cropText = `${farmer.crops || ''}, ${farmer.produce || ''}`.toLowerCase();
      return requestedCrops.some((crop) => cropText.includes(crop));
    });
    setFilteredFarmers(matched);
  };

  useEffect(() => {
    if (farmers.length === 0) return;
    const autoSelectId = searchParams.get('with');
    if (autoSelectId) {
      const match = farmers.find((f) => f.uid === autoSelectId);
      if (match) {
        navigate(`/chat?with=${match.uid}`);
      }
    }
  }, [farmers, searchParams, navigate]);

  return (
    <div className="container mt-4">
      {buyer && (
        <>
          <h2 className="mb-2">{t('buyerDashboard.welcome', { name: buyer.name })}</h2>
          <p className="text-muted mb-4">{t('buyerDashboard.region')}: {buyer.region}</p>

          {/* Quick Access */}
          <div className="row mb-4">
            {[
              { key: 'marketplace', path: '/marketplace' },
              { key: 'chat', path: '/chat' },
              { key: 'knowledgeHub', path: '/knowledge-hub' }
            ].map((card) => (
              <div className="col-md-4 mb-3" key={card.key}>
                <div className="card text-center shadow-sm h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div>
                      <h5 className="card-title">{t(`buyerDashboard.quickAccess.${card.key}`)}</h5>
                      <p className="card-text">{t(`buyerDashboard.quickAccess.${card.key}Desc`)}</p>
                    </div>
                    <button className="btn btn-success mt-2" onClick={() => navigate(card.path)}>
                      {t('buyerDashboard.quickAccess.go')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Price Trends */}
          <h4 className="mb-3">{t('buyerDashboard.priceTrends.heading')}</h4>
          {Object.keys(priceLookup).length > 0 ? (
            <div className="row mb-4">
              {Object.entries(priceLookup).map(([crop, price], idx) => (
                <div className="col-md-3 mb-3" key={idx}>
                  <div className="card shadow-sm text-center">
                    <div className="card-body">
                      <h6>{crop.charAt(0).toUpperCase() + crop.slice(1)}</h6>
                      <p className="mb-1 text-success">{t('buyerDashboard.priceTrends.modal')}: {price.modal}</p>
                      <p className="mb-1 text-muted">{t('buyerDashboard.priceTrends.min')}: {price.min}</p>
                      <p className="mb-0 text-muted">{t('buyerDashboard.priceTrends.max')}: {price.max}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="alert alert-warning mb-4">{t('buyerDashboard.priceTrends.noData')}</div>
          )}

          {/* Requirement Form */}
          <h4 className="mb-3">{t('buyerDashboard.requirementForm.heading')}</h4>
          <div className="card p-3 mb-4 shadow-sm">
            <div className="row g-2 align-items-end">
              <div className="col-md-4">
                <label className="form-label mb-1">{t('buyerDashboard.requirementForm.cropLabel')}</label>
                <input
                  type="text"
                  className="form-control"
                  value={activeCrop}
                  onChange={(e) => setActiveCrop(e.target.value)}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label mb-1">{t('buyerDashboard.requirementForm.quantityLabel')}</label>
                <input
                  type="text"
                  className="form-control"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
              <div className="col-md-3">
                <label className="form-label mb-1">{t('buyerDashboard.requirementForm.priceLabel')}</label>
                <input
                  type="text"
                  className="form-control"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div className="col-md-2">
                <button className="btn btn-success w-100" onClick={saveRequirement}>
                  {editingId ? t('buyerDashboard.requirementForm.update') : t('buyerDashboard.requirementForm.save')}
                </button>
              </div>
            </div>
          </div>

          {/* Requirement List */}
          <h5 className="mb-3">{t('buyerDashboard.requirementList.heading')}</h5>
          {requirements.length === 0 ? (
            <p className="text-muted">{t('buyerDashboard.requirementList.empty')}</p>
          ) : (
            <div className="row">
              {requirements.map((r) => (
                <div className="col-md-6 mb-3" key={r.id}>
                  <div className="card shadow-sm">
                    <div className="card-body d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{r.crop}</strong> – {r.quantity} @ ₹{r.price}
                      </div>
                      <div>
                        <button className="btn btn-sm btn-outline-primary me-2" onClick={() => editRequirement(r)}>
                          {t('buyerDashboard.requirementList.edit')}
                        </button>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => deleteRequirement(r.id)}>
                          {t('buyerDashboard.requirementList.delete')}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Matching Farmers */}
          <h4 className="mb-3">{t('buyerDashboard.matches.heading')}</h4>
          {filteredFarmers.length === 0 ? (
            <p>{t('buyerDashboard.matches.noMatches')}</p>
          ) : (
            <div className="row">
              {filteredFarmers.map((farmer, idx) => (
                <div className="col-md-6 mb-4" key={idx}>
                  <div className="card shadow-sm h-100">
                    <div className="card-body">
                      <h5 className="mb-1">{farmer.name}</h5>
                      <p className="text-muted mb-2">{farmer.region}</p>

                      <div className="mb-2">
                        <strong>{t('buyerDashboard.matches.crops')}:</strong>{' '}
                        {farmer.crops?.split(',').map((crop, i) => (
                          <span key={i} className="badge bg-secondary me-1">{crop.trim()}</span>
                        ))}
                      </div>

                      <div className="mb-3">
                        <strong>{t('buyerDashboard.matches.produce')}:</strong>{' '}
                        {farmer.produce?.split(',').map((item, i) => (
                          <span key={i} className="badge bg-light text-dark border me-1">{item.trim()}</span>
                        ))}
                      </div>

                      <button
                        className="btn btn-outline-primary me-2"
                        onClick={() => navigate(`/chat?with=${farmer.uid}`)}
                      >
                        {t('buyerDashboard.matches.chat')}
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

export default BuyerDashboard;