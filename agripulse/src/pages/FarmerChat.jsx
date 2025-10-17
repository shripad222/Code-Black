import React, { useEffect, useState, useRef } from 'react';
import { auth, db } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { ref, get, push, onValue, set } from 'firebase/database';
import { useSearchParams } from 'react-router-dom';
import emailjs from 'emailjs-com';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';

function FarmerChat() {
  const [buyers, setBuyers] = useState([]);
  const [selectedBuyer, setSelectedBuyer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [userId, setUserId] = useState('');
  const messagesEndRef = useRef(null);
  const [searchParams] = useSearchParams();
  const { t } = useTranslation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      setUserId(user.uid);

      const userSnap = await get(ref(db, 'users'));
      const allUsers = userSnap.val() || {};

      const reqSnap = await get(ref(db, 'requirements'));
      const allRequirements = reqSnap.val() || {};

      const allBuyers = Object.entries(allUsers)
        .filter(([_, u]) => u.role === 'buyer')
        .map(([id, u]) => ({
          id,
          name: u.name || 'Buyer',
          region: u.region || 'Unknown',
          email: u.email,
          requirements: Object.values(allRequirements[id] || {})
        }));

      setBuyers(allBuyers);

      const autoSelect = searchParams.get('with');
      if (autoSelect) setSelectedBuyer(autoSelect);
    });

    return () => unsubscribe();
  }, [searchParams]);

  useEffect(() => {
    if (!userId || !selectedBuyer) return;

    const chatId = [userId, selectedBuyer].sort().join('_');
    const chatRef = ref(db, `chat/${chatId}/messages`);

    const unsubscribe = onValue(chatRef, (snapshot) => {
      const data = snapshot.val() || {};
      const formatted = Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
      setMessages(formatted);
    });

    return () => unsubscribe();
  }, [userId, selectedBuyer]);

  const sendMessage = async (text) => {
    if (!text.trim()) return;
    const chatId = [userId, selectedBuyer].sort().join('_');
    const chatRef = ref(db, `chat/${chatId}/messages`);
    await push(chatRef, {
      sender: userId,
      text,
      timestamp: Date.now()
    });
    setNewMessage('');
  };

  const sendDealEmail = (recipientEmail, dealData) => {
    emailjs.send(
      'service_1dqlkli',
      'template_j4egykr',
      {
        email: recipientEmail,
        farmerName: dealData.farmerName,
        crop: dealData.crop,
        quantity: dealData.quantity,
        pricePerUnit: dealData.pricePerUnit,
        total: dealData.total,
        region: dealData.region,
        issuedAt: dealData.issuedAt,
        receiptId: dealData.receiptId
      },
      '3i3XSAUWQtuSwoY4p'
    );
  };

  const acceptRequest = async (req) => {
    const requestPath = `purchaseRequests/${req.buyerId}_${req.farmerId}`;
    await push(ref(db, requestPath), { ...req, status: 'accepted' });

    const chatId = [req.buyerId, req.farmerId].sort().join('_');
    await push(ref(db, `chat/${chatId}/messages`), {
      sender: userId,
      text: `✅ ${t('farmerChat.accepted')} ${req.crop} (${req.quantity}) @ ₹${req.pricePerUnit}`,
      timestamp: Date.now()
    });

    const farmerRef = ref(db, `users/${userId}`);
    const farmerSnap = await get(farmerRef);
    const farmerData = farmerSnap.val();
    let updatedProduce = farmerData.produce || '';

    const regex = new RegExp(`${req.crop}\\s*\\((\\d+)\\s*(kg|units|bunches)?\\)`, 'i');
    const match = updatedProduce.match(regex);

    if (match) {
      const currentQty = parseInt(match[1]);
      const newQty = Math.max(currentQty - parseInt(req.quantity), 0);
      const unit = match[2] || '';
      updatedProduce = updatedProduce.replace(regex, `${req.crop} (${newQty}${unit})`);
      await set(farmerRef, { ...farmerData, produce: updatedProduce });
    }

    const buyerSnap = await get(ref(db, `users/${req.buyerId}`));
    const buyerData = buyerSnap.val();

    const transaction = {
      buyerId: req.buyerId,
      buyerName: req.buyerName,
      farmerId: req.farmerId,
      farmerName: req.farmerName,
      crop: req.crop,
      quantity: req.quantity,
      pricePerUnit: req.pricePerUnit,
      total: req.total,
      region: farmerData.region,
      timestamp: Date.now()
    };

    await push(ref(db, `analytics/farmerSales/${req.farmerId}`), transaction);
    await push(ref(db, `analytics/buyerPurchases/${req.buyerId}`), transaction);

    // ✅ Save receipt
    const receiptRef = push(ref(db, `receipts/${chatId}`));
    const receiptId = receiptRef.key;
    const receipt = {
      receiptId,
      ...transaction,
      issuedAt: new Date().toLocaleString()
    };
    await set(receiptRef, receipt);

    // ✅ Send receipt via email
    const emailPayload = {
      email: buyerData.email,
      farmerName: transaction.farmerName,
      crop: transaction.crop,
      quantity: transaction.quantity,
      pricePerUnit: transaction.pricePerUnit,
      total: transaction.total,
      region: transaction.region,
      issuedAt: receipt.issuedAt,
      receiptId
    };

    sendDealEmail(buyerData.email, emailPayload);
    sendDealEmail(farmerData.email, emailPayload);
  };

  const rejectRequest = async (req) => {
    const requestPath = `purchaseRequests/${req.buyerId}_${req.farmerId}`;
    await push(ref(db, requestPath), { ...req, status: 'rejected' });

    const chatId = [req.buyerId, req.farmerId].sort().join('_');
    await push(ref(db, `chat/${chatId}/messages`), {
      sender: userId,
      text: `❌ ${t('farmerChat.rejected')} ${req.crop}`,
      timestamp: Date.now()
    });
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="container-fluid p-0">
      <div className="row g-0" style={{ height: '100vh' }}>
        {/* Sidebar */}
        <div className="col-md-4 border-end bg-light">
          <div className="p-3">
            <h5 className="mb-3">🧑‍💼 {t('farmerChat.sidebarHeading')}</h5>
            {buyers.length === 0 ? (
              <p className="text-muted">{t('farmerChat.noBuyers')}</p>
            ) : (
              buyers.map((buyer) => (
                <div
                  key={buyer.id}
                  className={`card mb-2 shadow-sm ${selectedBuyer === buyer.id ? 'border-primary' : ''}`}
                  onClick={() => setSelectedBuyer(buyer.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="card-body p-2">
                    <h6 className="mb-0">{buyer.name}</h6>
                    <small className="text-muted">{buyer.region}</small>
                    {buyer.requirements.length > 0 && (
                      <ul className="mt-2 mb-0 ps-3 small text-muted">
                        {buyer.requirements.map((r, i) => (
                          <li key={i}>{r.crop} ({r.quantity})</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div className="col-md-8 d-flex flex-column">
          <div className="flex-grow-1 p-3 overflow-auto" style={{ background: '#f9f9f9' }}>
            {selectedBuyer ? (
              <>
                <h6 className="mb-3">💬 {t('farmerChat.chatHeading')}</h6>
                <div className="chat-box">
                  {messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`d-flex mb-2 ${msg.sender === userId ? 'justify-content-end' : 'justify-content-start'}`}
                    >
                      <div className={`p-2 rounded ${msg.sender === userId ? 'bg-success text-white' : 'bg-white border'}`}>
                        {msg.type === 'request' ? (
                          <div>
                            <strong>🛒 {t('farmerChat.purchaseRequest')}:</strong><br />
                            {msg.request.crop} – {msg.request.quantity} @ ₹{msg.request.pricePerUnit}<br />
                            <button className="btn btn-sm btn-success me-2 mt-2" onClick={() => acceptRequest(msg.request)}>
                              {t('farmerChat.accept')}
                            </button>
                            <button className="btn btn-sm btn-danger mt-2" onClick={() => rejectRequest(msg.request)}>
                              {t('farmerChat.reject')}
                            </button>
                          </div>
                        ) : (
                          <>
                            {msg.text && <div>{msg.text}</div>}
                            {msg.timestamp && (
                              <div className="text-black small mt-1" style={{ fontSize: '0.75rem' }}>
                                {new Date(msg.timestamp).toLocaleString()}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </>
            ) : (
              <p className="text-muted">{t('farmerChat.selectBuyer')}</p>
            )}
          </div>

          {selectedBuyer && (
            <div className="p-3 border-top bg-white">
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  placeholder={t('farmerChat.messagePlaceholder')}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage(newMessage)}
                />
                <button className="btn btn-primary" onClick={() => sendMessage(newMessage)}>
                  {t('farmerChat.send')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default FarmerChat;