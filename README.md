# Predictive Engineering Intelligence Platform (PEIP)

A multi-agent system that connects to a GitHub repo, analyzes its history, assigns health scores per component, predicts which parts will fail in the next 90 days, and generates a CEO-readable business impact report.

## Tech Stack

- **Backend**: Python 3.11+, FastAPI
- **Multi-agent orchestration**: LangGraph
- **Code analysis**: PyDriller, Radon, GitPython
- **Database + Auth**: Supabase
- **Frontend**: Next.js 14 App Router, Tailwind CSS, Recharts
- **AI (report only)**: Anthropic Claude API

## Setup

### Backend

```bash
cd backend
pip install -r requirements.txt

# Set environment variables
export SUPABASE_URL=your_supabase_url
export SUPABASE_ANON_KEY=your_anon_key
export SUPABASE_SERVICE_KEY=your_service_key
export ANTHROPIC_API_KEY=your_anthropic_key
export GITHUB_TOKEN=your_github_token

# Run the backend
python main.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Endpoints

- `POST /api/analyze` - Start analysis of a repo
- `GET /api/runs/{run_id}` - Get analysis status
- `GET /api/repos/{repo_id}/scores` - Get component scores
- `GET /api/repos/{repo_id}/report` - Get latest report
- `POST /api/auth/signup` - User signup
- `POST /api/auth/login` - User login

## Agent Architecture

1. **IngestionAgent** - Clones repo and extracts commit history
2. **CodeHealthAgent** - Calculates complexity and maintainability
3. **BugPatternAgent** - Analyzes bug patterns from commits
4. **PredictionAgent** - Predicts failure probability
5. **ReportSynthesisAgent** - Generates CEO-readable report

## Environment Variables

Create `.env` files with:

```
# Backend (.env)
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_KEY=
ANTHROPIC_API_KEY=
GITHUB_TOKEN=

# Frontend (.env.local)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```