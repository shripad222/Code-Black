import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

function PriceTrends() {
  const [prices, setPrices] = useState([]);
  const { t } = useTranslation();

  useEffect(() => {
    setPrices([
      { crop: 'Tomato', mandi: 'Sangli', price: 18 },
      { crop: 'Onion', mandi: 'Nashik', price: 22 },
      { crop: 'Chilli', mandi: 'Belgaum', price: 45 }
    ]);
  }, []);

  return (
    <div className="container mt-4">
      <h5 className="mb-3">📊 {t('priceTrends.title')}</h5>
      <div className="row">
        {prices.map((p) => (
          <div className="col-md-4 mb-3" key={`${p.crop}-${p.mandi}`}>
            <div className="card text-center shadow-sm">
              <div className="card-body">
                <h6>{p.crop}</h6>
                <p className="mb-1">
                  {t('priceTrends.mandi')}: {p.mandi}
                </p>
                <p className="mb-0">
                  ₹{p.price} / {t('priceTrends.unit')}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default PriceTrends;