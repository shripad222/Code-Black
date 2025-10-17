import React, { useEffect, useState } from 'react';
import { getDatabase, ref, get } from 'firebase/database';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useTranslation } from 'react-i18next';
import { Card, ListGroup, Spinner } from 'react-bootstrap';

function BuyerRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const db = getDatabase();
        const snapshot = await get(ref(db, `requests/${user.uid}`));
        const data = snapshot.val() || {};
        const formatted = Object.entries(data).map(([id, r]) => ({ id, ...r }));
        setRequests(formatted);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="container mt-4">
      <Card className="shadow-sm">
        <Card.Body>
          <h5 className="mb-3">📩 {t('buyerRequests.title')}</h5>

          {loading ? (
            <div className="text-center">
              <Spinner animation="border" variant="success" />
            </div>
          ) : requests.length === 0 ? (
            <p className="text-muted">{t('buyerRequests.empty')}</p>
          ) : (
            <ListGroup>
              {requests.map((r) => (
                <ListGroup.Item key={r.id}>
                  <strong>{r.buyerName}</strong> {t('buyerRequests.wants')} {r.quantity} {t('buyerRequests.of')} {r.crop} @ ₹{r.price}
                  <br />
                  <small className="text-muted">{t('buyerRequests.region')}: {r.region}</small>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}

export default BuyerRequests;