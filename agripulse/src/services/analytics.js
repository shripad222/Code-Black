export const getAnalyticsData = async () => {
  // Simulated data for now
  return {
    earnings: [
      { date: 'Oct 1', amount: 1200 },
      { date: 'Oct 5', amount: 800 },
      { date: 'Oct 10', amount: 1500 },
    ],
    buyerScores: [
      { name: 'FreshMart Traders', score: 92 },
      { name: 'Goa Agro Co-op', score: 85 },
      { name: 'Local Buyer X', score: 70 },
    ],
  };
};