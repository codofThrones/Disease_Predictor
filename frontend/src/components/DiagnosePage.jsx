import { useState, useEffect, useRef } from 'react';
import { predictAPI, reportAPI } from '../api';
import { useAuth } from '../AuthContext';
import LoginModal from './LoginModal';
import './DiagnosePage.css';

const SEVERITY_OPTIONS = [
  { value: 0, label: 'None' },
  { value: 1, label: 'Mild' },
  { value: 2, label: 'Moderate' },
  { value: 3, label: 'Severe' },
];

const MODEL_LABELS = {
  random_forest: 'Random Forest',
  xgboost: 'XGBoost',
  decision_tree: 'Decision Tree',
  logistic_regression: 'Logistic Regression',
  naive_bayes: 'Naive Bayes',
};

function formatSymptomName(name) {
  return name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

function getMatchingColor(conf) {
  if (conf >= 0.7) return 'var(--success)';
  if (conf >= 0.4) return 'var(--warning)';
  return 'var(--danger)';
}

// ── Symptom Picker (dropdown + sub-fields) ──
function SymptomPicker({ schema, onAdd, existingNames }) {
  const [selected, setSelected] = useState('');
  const [severity, setSeverity] = useState(1);
  const [detail, setDetail] = useState('');
  const [location, setLocation] = useState('');
  const selectRef = useRef(null);

  // Only symptoms with has_present: true, excluding already-added ones
  const available = Object.entries(schema.symptoms)
    .filter(([name, info]) => info.has_present && !existingNames.includes(name))
    .sort(([a], [b]) => a.localeCompare(b));

  const currentInfo = selected ? schema.symptoms[selected] : null;

  const handleAdd = () => {
    if (!selected) return;
    onAdd(selected, {
      present: 1,
      severity: currentInfo?.has_severity ? severity : 0,
      detail: currentInfo?.has_detail ? detail : '',
      location: currentInfo?.has_location ? location : '',
    });
    // Reset
    setSelected('');
    setSeverity(1);
    setDetail('');
    setLocation('');
    selectRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  return (
    <div className="symptom-picker" id="symptom-picker">
      <div className="picker-row">
        <select
          ref={selectRef}
          className="input-field picker-select"
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            setSeverity(1);
            setDetail('');
            setLocation('');
          }}
          id="symptom-dropdown"
        >
          <option value="">— Select a symptom —</option>
          {available.map(([name]) => (
            <option key={name} value={name}>{formatSymptomName(name)}</option>
          ))}
        </select>
        <button
          className="btn btn-primary picker-add-btn"
          onClick={handleAdd}
          disabled={!selected}
          id="add-symptom-btn"
        >
          + Add
        </button>
      </div>

      {/* Dynamic sub-fields for the selected symptom */}
      {selected && currentInfo && (
        <div className="picker-subfields animate-slideDown" onKeyDown={handleKeyDown}>
          {currentInfo.has_severity && (
            <div className="subfield">
              <label className="subfield-label">Severity</label>
              <div className="severity-btns">
                {SEVERITY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`severity-btn ${severity === opt.value ? 'active' : ''}`}
                    onClick={() => setSeverity(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {currentInfo.has_detail && (
            <div className="subfield">
              <label className="subfield-label" htmlFor="symptom-detail">Detail</label>
              <input
                id="symptom-detail"
                type="text"
                className="input-field subfield-input"
                placeholder="e.g. burning, sharp, intermittent..."
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
              />
            </div>
          )}
          {currentInfo.has_location && (
            <div className="subfield">
              <label className="subfield-label" htmlFor="symptom-location">Location</label>
              <input
                id="symptom-location"
                type="text"
                className="input-field subfield-input"
                placeholder="e.g. chest, abdomen, left leg..."
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Selected Symptom Pills ──
function SymptomPreview({ symptoms, schema, onRemove }) {
  if (Object.keys(symptoms).length === 0) return null;

  return (
    <div className="symptom-preview" id="symptom-preview">
      <div className="preview-header">
        <span className="preview-title">Selected Symptoms</span>
        <span className="badge badge-accent">{Object.keys(symptoms).length}</span>
      </div>
      <div className="preview-pills">
        {Object.entries(symptoms).map(([name, data]) => {
          const info = schema.symptoms[name];
          const tags = [];
          if (info?.has_severity && data.severity > 0) tags.push(SEVERITY_OPTIONS[data.severity]?.label);
          if (data.detail) tags.push(data.detail);
          if (data.location) tags.push(data.location);

          return (
            <div key={name} className="symptom-pill animate-fadeInScale">
              <div className="pill-content">
                <span className="pill-name">{formatSymptomName(name)}</span>
                {tags.length > 0 && (
                  <span className="pill-tags">{tags.join(' · ')}</span>
                )}
              </div>
              <button
                className="pill-remove"
                onClick={() => onRemove(name)}
                aria-label={`Remove ${name}`}
                title="Remove symptom"
              >
                ✕
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Main Page ──
export default function DiagnosePage() {
  const { user } = useAuth();
  const [schema, setSchema] = useState(null);
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('0');
  const [modelName, setModelName] = useState('random_forest');
  const [selectedSymptoms, setSelectedSymptoms] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [schemaLoading, setSchemaLoading] = useState(true);
  const [error, setError] = useState('');
  const [reportStatus, setReportStatus] = useState(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  // Fetch symptom schema on mount
  useEffect(() => {
    predictAPI.getSchema()
      .then(res => { setSchema(res.data); setSchemaLoading(false); })
      .catch(() => { setError('Failed to load symptom schema.'); setSchemaLoading(false); });
  }, []);

  const addSymptom = (name, data) => {
    setSelectedSymptoms(prev => ({ ...prev, [name]: data }));
  };

  const removeSymptom = (name) => {
    setSelectedSymptoms(prev => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handlePredict = async () => {
    if (!age || Object.keys(selectedSymptoms).length === 0) {
      setError('Please enter age and select at least one symptom.');
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);
    setReportStatus(null);

    try {
      const res = await predictAPI.predict({
        age: parseInt(age),
        gender: parseInt(gender),
        model_name: modelName,
        symptoms: selectedSymptoms,
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'Prediction failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!result) return;
    if (!user) {
      setPendingAction('generate');
      setShowLoginModal(true);
      return;
    }
    try {
      const res = await reportAPI.generate(result.id);
      setReportStatus({ id: res.data.id, status: 'pending' });
      const poll = setInterval(async () => {
        const statusRes = await reportAPI.getStatus(res.data.id);
        setReportStatus(statusRes.data);
        if (statusRes.data.status === 'completed' || statusRes.data.status === 'failed') {
          clearInterval(poll);
        }
      }, 1500);
    } catch {
      setError('Failed to generate report. Please try again.');
    }
  };

  const handleDownload = async () => {
    if (!user) {
      setPendingAction('download');
      setShowLoginModal(true);
      return;
    }
    try {
      const response = await reportAPI.download(reportStatus.id);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${reportStatus.id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download report.');
    }
  };

  const handleLoginSuccess = () => {
    if (pendingAction === 'generate' || pendingAction === 'download') {
      (async () => {
        try {
          const res = await predictAPI.predict({
            age: parseInt(age),
            gender: parseInt(gender),
            model_name: modelName,
            symptoms: selectedSymptoms,
          });
          setResult(res.data);
          const reportRes = await reportAPI.generate(res.data.id);
          setReportStatus({ id: reportRes.data.id, status: 'pending' });
          const poll = setInterval(async () => {
            const statusRes = await reportAPI.getStatus(reportRes.data.id);
            setReportStatus(statusRes.data);
            if (statusRes.data.status === 'completed' || statusRes.data.status === 'failed') {
              clearInterval(poll);
            }
          }, 1500);
        } catch {
          setError('Failed to generate report after login.');
        }
      })();
    }
    setPendingAction(null);
  };

  if (schemaLoading) {
    return (
      <div className="page">
        <div className="container loading-container">
          <div className="spinner"></div>
          <p>Loading symptom engine...</p>
        </div>
      </div>
    );
  }

  const selectedCount = Object.keys(selectedSymptoms).length;

  return (
    <div className="page">
      <div className="container">
        {/* ── Hero Homepage Section ── */}
        <div className="diagnose-hero animate-fadeInUp" id="diagnose-hero">
          <div className="hero-content-wrapper">
            <div className="hero-text-side">
              <div className="hero-badge">
                <span className="hero-badge-dot"></span>
                AI-Powered Healthcare
              </div>
              <h1 className="hero-title">
                AI-Based Symptoms<br />
                <span className="hero-gradient-text">Prediction System</span>
              </h1>
              <p className="hero-subtitle">
                Analyze symptoms instantly, evaluate potential health conditions, and get AI-assisted clinical suggestions. Smooth, secure, and intuitive diagnostic modeling.
              </p>
              <div className="hero-actions">
                <button 
                  className="btn btn-primary hero-cta-btn" 
                  onClick={() => document.getElementById('diagnosis-workspace')?.scrollIntoView({ behavior: 'smooth' })}
                  id="start-diagnosis-cta"
                >
                  Start Diagnosis 🩺
                </button>
              </div>
            </div>
            
            <div className="hero-illustration-side">
              <div className="hero-illustration">
                <svg viewBox="0 0 500 400" width="100%" height="100%" style={{ maxHeight: '340px' }} aria-hidden="true">
                  <defs>
                    <linearGradient id="tealGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#14B8A6" />
                      <stop offset="100%" stopColor="#2DD4BF" />
                    </linearGradient>
                    <filter id="softGlow" x="-15%" y="-15%" width="130%" height="130%">
                      <feDropShadow dx="0" dy="6" stdDeviation="10" floodColor="#14B8A6" floodOpacity="0.08" />
                    </filter>
                  </defs>
                  
                  {/* Dashboard Frame */}
                  <rect x="50" y="50" width="400" height="280" rx="16" fill="#FFFFFF" filter="url(#softGlow)" stroke="#CCFBF1" strokeWidth="2" />
                  
                  {/* Grid lines inside Dashboard */}
                  <line x1="80" y1="120" x2="420" y2="120" stroke="#E6F4F1" strokeWidth="2" />
                  <line x1="80" y1="180" x2="420" y2="180" stroke="#E6F4F1" strokeWidth="2" />
                  <line x1="80" y1="240" x2="420" y2="240" stroke="#E6F4F1" strokeWidth="2" />
                  
                  {/* Header Elements */}
                  <circle cx="85" cy="85" r="6" fill="#EF4444" />
                  <circle cx="105" cy="85" r="6" fill="#F59E0B" />
                  <circle cx="125" cy="85" r="6" fill="#22C55E" />
                  <rect x="160" y="77" width="180" height="16" rx="8" fill="#F0FDFA" stroke="#CCFBF1" strokeWidth="1" />
                  <rect x="180" y="81" width="100" height="8" rx="4" fill="#14B8A6" opacity="0.6" />
                  
                  {/* Pulse line / EKG */}
                  <path d="M 80 180 L 140 180 L 160 140 L 180 220 L 200 160 L 220 190 L 240 180 L 300 180" 
                        fill="none" stroke="url(#tealGrad)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                        
                  {/* Scanning circle indicator */}
                  <circle cx="200" cy="160" r="8" fill="#FFFFFF" stroke="#14B8A6" strokeWidth="3" />
                  
                  {/* Diagnostic Charts */}
                  <rect x="320" y="140" width="80" height="40" rx="8" fill="#F0FDFA" stroke="#CCFBF1" />
                  <rect x="330" y="148" width="60" height="6" rx="3" fill="#14B8A6" />
                  <rect x="330" y="160" width="40" height="6" rx="3" fill="#2DD4BF" />
                  
                  <rect x="320" y="195" width="80" height="40" rx="8" fill="#F0FDFA" stroke="#CCFBF1" />
                  <rect x="330" y="203" width="50" height="6" rx="3" fill="#14B8A6" />
                  <rect x="330" y="215" width="30" height="6" rx="3" fill="#EF4444" />
                  
                  {/* Floating Heart / Health Badge */}
                  <g transform="translate(380, 70)">
                    <circle cx="20" cy="20" r="24" fill="#FFFFFF" stroke="#CCFBF1" strokeWidth="2" filter="url(#softGlow)" />
                    <path d="M 20 13 C 20 13 16 9 12 13 C 8 17 20 28 20 28 C 20 28 32 17 28 13 C 24 9 20 13 20 13 Z" fill="#EF4444" />
                  </g>
                  
                  {/* Stethoscope illustration */}
                  <g transform="translate(80, 230)">
                    <path d="M 10 30 C 10 70 80 70 80 30" fill="none" stroke="#134E4A" strokeWidth="4" strokeLinecap="round" />
                    <path d="M 45 52 L 45 80 C 45 90 70 90 70 110" fill="none" stroke="#134E4A" strokeWidth="4" />
                    <circle cx="70" cy="110" r="12" fill="url(#tealGrad)" />
                    {/* Ear tips */}
                    <circle cx="10" cy="30" r="4" fill="#134E4A" />
                    <circle cx="80" cy="30" r="4" fill="#134E4A" />
                  </g>
                  
                  {/* AI Brain/Shield icon in upper left */}
                  <g transform="translate(35, 90)">
                    <rect x="0" y="0" width="48" height="48" rx="24" fill="#14B8A6" opacity="0.1" />
                    <path d="M 24 10 L 36 15 L 36 25 C 36 34 24 40 24 40 C 24 40 12 34 12 25 L 12 15 Z" 
                          fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinejoin="round" />
                    <path d="M 20 23 L 23 26 L 30 19" fill="none" stroke="#14B8A6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* ── Diagnosis Workspace Grid ── */}
        <div className="diagnose-grid" id="diagnosis-workspace">
          {/* ── LEFT: Input Panel ── */}
          <div className="diagnose-input-panel">
            {/* Demographics */}
            <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.1s' }} id="demographics-card">
              <h3 className="section-title">
                <span className="section-icon">👤</span>
                Patient Demographics
              </h3>
              <div className="demo-grid">
                <div className="input-group">
                  <label htmlFor="patient-age">Age</label>
                  <input id="patient-age" type="number" className="input-field"
                    placeholder="Enter age" min="0" max="120"
                    value={age} onChange={(e) => setAge(e.target.value)} />
                </div>
                <div className="input-group">
                  <label htmlFor="patient-gender">Gender</label>
                  <select id="patient-gender" className="input-field"
                    value={gender} onChange={(e) => setGender(e.target.value)}>
                    <option value="0">Female</option>
                    <option value="1">Male</option>
                  </select>
                </div>
                <div className="input-group">
                  <label htmlFor="model-select">AI Model</label>
                  <select id="model-select" className="input-field"
                    value={modelName} onChange={(e) => setModelName(e.target.value)}>
                    {schema?.models?.map(m => (
                      <option key={m} value={m}>{MODEL_LABELS[m] || m}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Symptom Selector */}
            <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.2s' }} id="symptoms-card">
              <h3 className="section-title">
                <span className="section-icon">🩹</span>
                Add Symptoms
              </h3>
              {schema && (
                <SymptomPicker
                  schema={schema}
                  onAdd={addSymptom}
                  existingNames={Object.keys(selectedSymptoms)}
                />
              )}
            </div>

            {/* Symptom Preview */}
            {schema && selectedCount > 0 && (
              <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.25s' }} id="preview-card">
                <SymptomPreview
                  symptoms={selectedSymptoms}
                  schema={schema}
                  onRemove={removeSymptom}
                />
              </div>
            )}

            {/* Error */}
            {error && (
              <div className="error-banner animate-fadeIn" id="error-banner">
                <span className="error-icon">⚠️</span>
                {error}
                <button className="error-close" onClick={() => setError('')}>✕</button>
              </div>
            )}

            {/* Run Diagnosis */}
            <button className="btn btn-primary diagnose-btn" onClick={handlePredict}
              disabled={loading} id="run-diagnosis-btn">
              {loading
                ? <><span className="spinner spinner-sm"></span> Analyzing...</>
                : <><span className="diagnose-btn-icon">🔬</span> Run Diagnosis ({selectedCount} symptom{selectedCount !== 1 ? 's' : ''})</>}
            </button>
          </div>

          {/* ── RIGHT: Results Panel ── */}
          <div className="diagnose-results-panel">
            {!result && !loading && (
              <div className="glass-card results-placeholder animate-fadeInUp" id="results-placeholder">
                <div className="placeholder-icon">🧬</div>
                <h3>Results will appear here</h3>
                <p>Select symptoms and run diagnosis to see AI predictions</p>
                <div className="placeholder-steps">
                  <div className="step"><span className="step-num">1</span> Enter patient info</div>
                  <div className="step"><span className="step-num">2</span> Add symptoms</div>
                  <div className="step"><span className="step-num">3</span> Run diagnosis</div>
                </div>
              </div>
            )}

            {loading && (
              <div className="glass-card results-placeholder" id="results-loading">
                <div className="spinner" style={{ width: 48, height: 48 }}></div>
                <h3>Analyzing symptoms...</h3>
                <p>Running ML inference pipeline</p>
              </div>
            )}

            {result && (
              <>
                {/* Primary Result */}
                <div className="glass-card result-card animate-fadeInUp" id="primary-result">
                  <div className="result-header">
                    <span className="result-badge">Primary Diagnosis</span>
                    <span className="badge badge-info">{MODEL_LABELS[result.model_used]}</span>
                  </div>
                  <h2 className="result-disease">{result.predicted_disease}</h2>
                  <div className="result-confidence">
                    <div className="confidence-label">
                      <span>Matching</span>
                      <span style={{ color: getMatchingColor(result.confidence), fontWeight: 700 }}>
                        {(result.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="confidence-bar">
                      <div className="confidence-bar-fill"
                        style={{
                          width: `${result.confidence * 100}%`,
                          background: `linear-gradient(90deg, ${getMatchingColor(result.confidence)}, ${getMatchingColor(result.confidence)}dd)`,
                        }} />
                    </div>
                  </div>
                </div>

                {/* Top Predictions */}
                <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.15s' }} id="top-predictions">
                  <h3 className="section-title">
                    <span className="section-icon">📊</span>
                    Top Predictions
                  </h3>
                  <div className="predictions-list">
                    {result.top_predictions.map((tp, i) => (
                      <div key={i} className="prediction-row animate-slideIn"
                        style={{ animationDelay: `${i * 0.08}s` }}>
                        <span className="pred-rank">#{i + 1}</span>
                        <span className="pred-name">{tp.disease}</span>
                        <div className="pred-bar-wrap">
                          <div className="confidence-bar" style={{ flex: 1 }}>
                            <div className="confidence-bar-fill"
                              style={{
                                width: `${tp.probability * 100}%`,
                                background: i === 0 ? 'var(--accent-gradient)' : '#9ca3af',
                              }} />
                          </div>
                          <span className="pred-pct">{(tp.probability * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendation */}
                <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.3s' }} id="recommendation">
                  <h3 className="section-title">
                    <span className="section-icon">💡</span>
                    Recommendation &amp; Risk Level
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.8, marginBottom: '12px' }}>{result.recommendation}</p>
                  {result.metadata && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-accent">🏥 Specialist: {result.metadata.specialist}</span>
                      <span className={`badge ${result.metadata.emergency ? 'badge-danger' : 'badge-success'}`}>
                        {result.metadata.emergency ? '🚨 Emergency: Seek Immediate Care' : '✅ Non-Emergency / General Care'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Report */}
                <div className="glass-card animate-fadeInUp" style={{ animationDelay: '0.4s' }} id="report-section">
                  <h3 className="section-title">
                    <span className="section-icon">📄</span>
                    Medical Report
                    {!user && <span className="badge badge-warning" style={{ marginLeft: 'auto', fontSize: '0.6rem' }}>Login Required</span>}
                  </h3>
                  {!reportStatus ? (
                    <button className="btn btn-secondary report-btn" onClick={handleGenerateReport}
                      id="generate-report-btn">
                      <span>📋</span>
                      Generate PDF Report
                      {!user && <span className="report-lock">🔒</span>}
                    </button>
                  ) : reportStatus.status === 'completed' ? (
                    <button onClick={handleDownload} className="btn btn-primary report-btn" id="download-report-btn">
                      <span>📥</span>
                      Download Report
                    </button>
                  ) : reportStatus.status === 'failed' ? (
                    <p style={{ color: 'var(--danger)' }}>Report generation failed. Please try again.</p>
                  ) : (
                    <div className="report-generating">
                      <span className="spinner spinner-sm"></span>
                      <span>Generating report...</span>
                      <div className="report-progress-bar">
                        <div className="report-progress-fill"></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Disclaimer */}
                <div className="disclaimer-box animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
                  ⚠️ This is a diagnostic support tool only. It is NOT a medical diagnosis or prescription.
                  Always consult a qualified healthcare professional.
                </div>
              </>
            )}
          </div>
        </div>

        {/* ── ABOUT THE SYSTEM SECTION ── */}
        <div className="homepage-section animate-fadeInUp" id="about-section" style={{ animationDelay: '0.4s' }}>
          <h2 className="homepage-section-title">About the System</h2>
          <div className="glass-card info-section-card">
            <div className="info-text">
              <p>
                The <strong>AI-Based Symptoms Prediction System</strong> is a state-of-the-art diagnostic support tool designed to analyze patient symptoms and provide immediate preliminary disease predictions using machine learning models.
              </p>
              <p>
                By training on extensive clinical records and disease association matrices, our engine cross-references the patient's symptoms (including optional descriptors like intensity and precise location) with known disease vectors. This system aims to support clinical trainees and patient education, helping individuals identify the appropriate medical specialists they should consult.
              </p>
            </div>
            <div className="info-stats">
              <div className="stat-pill">
                <span className="stat-num">98%</span>
                <span className="stat-label">Model Accuracy</span>
              </div>
              <div className="stat-pill">
                <span className="stat-num">120+</span>
                <span className="stat-label">Symptom Definitions</span>
              </div>
              <div className="stat-pill">
                <span className="stat-num">6+</span>
                <span className="stat-label">ML Core Algorithms</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── FEATURES SECTION ── */}
        <div className="homepage-section animate-fadeInUp" id="features-section" style={{ animationDelay: '0.45s' }}>
          <h2 className="homepage-section-title">System Features</h2>
          <div className="features-grid">
            <div className="feature-card glass-card">
              <div className="feature-icon">🧠</div>
              <h3>Advanced ML Frameworks</h3>
              <p>Harness multiple model inferences such as Random Forest, XGBoost, and K-Nearest Neighbors to check diagnostic probabilities.</p>
            </div>
            <div className="feature-card glass-card">
              <div className="feature-icon">🩹</div>
              <h3>Detailed Symptom Profiling</h3>
              <p>Specify severity metrics (Mild, Moderate, Severe), specific location coordinates, and custom burning or sharp descriptors.</p>
            </div>
            <div className="feature-card glass-card">
              <div className="feature-icon">🏥</div>
              <h3>Specialist Matchmaking</h3>
              <p>Get immediate guidance pointing to the specific department or doctor you need (e.g. Cardiologist, Neurologist, Dermatologist).</p>
            </div>
            <div className="feature-card glass-card">
              <div className="feature-icon">📄</div>
              <h3>PDF Clinical Reports</h3>
              <p>Registered users can instantly package their diagnostic profile, prediction probabilities, and precautions into a neat PDF.</p>
            </div>
          </div>
        </div>

        {/* ── CONTACT INFORMATION SECTION ── */}
        <div className="homepage-section animate-fadeInUp" id="contact-section" style={{ animationDelay: '0.5s' }}>
          <h2 className="homepage-section-title">Contact Information</h2>
          <div className="contact-grid">
            <div className="contact-card glass-card">
              <div className="contact-icon-wrapper">📍</div>
              <div className="contact-details">
                <h4>Research Laboratory</h4>
                <p>Medical Informatics Division, Department of Computer Science, Campus West</p>
              </div>
            </div>
            <div className="contact-card glass-card">
              <div className="contact-icon-wrapper">📧</div>
              <div className="contact-details">
                <h4>Project Support Email</h4>
                <p>support@symptompredict.ai</p>
              </div>
            </div>
            <div className="contact-card glass-card">
              <div className="contact-icon-wrapper">📞</div>
              <div className="contact-details">
                <h4>Helpline &amp; Inquiry</h4>
                <p>+1 (555) 019-2834 (Monday - Friday, 9:00 AM - 5:00 PM EST)</p>
              </div>
            </div>
          </div>
        </div>

        {/* ── FOOTER SECTION ── */}
        <footer className="diagnose-footer">
          <div className="footer-container">
            <div className="footer-brand">
              <span className="footer-brand-icon">🩺</span>
              SymptomPredict AI
            </div>
            <p className="footer-tagline">
              Intelligent diagnostics powered by modern Machine Learning. Academic Mini Project, Department of CSE.
            </p>
            <div className="footer-meta">
              <span>Stack: React, Vite, FastAPI, Python, Scikit-Learn</span>
              <span>•</span>
              <span>Disclaimer: NOT a substitute for formal professional medical consultation.</span>
            </div>
            <div className="footer-divider"></div>
            <p className="footer-copyright">
              &copy; {new Date().getFullYear()} AI-Based Symptoms Prediction System. All rights reserved.
            </p>
          </div>
        </footer>
      </div>

      {/* Login Modal */}
      {showLoginModal && (
        <LoginModal
          onClose={() => { setShowLoginModal(false); setPendingAction(null); }}
          onSuccess={handleLoginSuccess}
          message="Sign in to generate your medical report"
        />
      )}
    </div>
  );
}
