import { useState, useEffect } from 'react';
import { predictAPI } from '../api';
import { Link } from 'react-router-dom';
import './HistoryPage.css';

export default function HistoryPage() {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    predictAPI.getHistory()
      .then(res => {
        setPredictions(res.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const getMatchingColor = (conf) => {
    if (conf >= 0.7) return 'var(--success)';
    if (conf >= 0.4) return 'var(--warning)';
    return 'var(--danger)';
  };

  if (loading) {
    return (
      <div className="page">
        <div className="container loading-container">
          <div className="spinner"></div>
          <p>Loading history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container">
        <div className="history-header animate-fadeInUp" id="history-header">
          <div className="history-badge">
            <span className="history-badge-icon">📋</span>
            Your Diagnostics
          </div>
          <h1>Prediction History</h1>
          <p>Review your past diagnostic assessments and results</p>
        </div>

        {predictions.length === 0 ? (
          <div className="glass-card history-empty animate-fadeInUp" id="history-empty">
            <div className="history-empty-icon">🔬</div>
            <h3>No predictions yet</h3>
            <p>Run your first diagnosis to see results here</p>
            <Link to="/" className="btn btn-primary" style={{ marginTop: 16 }} id="start-diagnosis-link">
              Start Diagnosis
            </Link>
          </div>
        ) : (
          <div className="history-list" id="history-list">
            {predictions.map((pred, i) => (
              <div key={pred.id}
                className="glass-card history-item animate-fadeInUp"
                style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="history-item-main">
                  <div className="history-item-left">
                    <h3 className="history-disease">{pred.predicted_disease}</h3>
                    <div className="history-meta">
                      <span className="badge badge-accent">
                        {pred.model_used.replace(/_/g, ' ')}
                      </span>
                      <span className="history-date">
                        {new Date(pred.timestamp).toLocaleDateString('en-US', {
                          year: 'numeric', month: 'short', day: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                  <div className="history-confidence">
                    <span className="history-conf-value" style={{ color: getMatchingColor(pred.confidence) }}>
                      {(pred.confidence * 100).toFixed(1)}%
                    </span>
                    <span className="history-conf-label">matching</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
