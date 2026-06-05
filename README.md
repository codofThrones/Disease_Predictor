<div align="center">

# 🩺 Diagnosis AI

**AI-Powered Clinical Screening & Disease Prediction Platform**

[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![XGBoost](https://img.shields.io/badge/XGBoost-97.25%25_F1-FF6600)](https://xgboost.readthedocs.io)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/compose/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Analyze symptoms instantly · Predict diseases with ML · Generate PDF reports

</div>

---

## 📋 Table of Contents

- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Model Performance](#-model-performance)
- [Project Structure](#-project-structure)
- [Quick Start (Docker)](#-quick-start-docker)
- [Manual Setup](#-manual-setup)
- [API Reference](#-api-reference)
- [Environment Variables](#-environment-variables)
- [Deployment (GCP Cloud Run)](#-deployment-gcp-cloud-run)
- [Contributing](#-contributing)

---

## 🏗 Architecture

```
┌──────────────────┐         ┌──────────────────────────────┐
│                  │  HTTP   │          Backend              │
│  React Frontend  │◄──────►│  FastAPI + Uvicorn            │
│  (Nginx / Vite)  │  :80   │  :8000                        │
│                  │        │                                │
│  ┌────────────┐  │        │  ┌──────────┐ ┌────────────┐  │
│  │ DiagnosePg │  │        │  │ ML Engine│ │ Auth (JWT) │  │
│  │ HistoryPg  │  │        │  │ XGBoost  │ │ SQLAlchemy │  │
│  │ Auth Pages │  │        │  │ RF, LR.. │ │ SQLite/PG  │  │
│  └────────────┘  │        │  └──────────┘ └────────────┘  │
│                  │        │                                │
│  AuthContext     │        │  ┌──────────────────────────┐  │
│  API Layer       │        │  │ Report Engine (ReportLab)│  │
│  React Router    │        │  │ → PDF Generation         │  │
└──────────────────┘        │  └──────────────────────────┘  │
                            └──────────────────────────────┘
```

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, Vite 8, React Router | SPA with dark clinical UI |
| **Backend** | FastAPI, Uvicorn, Pydantic | REST API with async support |
| **ML Models** | scikit-learn, XGBoost, NumPy, Pandas | Disease prediction inference |
| **Auth** | python-jose (JWT), passlib (bcrypt) | Token-based authentication |
| **Database** | SQLAlchemy, SQLite (dev) / PostgreSQL (prod) | Users, predictions, reports |
| **Reports** | ReportLab | Async PDF report generation |
| **Deployment** | Docker, Nginx, GCP Cloud Run | Containerized production |
| **CI/CD** | GitHub Actions | Automated build & deploy |

---

## 📊 Model Performance

Trained on the **NLICE dataset** from Kaggle with 5 production models:

| Model | F1 Score | File Size | Inference Speed |
|---|---|---|---|
| 🥇 **XGBoost** | **97.25%** | 7.5 MB | ⚡ Fast |
| 🥈 **Random Forest** | **96.34%** | 112 MB | ⚡ Fast |
| 🥉 **Logistic Regression** | **95.12%** | 99 KB | ⚡⚡ Fastest |
| **Decision Tree** | ~93% | 178 KB | ⚡⚡ Fastest |
| **Naive Bayes** | ~90% | 191 KB | ⚡⚡ Fastest |

---

## 📁 Project Structure

```
disease_predictor/
├── backend/
│   ├── app/
│   │   ├── main.py            # FastAPI app entry point
│   │   ├── config.py          # Environment-based settings
│   │   └── database.py        # SQLAlchemy engine & session
│   ├── auth/
│   │   └── auth.py            # JWT authentication logic
│   ├── ml/
│   │   ├── inference.py       # ML prediction engine
│   │   ├── loader.py          # Lazy model loader with caching
│   │   └── preprocessing.py   # Feature vector builder
│   ├── models/
│   │   └── db_models.py       # SQLAlchemy ORM models
│   ├── routes/
│   │   ├── auth.py            # /api/auth endpoints
│   │   ├── predict.py         # /api/predict + /api/schema
│   │   └── report.py          # /api/reports endpoints
│   ├── reports/
│   │   └── report_service.py  # PDF generation service
│   ├── schemas/
│   │   └── schemas.py         # Pydantic request/response models
│   ├── saved_artifacts/       # Trained model .pkl files
│   ├── Dockerfile
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DiagnosePage.jsx   # Main diagnosis UI
│   │   │   ├── HistoryPage.jsx    # Prediction history
│   │   │   ├── LoginPage.jsx      # Login form
│   │   │   ├── RegisterPage.jsx   # Registration form
│   │   │   ├── LoginModal.jsx     # In-page login modal
│   │   │   └── Navbar.jsx         # Navigation bar
│   │   ├── App.jsx            # Router & layout
│   │   ├── AuthContext.jsx    # Auth state management
│   │   ├── api.js             # Axios API layer
│   │   └── index.css          # Global styles
│   ├── nginx.conf             # Nginx SPA config
│   ├── Dockerfile
│   └── package.json
├── notebooks/                 # Training & evaluation notebooks
├── .github/
│   └── workflows/
│       └── deploy.yml         # CI/CD pipeline
├── docker-compose.yml         # Development environment
├── docker-compose.prod.yml    # Production environment
├── .gitignore
├── .gitattributes             # Git LFS tracking
└── README.md
```

---

## 🚀 Quick Start (Docker)

The fastest way to run the full application:

```bash
# 1. Clone the repository
git clone https://github.com/YOUR_USERNAME/Disease_Predictor.git
cd Disease_Predictor

# 2. Copy environment config
cp backend/.env.example backend/.env
# Edit backend/.env with your SECRET_KEY

# 3. Start the application
docker-compose up --build

# 4. Access the application
#    Frontend:  http://localhost
#    API Docs:  http://localhost:8000/docs
#    Health:    http://localhost:8000/api/health
```

> **Note:** On first run, the model files (~128 MB) will be loaded from the Docker image. Initial prediction requests may take a few seconds as models are lazy-loaded into memory.

---

## 🔧 Manual Setup

### Backend

```bash
# Create a Conda environment
conda create -n diagnosisai python=3.11 -y
conda activate diagnosisai

# Install dependencies
cd backend
pip install -r requirements.txt

# Copy environment config
cp .env.example .env
# Edit .env with your settings

# Run the server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Access at `http://localhost:5173` (dev) or build for production:

```bash
npm run build
# Serve dist/ with any static file server
```

---

## 📡 API Reference

Once running, visit `http://localhost:8000/docs` for interactive Swagger documentation.

### Key Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | ❌ | System health check |
| `GET` | `/api/schema` | ❌ | Symptom schema for dynamic forms |
| `POST` | `/api/predict` | Optional | Run disease prediction |
| `GET` | `/api/predictions` | ✅ | User's prediction history |
| `POST` | `/api/auth/register` | ❌ | Create new account |
| `POST` | `/api/auth/login` | ❌ | Get JWT access token |
| `POST` | `/api/reports/{id}` | ✅ | Generate PDF report |
| `GET` | `/api/reports/{id}/download` | ✅ | Download PDF report |

---

## 🔐 Environment Variables

| Variable | Default | Description |
|---|---|---|
| `SECRET_KEY` | — | JWT signing key (**required in production**) |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Token expiry time |
| `DATABASE_URL` | `sqlite:///./diagnosisai.db` | Database connection string |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Allowed CORS origins (comma-separated) |
| `ARTIFACTS_DIR` | `saved_artifacts` | Path to ML model files |
| `REPORTS_DIR` | `generated_reports` | Path for generated PDFs |

---

## ☁️ Deployment (GCP Cloud Run)

### Prerequisites

- [Google Cloud SDK](https://cloud.google.com/sdk/docs/install)
- A GCP project with billing enabled
- Docker installed locally

### Manual Deploy

```bash
# Authenticate
gcloud auth login
gcloud config set project YOUR_PROJECT_ID

# Enable APIs
gcloud services enable artifactregistry.googleapis.com run.googleapis.com

# Create Artifact Registry repo
gcloud artifacts repositories create diagnosis-ai \
  --repository-format=docker \
  --location=us-central1

# Build & push backend
cd backend
docker build -t us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/backend:latest .
docker push us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/backend:latest

# Deploy backend to Cloud Run
gcloud run deploy diagnosis-ai-backend \
  --image us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/backend:latest \
  --region us-central1 \
  --memory 2Gi \
  --allow-unauthenticated \
  --set-env-vars "SECRET_KEY=your-production-secret"

# Build & push frontend (with backend URL)
BACKEND_URL=$(gcloud run services describe diagnosis-ai-backend --region=us-central1 --format='value(status.url)')
cd ../frontend
docker build --build-arg VITE_API_URL=${BACKEND_URL}/api -t us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/frontend:latest .
docker push us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/frontend:latest

# Deploy frontend to Cloud Run
gcloud run deploy diagnosis-ai-frontend \
  --image us-central1-docker.pkg.dev/YOUR_PROJECT_ID/diagnosis-ai/frontend:latest \
  --region us-central1 \
  --allow-unauthenticated
```

### CI/CD (Automated)

Push to `main` branch triggers the GitHub Actions workflow at `.github/workflows/deploy.yml`. See the [GCP Setup Guide](docs/gcp-setup.md) for configuring GitHub Secrets.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is an academic mini-project for the Department of Computer Science & Engineering.

---

<div align="center">
  <strong>Built with ❤️ using FastAPI, React, and scikit-learn</strong>
</div>