import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { Card, Table, Row, Col, Badge } from 'react-bootstrap';
import Chart from 'chart.js/auto';
import { useTranslation } from 'react-i18next';

function BuyerAnalytics() {
  const [buyer, setBuyer] = useState(null);
  const [purchases, setPurchases] = useState([]);
  const [topFarmers, setTopFarmers] = useState([]);
  const [topCrops, setTopCrops] = useState([]);
  const [totalSpend, setTotalSpend] = useState(0);
  const [chartRendered, setChartRendered] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const db = getDatabase();
        const snapshot = await get(ref(db, `users/${user.uid}`));
        const profile = snapshot.val();
        if (profile?.role === 'buyer') {
          setBuyer({ uid: user.uid, ...profile });
          fetchPurchases(user.uid);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchPurchases = async (buyerId) => {
    const db = getDatabase();
    const snapshot = await get(ref(db, `analytics/buyerPurchases/${buyerId}`));
    const data = snapshot.val() || {};
    const list = Object.values(data);
    setPurchases(list);
    computeStats(list);
  };

  const computeStats = (data) => {
    let total = 0;
    const cropMap = {};
    const farmerMap = {};

    data.forEach((p) => {
      total += parseInt(p.total);
      cropMap[p.crop] = (cropMap[p.crop] || 0) + parseInt(p.quantity);
      farmerMap[p.farmerName] = (farmerMap[p.farmerName] || 0) + 1;
    });

    setTotalSpend(total);

    const sortedCrops = Object.entries(cropMap)
      .sort((a, b) => b[1] - a[1])
      .map(([crop, qty]) => ({ crop, qty }));

    const sortedFarmers = Object.entries(farmerMap)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    setTopCrops(sortedCrops.slice(0, 3));
    setTopFarmers(sortedFarmers.slice(0, 3));
  };

  useEffect(() => {
    if (chartRendered || purchases.length === 0) return;

    const ctx = document.getElementById('priceChart');
    const cropPrices = {};

    purchases.forEach((p) => {
      if (!cropPrices[p.crop]) cropPrices[p.crop] = [];
      cropPrices[p.crop].push({
        date: new Date(p.timestamp).toLocaleDateString(),
        price: parseInt(p.pricePerUnit)
      });
    });

    const datasets = Object.keys(cropPrices).map((crop) => ({
      label: crop,
      data: cropPrices[crop].map((d) => d.price),
      borderWidth: 2,
      fill: false
    }));

    new Chart(ctx, {
      type: 'line',
      data: {
        labels: purchases.map((p) => new Date(p.timestamp).toLocaleDateString()),
        datasets
      },
      options: {
        responsive: true,
        plugins: {
          legend: { position: 'top' },
          title: { display: true, text: t('buyerAnalytics.chartTitle') }
        }
      }
    });

    setChartRendered(true);
  }, [purchases, chartRendered, t]);

  return (
    <div className="container mt-4">
      <h2 className="mb-4">📊 {t('buyerAnalytics.title')}</h2>

      <Row className="mb-4">
        <Col md={3}>
          <Card className="shadow-sm text-center">
            <Card.Body>
              <Card.Title>💰 {t('buyerAnalytics.totalSpend')}</Card.Title>
              <h4 className="text-success">₹{totalSpend.toLocaleString()}</h4>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm text-center">
            <Card.Body>
              <Card.Title>🌾 {t('buyerAnalytics.topCrop')}</Card.Title>
              <h5>{topCrops[0]?.crop || 'N/A'}</h5>
              <p>{topCrops[0]?.qty || 0} {t('buyerAnalytics.units')}</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm text-center">
            <Card.Body>
              <Card.Title>🧑‍🌾 {t('buyerAnalytics.topFarmer')}</Card.Title>
              <h5>{topFarmers[0]?.name || 'N/A'}</h5>
              <p>{topFarmers[0]?.count || 0} {t('buyerAnalytics.deals')}</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="shadow-sm text-center">
            <Card.Body>
              <Card.Title>📈 {t('buyerAnalytics.smartInsight')}</Card.Title>
              <p className="text-muted small">{t('buyerAnalytics.insightText')}</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="shadow-sm mb-5">
        <Card.Body>
          <Card.Title>📉 {t('buyerAnalytics.chartHeading')}</Card.Title>
          <canvas id="priceChart" height="100"></canvas>
        </Card.Body>
      </Card>

      <h4 className="mb-3">🧑‍🌾 {t('buyerAnalytics.topPartners')}</h4>
      <ul className="list-group mb-4">
        {topFarmers.map((f, i) => (
          <li key={i} className="list-group-item d-flex justify-content-between align-items-center">
            {f.name}
            <Badge bg="success">{f.count} {t('buyerAnalytics.purchases')}</Badge>
          </li>
        ))}
      </ul>

      <h4 className="mb-3">📅 {t('buyerAnalytics.recent')}</h4>
      <Table striped bordered hover responsive className="shadow-sm">
        <thead className="table-success">
          <tr>
            <th>{t('buyerAnalytics.crop')}</th>
            <th>{t('buyerAnalytics.qty')}</th>
            <th>{t('buyerAnalytics.price')}</th>
            <th>{t('buyerAnalytics.total')}</th>
            <th>{t('buyerAnalytics.farmer')}</th>
            <th>{t('buyerAnalytics.date')}</th>
          </tr>
        </thead>
        <tbody>
          {purchases.slice().reverse().map((p, i) => (
            <tr key={i}>
              <td>{p.crop}</td>
              <td>{p.quantity}</td>
              <td>₹{p.pricePerUnit}</td>
              <td>₹{p.total}</td>
              <td>{p.farmerName}</td>
              <td>{new Date(p.timestamp).toLocaleDateString()}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export default BuyerAnalytics;