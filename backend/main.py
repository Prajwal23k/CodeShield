"""
FastAPI Application - Main entry point for the Predictive Engineering Intelligence Platform
"""
import os
import uuid
from datetime import datetime
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import asyncio

from orchestrator import run_analysis
from supabase_client import get_supabase_client, get_supabase_admin

app = FastAPI(title="Predictive Engineering Intelligence Platform")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:3002", "http://localhost:3003"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class AnalyzeRequest(BaseModel):
    repo_url: str
    github_token: Optional[str] = None

class SignupRequest(BaseModel):
    email: str
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

analysis_runs = {}

@app.get("/")
def root():
    return {"message": "Predictive Engineering Intelligence Platform API", "version": "1.0.0"}

@app.post("/api/analyze")
async def analyze(request: AnalyzeRequest):
    run_id = f"run_{uuid.uuid4().hex[:12]}"
    
    analysis_runs[run_id] = {
        "run_id": run_id,
        "repo_url": request.repo_url,
        "status": "started",
        "current_step": "Initializing...",
        "started_at": datetime.now().isoformat(),
        "completed_at": None,
        "commit_history": {},
        "health_metrics": {},
        "bug_patterns": {},
        "predictions": {},
        "report": {},
        "report_md": None,
        "report_json": None,
        "error": None,
        "steps_log": ["Starting analysis..."],
        "agents": {
            "ingestion": {"status": "pending", "output": "", "files_count": 0},
            "code_health": {"status": "pending", "output": "", "metrics_count": 0},
            "bug_pattern": {"status": "pending", "output": "", "patterns_count": 0},
            "prediction": {"status": "pending", "output": "", "predictions_count": 0},
            "report": {"status": "pending", "output": "", "summary": ""}
        }
    }
    
    asyncio.create_task(run_analysis_async(run_id, request.repo_url, request.github_token))
    
    return {"run_id": run_id, "status": "started", "message": "Analysis started"}

async def run_analysis_async(run_id: str, repo_url: str, github_token: Optional[str] = None):
    try:
        import orchestrator
        result = orchestrator.run_analysis(repo_url, github_token, run_id)
        
        agents = {
            "ingestion": {
                "status": "completed" if result.get("commit_history") else "error",
                "output": f"Analyzed {len(result.get('commit_history', {}))} files",
                "files_count": len(result.get("commit_history", {}))
            },
            "code_health": {
                "status": "completed" if result.get("health_metrics") else "pending",
                "output": f"Calculated metrics for {len(result.get('health_metrics', {}))} files",
                "metrics_count": len(result.get("health_metrics", {}))
            },
            "bug_pattern": {
                "status": "completed" if result.get("bug_patterns") else "pending",
                "output": f"Found {len(result.get('bug_patterns', {}))} bug patterns",
                "patterns_count": len(result.get("bug_patterns", {}))
            },
            "prediction": {
                "status": "completed" if result.get("predictions") else "pending",
                "output": f"Generated {len(result.get('predictions', {}))} predictions",
                "predictions_count": len(result.get("predictions", {}))
            },
            "report": {
                "status": "completed" if result.get("report") else "pending",
                "output": "Report generated" if result.get("report") else "Pending",
                "summary": result.get("report", {}).get("summary", "") if isinstance(result.get("report"), dict) else ""
            }
        }
        
        if result.get("error"):
            analysis_runs[run_id]["current_step"] = "Error"
            analysis_runs[run_id]["steps_log"].append(f"Error: {result.get('error')}")
        else:
            analysis_runs[run_id]["current_step"] = "Completed"
            analysis_runs[run_id]["steps_log"].append("Analysis completed!")
        
        analysis_runs[run_id].update({
            "status": result.get("status", "completed"),
            "completed_at": datetime.now().isoformat(),
            "commit_history": result.get("commit_history", {}),
            "health_metrics": result.get("health_metrics", {}),
            "bug_patterns": result.get("bug_patterns", {}),
            "predictions": result.get("predictions", {}),
            "report": result.get("report", {}),
            "report_md": result.get("report", {}).get("report_md") if isinstance(result.get("report"), dict) else result.get("report"),
            "report_json": result.get("report", {}).get("report_json") if isinstance(result.get("report"), dict) else None,
            "error": result.get("error"),
            "agents": agents
        })
    except Exception as e:
        analysis_runs[run_id]["status"] = "error"
        analysis_runs[run_id]["error"] = str(e)
        analysis_runs[run_id]["current_step"] = "Error"
        analysis_runs[run_id]["steps_log"].append(f"Exception: {str(e)}")

