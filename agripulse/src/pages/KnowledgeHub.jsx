import React, { useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import { useTranslation } from 'react-i18next';

const API_KEY = 'AIzaSyBb8pZuXeHcRQh3gxkwydv_BKYFCkP2aWc';

function KnowledgeHub() {
  const [videos, setVideos] = useState([]);
  const [topic, setTopic] = useState('smart farming India');
  const { t } = useTranslation();

  useEffect(() => {
    fetchVideos(topic);
  }, [topic]);

  const fetchVideos = async (query) => {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(query)}&type=video&maxResults=6&key=${API_KEY}`;
      const response = await fetch(url);
      const data = await response.json();
      setVideos(data.items || []);
    } catch (error) {
      console.error('Error fetching videos:', error);
    }
  };

  const topics = [
    'smart farming India',
    'how to sell crops online',
    'farmer success stories India',
    'negotiation tips for farmers',
    'organic farming techniques',
    'agriculture marketing India'
  ];

  return (
    <div className="container mt-5">
      <h2>📚 {t('knowledgeHub.title')}</h2>

      {/* Topic Selector */}
      <section className="mt-4">
        <h4>🎯 {t('knowledgeHub.chooseTopic')}</h4>
        <div className="d-flex flex-wrap mb-3">
          {topics.map((tpc, idx) => (
            <button
              key={idx}
              className={`btn btn-sm me-2 mb-2 ${topic === tpc ? 'btn-dark' : 'btn-outline-dark'}`}
              onClick={() => setTopic(tpc)}
            >
              {tpc}
            </button>
          ))}
        </div>
      </section>

      {/* Educational Videos */}
      <section className="mt-4">
        <h4>🎥 {t('knowledgeHub.videosFor')} "{topic}"</h4>
        <div className="row">
          {videos.length === 0 ? (
            <p>{t('knowledgeHub.noVideos')}</p>
          ) : (
            videos.map((video, idx) => (
              <div className="col-md-6 mb-3" key={idx}>
                <div className="card shadow-sm h-100">
                  <div className="ratio ratio-16x9">
                    <iframe
                      src={`https://www.youtube.com/embed/${video.id.videoId}`}
                      title={video.snippet.title}
                      allowFullScreen
                    ></iframe>
                  </div>
                  <div className="card-body">
                    <h6>{video.snippet.title}</h6>
                    <p className="text-muted small">{video.snippet.channelTitle}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

export default KnowledgeHub;