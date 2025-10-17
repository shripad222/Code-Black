import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import { Table, Badge } from 'react-bootstrap';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useTranslation } from 'react-i18next';

function FarmerLeaderboard() {
  const [farmers, setFarmers] = useState([]);
  const [metrics, setMetrics] = useState({});
  const { t, i18n } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        fetchFarmers();
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchFarmers = async () => {
    const db = getDatabase();
    const userSnap = await get(ref(db, 'users'));
    const allUsers = userSnap.val() || {};
    const farmerList = Object.entries(allUsers)
      .filter(([_, u]) => u.role === 'farmer')
      .map(([uid, u]) => ({ uid, ...u }));

    setFarmers(farmerList);
    computeMetrics(farmerList);
  };

  const computeMetrics = async (farmerList) => {
    const db = getDatabase();
    const snap = await get(ref(db, 'analytics/farmerSales'));
    const allSales = snap.val() || {};
    const farmerMetrics = {};

    farmerList.forEach((farmer) => {
      const sales = Object.values(allSales[farmer.uid] || {});
      let total = 0;
      const cropSet = new Set();
      const buyerSet = new Set();

      sales.forEach((s) => {
        total += parseInt(s.total);
        cropSet.add(s.crop);
        buyerSet.add(s.buyerName);
      });

      farmerMetrics[farmer.uid] = {
        totalSales: total,
        cropCount: cropSet.size,
        buyerCount: buyerSet.size,
        dealCount: sales.length
      };
    });

    setMetrics(farmerMetrics);
  };

  const getBadge = (m) => {
    if (!m) return <Badge bg="secondary">{t('leaderboard.badges.new')}</Badge>;
    const badges = [];
    if (m.totalSales > 10000) badges.push(<Badge bg="success" className="me-1">{t('leaderboard.badges.earner')}</Badge>);
    if (m.cropCount >= 3) badges.push(<Badge bg="info" className="me-1">{t('leaderboard.badges.diverse')}</Badge>);
    if (m.buyerCount >= 3) badges.push(<Badge bg="warning" className="me-1">{t('leaderboard.badges.trusted')}</Badge>);
    return badges.length ? badges : <Badge bg="secondary">{t('leaderboard.badges.new')}</Badge>;
  };

  const sortedFarmers = farmers
    .map((f) => ({ ...f, ...metrics[f.uid] }))
    .sort((a, b) => (b.dealCount || 0) - (a.dealCount || 0));

  return (
    <div className="container mt-4">
      <h2 className="mb-4">🌾 {t('leaderboard.title')}</h2>
      <p className="text-muted">{t('leaderboard.subtitle')}</p>

      <Table striped bordered hover responsive className="shadow-sm">
        <thead className="table-success">
          <tr>
            <th>#</th>
            <th>{t('leaderboard.name')}</th>
            <th>{t('leaderboard.region')}</th>
            <th>{t('leaderboard.deals')}</th>
            <th>{t('leaderboard.sales')}</th>
            <th>{t('leaderboard.crops')}</th>
            <th>{t('leaderboard.buyers')}</th>
            <th>{t('leaderboard.badge')}</th>
          </tr>
        </thead>
        <tbody>
          {sortedFarmers.map((f, i) => (
            <tr key={f.uid}>
              <td>{i + 1}</td>
              <td>{f.name || f.email}</td>
              <td>{f.region}</td>
              <td>{f.dealCount || 0}</td>
              <td>₹{f.totalSales?.toLocaleString() || 0}</td>
              <td>{f.cropCount || 0}</td>
              <td>{f.buyerCount || 0}</td>
              <td>{getBadge(metrics[f.uid])}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export default FarmerLeaderboard;