@app.get("/api/runs/{run_id}")
async def get_run(run_id: str):
    if run_id not in analysis_runs:
        raise HTTPException(status_code=404, detail="Run not found")
    
    run_data = analysis_runs[run_id]
    
    return {
        "run_id": run_id,
        "repo_url": run_data.get("repo_url"),
        "status": run_data["status"],
        "current_step": run_data.get("current_step", "Processing..."),
        "steps_log": run_data.get("steps_log", []),
        "started_at": run_data["started_at"],
        "completed_at": run_data["completed_at"],
        "commit_history": run_data.get("commit_history", {}),
        "health_metrics": run_data.get("health_metrics", {}),
        "bug_patterns": run_data.get("bug_patterns", {}),
        "predictions": run_data.get("predictions", {}),
        "report": run_data.get("report", {}),
        "report_md": run_data.get("report_md"),
        "report_json": run_data.get("report_json"),
        "error": run_data.get("error"),
        "agents": run_data.get("agents", {
            "ingestion": {"status": "pending", "output": "", "files_count": 0},
            "code_health": {"status": "pending", "output": "", "metrics_count": 0},
            "bug_pattern": {"status": "pending", "output": "", "patterns_count": 0},
            "prediction": {"status": "pending", "output": "", "predictions_count": 0},
            "report": {"status": "pending", "output": "", "summary": ""}
        })
    }

@app.get("/api/repos/{repo_id}/scores")
async def get_scores(repo_id: str):
    scores = []
    
    # Check all runs to find matching repo
    for run_id, run_data in analysis_runs.items():
        # Using a slight hack where the dashboard will pass the repo URL as the repo_id just to get the data
        if run_data.get("status") == "completed" and (run_data.get("repo_url") == repo_id or run_data.get("run_id") == repo_id):
            predictions = run_data.get("predictions", {})
            health = run_data.get("health_metrics", {})
            
            for file_path, pred in predictions.items():
                hm = health.get(file_path, {})
                # Safely extract dict values whether they are objects or dicts
                if hasattr(hm, 'get'):
                    c_score = hm.get("complexity_score", 0)
                    c_rate = hm.get("churn_rate", 0)
                    b_factor = hm.get("bus_factor", 1)
                else:
                    c_score = getattr(hm, "complexity_score", 0)
                    c_rate = getattr(hm, "churn_rate", 0)
                    b_factor = getattr(hm, "bus_factor", 1)
                    
                if hasattr(pred, 'get'):
                    risk = pred.get("composite_risk_score", 0)
                    fail_prob = pred.get("failure_probability_90d", 0)
                else:
                    risk = getattr(pred, "composite_risk_score", 0)
                    fail_prob = getattr(pred, "failure_probability_90d", 0)
                    
                scores.append({
                    "file_path": file_path,
                    "complexity_score": c_score,
                    "churn_rate": c_rate,
                    "bus_factor": b_factor,
                    "composite_risk": risk,
                    "failure_probability_90d": fail_prob
                })
            return {"repo_id": repo_id, "scores": scores, "filesAnalyzed": len(scores), "lastAnalyzed": run_data.get("completed_at")}

    return {"repo_id": repo_id, "scores": scores}

@app.get("/api/repos/{repo_id}/report")
async def get_report(repo_id: str):
    for run_id, run_data in analysis_runs.items():
        if run_data.get("status") == "completed":
            return {"repo_id": repo_id, "report_md": run_data.get("report_md")}
    
    raise HTTPException(status_code=404, detail="No completed report found")

@app.post("/api/auth/signup")
async def signup(request: SignupRequest):
    supabase = get_supabase_client()
    try:
        response = supabase.auth.sign_up({"email": request.email, "password": request.password})
        return {"user": response.user, "session": response.session}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/auth/login")
async def login(request: LoginRequest):
    supabase = get_supabase_client()
    try:
        response = supabase.auth.sign_in_with_password({"email": request.email, "password": request.password})
        return {"user": response.user, "session": response.session}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001) # Change 8000 to 8001
