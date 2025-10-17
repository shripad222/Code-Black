import React, { useState, useEffect, useRef } from 'react';
import { getDatabase, ref, push, onValue, get } from 'firebase/database';
import { auth } from '../services/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';

const db = getDatabase();

function Chat() {
  const [buyer, setBuyer] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState('');
  const [selectedCommodity, setSelectedCommodity] = useState('');
  const [purchaseQuantity, setPurchaseQuantity] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [farmerCommodities, setFarmerCommodities] = useState([]);
  const messagesEndRef = useRef(null);
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const snapshot = await get(ref(db, `users/${user.uid}`));
        const profile = snapshot.val();
        if (profile?.role === 'buyer') {
          setBuyer({ uid: user.uid, ...profile });
          fetchFarmers(profile.region);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (farmers.length === 0 || !buyer) return;
    const autoSelectId = searchParams.get('with');
    if (autoSelectId) {
      const match = farmers.find((f) => f.uid === autoSelectId);
      if (match) {
        setSelectedFarmer(match);
        loadMessages(match.uid);
      }
    }
  }, [farmers, buyer, searchParams]);

  const fetchFarmers = async (region) => {
    const snapshot = await get(ref(db, 'users'));
    const allUsers = snapshot.val() || {};
    const state = region.split(',').pop().trim().toLowerCase();

    const filtered = Object.entries(allUsers)
      .filter(([_, u]) => u.role === 'farmer' && u.region.toLowerCase().includes(state))
      .map(([uid, u]) => ({ uid, ...u }));

    setFarmers(filtered);
  };

  const loadMessages = (farmerId) => {
    if (!buyer || !farmerId) return;
    const chatId = [buyer.uid, farmerId].sort().join('_');
    const chatRef = ref(db, `chat/${chatId}/messages`);
    onValue(chatRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        const chatArray = Object.values(data).sort((a, b) => a.timestamp - b.timestamp);
        setMessages(chatArray);
      } else {
        setMessages([]);
      }
    });
  };

  const handleFarmerSelect = (farmer) => {
    setSelectedFarmer(farmer);
    loadMessages(farmer.uid);

    const produceList = farmer.produce || farmer.crops || '';
    const parsed = produceList
      .split(',')
      .map((item) => item.split('(')[0].trim())
      .filter((item) => item.length > 0);

    setFarmerCommodities(parsed);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!selectedFarmer || !message.trim()) return;
    const chatId = [buyer.uid, selectedFarmer.uid].sort().join('_');
    const chatRef = ref(db, `chat/${chatId}/messages`);
    await push(chatRef, {
      sender: buyer.uid,
      text: message,
      timestamp: Date.now()
    });
    setMessage('');
  };

  const requestPurchase = async () => {
    if (!selectedFarmer || !selectedCommodity || !purchaseQuantity || !purchasePrice) return;

    const total = parseInt(purchaseQuantity) * parseInt(purchasePrice);
    const requestPath = `purchaseRequests/${buyer.uid}_${selectedFarmer.uid}`;
    const requestRef = ref(db, requestPath);

    const requestData = {
      buyerId: buyer.uid,
      farmerId: selectedFarmer.uid,
      buyerName: buyer.name || buyer.email,
      farmerName: selectedFarmer.name,
      crop: selectedCommodity,
      quantity: purchaseQuantity,
      pricePerUnit: purchasePrice,
      total,
      status: 'pending',
      timestamp: Date.now()
    };

    await push(requestRef, requestData);

    const chatId = [buyer.uid, selectedFarmer.uid].sort().join('_');
    const chatRef = ref(db, `chat/${chatId}/messages`);
    await push(chatRef, {
      sender: buyer.uid,
      type: 'request',
      request: requestData,
      timestamp: Date.now()
    });

    alert(t('chat.purchaseRequest') + ' sent!');
    setSelectedCommodity('');
    setPurchaseQuantity('');
    setPurchasePrice('');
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
            <h5 className="mb-3">{t('chat.sidebarHeading')}</h5>
            {farmers.length === 0 ? (
              <p className="text-muted">{t('chat.noFarmers')}</p>
            ) : (
              farmers.map((farmer) => (
                <div
                  key={farmer.uid}
                  className={`card mb-2 shadow-sm ${selectedFarmer?.uid === farmer.uid ? 'border-primary' : ''}`}
                  onClick={() => handleFarmerSelect(farmer)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="card-body p-2">
                    <h6 className="mb-0">{farmer.name}</h6>
                    <small className="text-muted">{farmer.region}</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Chat Window */}
        <div className="col-md-8 d-flex flex-column">
          <div className="flex-grow-1 p-3 overflow-auto" style={{ background: '#f9f9f9', maxHeight: '70vh' }}>
            {selectedFarmer ? (
              <>
                <h6 className="mb-3">{t('chat.chatHeading', { name: selectedFarmer.name })}</h6>
                <div className="chat-box">
                  {buyer && messages.length > 0 ? (
                    messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`d-flex mb-2 ${msg.sender === buyer.uid ? 'justify-content-end' : 'justify-content-start'}`}
                      >
                        <div className={`p-2 rounded ${msg.sender === buyer.uid ? 'bg-primary text-white' : 'bg-white border'}`}>
                          {msg.type === 'request' ? (
                            <div>
                              <strong>{t('chat.purchaseRequest')}:</strong><br />
                              {msg.request.crop} – {msg.request.quantity} @ ₹{msg.request.pricePerUnit}
                            </div>
                          ) : (
                            <>
                              {msg.text && <div>{msg.text}</div>}
                              {msg.timestamp && (
                                <div className="text-muted small mt-1" style={{ fontSize: '0.75rem' }}>
                                  {new Date(msg.timestamp).toLocaleString()}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-muted">{t('chat.noMessages')}</p>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </>
            ) : (
              <p className="text-muted">{t('chat.selectFarmer')}</p>
            )}
          </div>

          {/* Message Input */}
          {selectedFarmer && (
            <div className="p-3 border-top bg-white">
              <form onSubmit={sendMessage}>
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder={t('chat.messagePlaceholder')}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                  <button className="btn btn-primary" type="submit">
                    {t('chat.send')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Purchase Request */}
          {selectedFarmer && (
            <div className="p-3 border-top bg-light">
              <h6 className="mb-2">{t('chat.requestHeading')}</h6>
              <div className="row g-2">
                <div className="col-md-4">
                  <select
                    className="form-select"
                    value={selectedCommodity}
                    onChange={(e) => setSelectedCommodity(e.target.value)}
                  >
                    <option value="">{t('chat.selectCommodity')}</option>
                    {farmerCommodities.map((crop, index) => (
                      <option key={index} value={crop}>{crop}</option>
                    ))}
                  </select>
                </div>
                <div className="col-md-3">
                  <input
                    type="text"
                    className="form-control"
                    placeholder={t('chat.quantityPlaceholder')}
                    value={purchaseQuantity}
                    onChange={(e) => setPurchaseQuantity(e.target.value)}
                  />
                </div>
                <div className="col-md-3">
                  <input
                    type="text"
                    className="form-control"
                    placeholder={t('chat.pricePlaceholder')}
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                  />
                </div>
                <div className="col-md-2">
                  <button className="btn btn-success w-100" onClick={requestPurchase}>
                    {t('chat.requestButton')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Chat;