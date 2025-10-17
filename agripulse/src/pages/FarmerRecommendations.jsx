import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { Card, Row, Col } from 'react-bootstrap';
import { useTranslation } from 'react-i18next';

function FarmerRecommendations() {
  const [recommendations, setRecommendations] = useState([]);
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const db = getDatabase();
        const snap = await get(ref(db, `users/${user.uid}`));
        const data = snap.val();
        const raw = data?.produce || '';

        const parsed = raw
          .split(',')
          .map((entry) => {
            const [crop, qty] = entry.split('(');
            if (!crop || !qty) return null;
            return {
              crop: crop.trim(),
              quantity: qty.replace(')', '').trim()
            };
          })
          .filter(Boolean);

        generateRecommendations(parsed);
      }
    });

    return () => unsubscribe();
  }, []);

  const generateRecommendations = (produceList) => {
    const month = new Date().toLocaleString('default', { month: 'long' });

    const rules = {
      Tomato: { months: ['October', 'November'], market: 'Pune Mandi', price: '₹2400–₹2800', timing: t('recommendations.timing.tomato') },
      Onion: { months: ['October', 'December'], market: 'Nashik Mandi', price: '₹2200–₹2500', timing: t('recommendations.timing.onion') },
      Coconut: { months: ['October', 'November'], market: 'Goa Coastal Market', price: '₹1200–₹1400', timing: t('recommendations.timing.coconut') },
      Banana: { months: ['October', 'November'], market: 'Kolkata Wholesale', price: '₹900–₹1100', timing: t('recommendations.timing.banana') },
      Cashew: { months: ['October', 'November'], market: 'Mangalore Export Hub', price: '₹8000–₹10000', timing: t('recommendations.timing.cashew') },
      // Add more crops with translated timing as needed...
    };

    const recs = produceList.map((item) => {
      const rule = rules[item.crop];
      if (rule && rule.months.includes(month)) {
        return {
          crop: item.crop,
          quantity: item.quantity,
          market: rule.market,
          price: rule.price,
          timing: rule.timing
        };
      } else {
        return {
          crop: item.crop,
          quantity: item.quantity,
          market: '—',
          price: '—',
          timing: t('recommendations.fallback')
        };
      }
    });

    setRecommendations(recs);
  };

  return (
    <div className="container mt-4">
      <h3 className="mb-4">🧠 {t('recommendations.title')}</h3>
      <Row>
        {recommendations.map((rec, i) => (
          <Col md={6} key={i}>
            <Card className="mb-4 shadow-sm">
              <Card.Body>
                <h5>{rec.crop}</h5>
                <p><strong>{t('recommendations.quantity')}:</strong> {rec.quantity}</p>
                <p><strong>{t('recommendations.market')}:</strong> {rec.market}</p>
                <p><strong>{t('recommendations.price')}:</strong> {rec.price}</p>
                <p><strong>{t('recommendations.timing')}:</strong> {rec.timing}</p>
                <p className="text-muted small">{t('recommendations.note')}</p>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}

export default FarmerRecommendations;