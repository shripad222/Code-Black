// src/services/api.js

const fallbackPrices = [
  { crop: 'Tomatoes', price: 22, market: 'Sangli', date: 'Oct 16' },
  { crop: 'Onions', price: 18, market: 'Mapusa', date: 'Oct 16' },
  { crop: 'Chillies', price: 35, market: 'Belgaum', date: 'Oct 16' },
];

const fallbackRecommendations = [
  { message: 'Sell Tomatoes in Sangli tomorrow for ₹24/kg' },
  { message: 'Onions trending in Mapusa—hold for 2 days' },
];

export const getMarketPrices = async () => {
  try {
    const response = await fetch('https://api.ceda.ashoka.edu.in/v1/agmarknet/prices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer 2c8fd74ca5d75b0f628bd48288015df0042f32b016c9a69ad2045e6a8832a4e6', // 🔐 Replace with your actual key
      },
      body: JSON.stringify({
        commodity: 'Tomato',
        state: 'Goa',
        district: 'North Goa',
        market: 'Mapusa',
        start_date: '2025-10-01',
        end_date: '2025-10-16',
      }),
    });

    const result = await response.json();

    if (!result.data || result.data.length === 0) {
      throw new Error('No price data returned');
    }

    const formatted = result.data.map((entry) => ({
      crop: entry.commodity,
      price: entry.modal_price,
      market: entry.market,
      date: entry.date,
    }));

    return formatted;
  } catch (error) {
    console.error('Agmarknet API error:', error);
    return fallbackPrices;
  }
};

export const getSmartRecommendations = async () => {
  try {
    const prices = await getMarketPrices();

    const recs = prices.map((item) => {
      if (item.price < 20) {
        return { message: `Hold ${item.crop} in ${item.market}—price may rise soon.` };
      } else {
        return { message: `Sell ${item.crop} in ${item.market}—good price at ₹${item.price}/kg.` };
      }
    });

    return recs;
  } catch (error) {
    console.error('Error generating recommendations:', error);
    return fallbackRecommendations;
  }
};