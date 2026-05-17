# 🛡️ MindGuard — AI-Powered Chrome Extension & Fullstack System

> Track, classify, and score your browsing habits with Groq LLM AI to improve your digital wellbeing.

---

## 📁 Complete Folder Structure

```
mindguard/
├── backend/                        # FastAPI Python backend
│   ├── main.py                     # Application entry point
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── api/
│       │   ├── auth.py             # POST /register, POST /login
│       │   ├── content.py          # POST /analyze-content
│       │   ├── scores.py           # GET /user-score
│       │   └── history.py          # GET /history, GET /history/daily-scores
│       ├── core/
│       │   ├── config.py           # Pydantic settings (env vars)
│       │   ├── database.py         # SQLAlchemy engine + session
│       │   └── security.py         # JWT + bcrypt helpers
│       ├── models/
│       │   ├── user.py             # User ORM model
│       │   └── session.py          # BrowsingSession + Score ORM models
│       ├── schemas/
│       │   └── schemas.py          # Pydantic request/response schemas
│       └── services/
│           ├── groq_service.py     # Groq API integration + prompt engineering
│           └── scoring_service.py  # Score calculation logic
│
├── frontend/                       # React + Vite + Tailwind dashboard
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx                 # Routes + ProtectedRoute
│       ├── index.css
│       ├── context/
│       │   └── AuthContext.jsx     # JWT auth context
│       ├── services/
│       │   └── api.js              # Axios instance
│       ├── components/
│       │   └── Layout.jsx          # Sidebar navigation
│       └── pages/
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── DashboardPage.jsx   # Score cards + charts
│           └── HistoryPage.jsx     # Paginated history table
│
├── extension/                      # Chrome Extension (MV3)
│   ├── manifest.json               # Extension config (MV3)
│   ├── background.js               # Service worker: tracking + API calls
│   ├── content.js                  # Page text extraction
│   ├── popup.html                  # Extension popup UI
│   ├── popup.js                    # Popup logic (login/status)
│   └── icons/                      # icon16.png, icon48.png, icon128.png
│
└── bert_training/                  # Standalone ML demo (NOT connected to backend)
    ├── train_bert_classifier.py    # Full BERT fine-tuning pipeline
    └── requirements_bert.txt
```

---

## 🗄️ Database Schema

```
Users
├── id (PK)
├── email (unique)
├── username (unique)
├── hashed_password
└── created_at

BrowsingSession
├── id (PK)
├── user_id (FK → Users)
├── url
├── page_title
├── category          ← educational | entertainment | toxic
├── confidence        ← 0-100 float
├── reason            ← AI explanation
├── time_spent_seconds
├── score_delta       ← points gained/lost this session
└── created_at

Scores
├── id (PK)
├── user_id (FK → Users, unique)
├── total_score
├── educational_count
├── entertainment_count
├── toxic_count
└── updated_at
```

---

## 🚀 Setup & Run Instructions

### Prerequisites
- Python 3.10+
- Node.js 18+
- Groq API key (free at https://console.groq.com)
- Chrome browser

---

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate       # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env — add your GROQ_API_KEY and change SECRET_KEY

# Start server
uvicorn main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

---

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Dashboard available at: http://localhost:5173

---

### 3. Chrome Extension Setup

1. Open Chrome → `chrome://extensions`
2. Enable **Developer Mode** (top right)
3. Click **Load Unpacked**
4. Select the `extension/` folder
5. The MindGuard icon appears in the toolbar

**Add placeholder icons** (required for the extension to load):
```bash
# Quick way to create placeholder icons (any 16/48/128px PNG works)
mkdir -p extension/icons
# Drop icon16.png, icon48.png, icon128.png into extension/icons/
```

---

### 4. BERT Training Script (Demo Only)

```bash
cd bert_training
pip install -r requirements_bert.txt
python train_bert_classifier.py
```

This saves a fine-tuned BERT model to `./bert_content_classifier/`. It is **not** connected to the backend.

---

## 🔐 Security Best Practices

| Area | Implementation |
|------|---------------|
| Passwords | bcrypt hashing via passlib |
| Auth | JWT with expiry (configurable) |
| Token storage | `localStorage` (frontend) / `chrome.storage.local` (extension) |
| CORS | Restricted to known origins |
| Input validation | Pydantic schemas on all endpoints |
| SQL injection | SQLAlchemy ORM (parameterized queries) |
| Content limit | Truncated at 5000 chars before AI analysis |
| Production | Change `SECRET_KEY`, use HTTPS, restrict CORS to exact domains |

**Production checklist:**
- Set `DEBUG=False`
- Use PostgreSQL instead of SQLite
- Set `SECRET_KEY` to a 256-bit random value (`openssl rand -hex 32`)
- Put the API behind nginx with SSL
- Add rate limiting (slowapi library)

---

## 📊 Scoring Rules

| Category | Points |
|----------|--------|
| Educational | +10 |
| Entertainment (short) | +2 |
| Entertainment (>5 min) | -1 |
| Toxic | -5 |

Configurable via `.env` variables: `SCORE_EDUCATIONAL`, `SCORE_ENTERTAINMENT`, etc.

---

## 🤖 Groq Prompt Engineering

```
System: You are a content classification AI for a digital wellbeing application.
        Classify the webpage into: Educational, Entertainment, or Toxic.
        Return ONLY valid JSON: { "category": "...", "confidence": 0-100, "reason": "..." }

User:   URL: https://example.com
        Page Title: ...
        Content: [first 3000 chars of visible text]
```

The model is called with `temperature=0.1` and `response_format: json_object` for deterministic, parseable output.

---

## 🛠️ Improvements Roadmap

### Short Term
- [ ] Email verification on registration
- [ ] Refresh token support
- [ ] Per-domain blocking for toxic sites
- [ ] Extension settings page (configure interval, toggle tracking)
- [ ] Export history as CSV

### Medium Term
- [ ] PostgreSQL migration with Alembic
- [ ] Redis caching for repeated URL classifications (same URL within 1 hour)
- [ ] WebSocket push for real-time dashboard updates
- [ ] Daily/weekly summary email notifications
- [ ] Browser history bulk import and retroactive analysis

### Long Term
- [ ] Fine-tuned open-source LLM deployed locally (privacy-first)
- [ ] Productivity streak tracking and achievements/badges
- [ ] Team/family mode with aggregate reports
- [ ] Browser extension for Firefox and Edge
- [ ] Mobile companion app (React Native)
- [ ] Replace BERT dummy script with production-grade training pipeline on real labeled datasets

---

## 📡 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Get JWT token |
| POST | `/api/analyze-content` | JWT | Classify webpage content |
| GET | `/api/user-score` | JWT | Get cumulative score |
| GET | `/api/history` | JWT | Paginated history |
| GET | `/api/history/daily-scores` | JWT | Daily aggregates for chart |
| GET | `/health` | No | Health check |

Full interactive docs: http://localhost:8000/docs
