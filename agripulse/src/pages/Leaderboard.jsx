import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import { Table, Badge } from 'react-bootstrap';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useTranslation } from 'react-i18next';

function Leaderboard() {
  const [buyers, setBuyers] = useState([]);
  const [metrics, setMetrics] = useState({});
  const [requirements, setRequirements] = useState({});
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        fetchBuyers();
        fetchRequirements();
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchBuyers = async () => {
    const db = getDatabase();
    const snapshot = await get(ref(db, 'users'));
    const allUsers = snapshot.val() || {};
    const buyerList = Object.entries(allUsers)
      .filter(([_, u]) => u.role === 'buyer')
      .map(([uid, u]) => ({ uid, ...u }));

    setBuyers(buyerList);
    computeMetrics(buyerList);
  };

  const fetchRequirements = async () => {
    const db = getDatabase();
    const snapshot = await get(ref(db, 'requirements'));
    const allReqs = snapshot.val() || {};
    const formatted = {};

    Object.entries(allReqs).forEach(([buyerId, reqs]) => {
      const list = Object.values(reqs).map(
        (r) => `${r.crop} - ${r.quantity} @ ₹${r.price}`
      );
      formatted[buyerId] = list.join(', ');
    });

    setRequirements(formatted);
  };

  const computeMetrics = async (buyerList) => {
    const db = getDatabase();
    const snapshot = await get(ref(db, 'analytics/buyerPurchases'));
    const allPurchases = snapshot.val() || {};
    const buyerMetrics = {};

    buyerList.forEach((buyer) => {
      const purchases = Object.values(allPurchases[buyer.uid] || {});
      let totalSpend = 0;
      const cropSet = new Set();
      const farmerSet = new Set();

      purchases.forEach((p) => {
        totalSpend += parseInt(p.total);
        cropSet.add(p.crop);
        farmerSet.add(p.farmerName);
      });

      buyerMetrics[buyer.uid] = {
        totalSpend,
        cropCount: cropSet.size,
        farmerCount: farmerSet.size,
        purchaseCount: purchases.length
      };
    });

    setMetrics(buyerMetrics);
  };

  const getBadge = (m) => {
    if (!m) return <Badge bg="secondary">{t('buyerLeaderboard.badges.new')}</Badge>;
    const badges = [];
    if (m.totalSpend > 10000)
      badges.push(<Badge bg="success" className="me-1">{t('buyerLeaderboard.badges.bulk')}</Badge>);
    if (m.cropCount >= 3)
      badges.push(<Badge bg="info" className="me-1">{t('buyerLeaderboard.badges.diverse')}</Badge>);
    if (m.farmerCount >= 3)
      badges.push(<Badge bg="warning" className="me-1">{t('buyerLeaderboard.badges.fair')}</Badge>);
    return badges.length ? badges : <Badge bg="secondary">{t('buyerLeaderboard.badges.new')}</Badge>;
  };

  const sortedBuyers = buyers
    .map((b) => ({ ...b, ...metrics[b.uid] }))
    .sort((a, b) => (b.purchaseCount || 0) - (a.purchaseCount || 0));

  return (
    <div className="container mt-4">
      <h2 className="mb-4">🏆 {t('buyerLeaderboard.title')}</h2>
      <p className="text-muted">{t('buyerLeaderboard.subtitle')}</p>

      <Table striped bordered hover responsive className="shadow-sm">
        <thead className="table-success">
          <tr>
            <th>#</th>
            <th>{t('buyerLeaderboard.name')}</th>
            <th>{t('buyerLeaderboard.region')}</th>
            <th>{t('buyerLeaderboard.requirements')}</th>
            <th>{t('buyerLeaderboard.purchases')}</th>
            <th>{t('buyerLeaderboard.totalSpend')}</th>
            <th>{t('buyerLeaderboard.crops')}</th>
            <th>{t('buyerLeaderboard.farmers')}</th>
            <th>{t('buyerLeaderboard.badge')}</th>
          </tr>
        </thead>
        <tbody>
          {sortedBuyers.map((b, i) => (
            <tr key={b.uid}>
              <td>{i + 1}</td>
              <td>{b.name || b.email}</td>
              <td>{b.region}</td>
              <td>{requirements[b.uid] || '—'}</td>
              <td>{b.purchaseCount || 0}</td>
              <td>₹{b.totalSpend?.toLocaleString() || 0}</td>
              <td>{b.cropCount || 0}</td>
              <td>{b.farmerCount || 0}</td>
              <td>{getBadge(metrics[b.uid])}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

export default Leaderboard;