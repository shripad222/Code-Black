import React, { useEffect, useState } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get } from 'firebase/database';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card, Button, Row, Col } from 'react-bootstrap';

function FarmerDashboard() {
  const [matchedBuyers, setMatchedBuyers] = useState([]);
  const [listings, setListings] = useState([]);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const normalize = (str) =>
    (str || '').toLowerCase().replace(/[\u200B-\u200D\uFEFF\s]/g, '').trim();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const uid = user.uid;

      const profileSnap = await get(ref(db, `users/${uid}`));
      const profile = profileSnap.val() || {};
      const rawProduce = profile.produce || '';
      const parsedListings = rawProduce
        .split(',')
        .map((item) => {
          const [crop, quantity] = item.split('(');
          return {
            crop: crop?.trim(),
            quantity: quantity?.replace(')', '').trim() || '',
          };
        })
        .filter((item) => item.crop);

      setListings(parsedListings);

      const commodities = parsedListings
        .map((item) => normalize(item.crop))
        .filter(Boolean);

      const reqSnap = await get(ref(db, 'requirements'));
      const allRequirements = reqSnap.val() || {};

      const userSnap = await get(ref(db, 'users'));
      const allUsers = userSnap.val() || {};

      const matched = Object.entries(allRequirements).flatMap(([buyerId, reqs]) => {
        const buyer = allUsers[buyerId];
        if (!buyer || buyer.role !== 'buyer') return [];

        const requirementsList = Object.values(reqs);
        const match = requirementsList.some((r) => {
          const normalizedCrop = normalize(r.crop);
          return commodities.some((c) => c === normalizedCrop);
        });

        const profitEstimates = requirementsList.map((r) => {
          const farmerListing = parsedListings.find(
            (l) => normalize(l.crop) === normalize(r.crop)
          );
          if (!farmerListing) return 0;

          const farmerQty = parseInt(farmerListing.quantity);
          const buyerQty = parseInt(r.quantity);
          const price = parseFloat(r.price);
          if (isNaN(farmerQty) || isNaN(buyerQty) || isNaN(price)) return 0;

          const dealQty = Math.min(farmerQty, buyerQty);
          return dealQty * price;
        });

        const totalProfit = profitEstimates.reduce((sum, p) => sum + p, 0);

        return match
          ? [{
            id: buyerId,
            name: buyer.name || t('farmerDashboard.defaultBuyer'),
            region: buyer.region || t('farmerDashboard.unknownRegion'),
            requirements: requirementsList,
            potentialProfit: totalProfit
          }]
          : [];
      });

      setMatchedBuyers(matched);
    });

    return () => unsubscribe();
  }, []);

  const handleChat = (buyerId) => {
    navigate(`/farmer-chat?with=${buyerId}`);
  };

  const handleManageProduce = () => {
    navigate('/my-listings');
  };

  return (
    <div className="container mt-4">
      <h2 className="mb-2">👨‍🌾 {t('farmerDashboard.welcome')}</h2>
      <p className="text-muted mb-4">{t('farmerDashboard.subtitle')}</p>

      {/* Manage Produce Section */}
      <Card className="shadow-sm border-success mb-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={8}>
              <h5 className="card-title">🧺 {t('farmerDashboard.manageTitle')}</h5>
              <p className="text-muted">{t('farmerDashboard.manageSubtitle')}</p>
            </Col>
            <Col md={4} className="text-md-end">
              <Button variant="success" onClick={handleManageProduce}>
                {t('farmerDashboard.manageButton')}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      {/* Explore Buyer Marketplace Section */}
      <Card className="shadow-sm border-info mb-4">
        <Card.Body>
          <Row className="align-items-center">
            <Col md={8}>
              <h5 className="card-title">🛒 {t('farmerDashboard.marketplaceTitle')}</h5>
              <p className="text-muted">{t('farmerDashboard.marketplaceSubtitle')}</p>
            </Col>
            <Col md={4} className="text-md-end">
              <Button variant="info" onClick={() => navigate('/marketplace')}>
                {t('farmerDashboard.marketplaceButton')}
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Matched Buyers Section */}
      <h5 className="mb-3">🤝 {t('farmerDashboard.matchedTitle')}</h5>
      {matchedBuyers.length === 0 ? (
        <p className="text-muted">{t('farmerDashboard.noMatches')}</p>
      ) : (
        matchedBuyers.map((buyer) => (
          <Card key={buyer.id} className="mb-3 shadow-sm border-light">
            <Card.Body>
              <Row>
                <Col md={8}>
                  <h6 className="fw-bold">{buyer.name}</h6>
                  <p className="mb-1">
                    <strong>{t('farmerDashboard.region')}:</strong> {buyer.region}
                  </p>
                  <p className="mb-1">
                    <strong>{t('farmerDashboard.needs')}:</strong>{' '}
                    {buyer.requirements.map(r => `${r.crop} (${r.quantity})`).join(', ')}
                  </p>
                  <p className="mb-1 text-success">
                    <strong>{t('farmerDashboard.profit')}:</strong> ₹{buyer.potentialProfit}
                  </p>
                </Col>
                <Col md={4} className="text-md-end">
                  <Button variant="primary" size="sm" onClick={() => handleChat(buyer.id)}>
                    {t('farmerDashboard.chatButton')}
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        ))
      )}
    </div>
  );
}

export default FarmerDashboard;