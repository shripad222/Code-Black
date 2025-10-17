import React, { useEffect, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { getAnalyticsData } from '../services/analytics';
import { useTranslation } from 'react-i18next';
import 'bootstrap/dist/css/bootstrap.min.css';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

function Analytics() {
  const [earningsData, setEarningsData] = useState([]);
  const [buyers, setBuyers] = useState([]);
  const { t } = useTranslation();

  useEffect(() => {
    const fetchData = async () => {
      const { earnings, buyerScores } = await getAnalyticsData();
      setEarningsData(earnings);
      setBuyers(buyerScores);
    };
    fetchData();
  }, []);

  const chartData = {
    labels: earningsData.map((e) => e.date),
    datasets: [
      {
        label: t('analytics.earningsLabel'),
        data: earningsData.map((e) => e.amount),
        borderColor: 'green',
        backgroundColor: 'lightgreen'
      }
    ]
  };

  return (
    <div className="container mt-5">
      <h2>📈 {t('analytics.title')}</h2>

      <section className="mt-4">
        <h4>💰 {t('analytics.earningsHeading')}</h4>
        <Line data={chartData} />
      </section>

      <section className="mt-5">
        <h4>🤝 {t('analytics.reliabilityHeading')}</h4>
        <ul className="list-group">
          {buyers.map((buyer) => (
            <li key={buyer.name} className="list-group-item">
              {buyer.name} – {t('analytics.score')}: {buyer.score}/100
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default Analytics;