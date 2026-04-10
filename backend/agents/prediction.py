"""
PredictionAgent - Predicts failure probability using linear regression and weighted scoring
"""
import re
from typing import Dict, List, Optional
from dataclasses import dataclass
import numpy as np
from datetime import datetime, timedelta

@dataclass
class PredictionResult:
    file_path: str
    failure_probability_90d: float
    composite_risk: float
    trend_slope: float
    likely_to_fail: bool
    risk_factors: List[str]

def calculate_time_series(commit_history: dict, file_path: str, weeks: int = 26) -> List[float]:
    """Calculate weekly churn for last N weeks"""
    weekly_churn = [0.0] * weeks
    
    if file_path not in commit_history:
        return weekly_churn
    
    commits = commit_history[file_path].get('commits', [])
    
    now = datetime.now()
    week_idx = 0
    
    for commit in commits:
        commit_date_str = commit.get('date', '')
        if not commit_date_str:
            continue
        
        try:
            if 'T' in commit_date_str:
                commit_date = datetime.fromisoformat(commit_date_str.replace('Z', ''))
            else:
                commit_date = datetime.strptime(commit_date_str, '%Y-%m-%d')
            
            days_ago = (now - commit_date).days
            week_ago = weeks - 1 - (days_ago // 7)
            
            if 0 <= week_ago < weeks:
                lines_added = commit.get('lines_added', 0)
                lines_deleted = commit.get('lines_deleted', 0)
                weekly_churn[week_ago] += lines_added + lines_deleted
        except:
            continue
    
    return weekly_churn

def fit_linear_trend(series: List[float]) -> float:
    """Fit linear regression using numpy polyfit"""
    if not series or len(series) < 2:
        return 0.0
    
    x = np.arange(len(series))
    y = np.array(series)
    
    try:
        slope, _ = np.polyfit(x, y, 1)
        return float(slope)
    except:
        return 0.0

def calculate_failure_probability(
    complexity_norm: float,
    churn_rate: float,
    bug_density: float,
    bus_factor: int
) -> float:
    """Calculate failure probability using weighted formula"""
    bus_factor_clamped = max(bus_factor, 1)
    
    score = (
        0.35 * complexity_norm +
        0.25 * churn_rate +
        0.25 * bug_density +
        0.15 * (1 / bus_factor_clamped)
    )
    
    probability = min(score * 1.2, 0.99)
    
    return probability

def run_prediction_agent(
    commit_history: dict,
    health_metrics: dict,
    bug_patterns: dict
) -> Dict[str, PredictionResult]:
    """Main prediction agent function"""
    predictions: Dict[str, PredictionResult] = {}
    
    all_file_paths = set(commit_history.keys()) | set(health_metrics.keys()) | set(bug_patterns.keys())
    
    for file_path in all_file_paths:
        health = health_metrics.get(file_path)
        bug = bug_patterns.get(file_path)
        
        complexity = health.get("complexity_score", 50.0) if isinstance(health, dict) else (health.complexity_score if health else 50.0)
        churn = health.get("churn_rate", 0.0) if isinstance(health, dict) else (health.churn_rate if health else 0.0)
        bus_factor = health.get("bus_factor", 1) if isinstance(health, dict) else (health.bus_factor if health else 1)
        
        bug_density = bug.get("bug_density", 0.0) if isinstance(bug, dict) else (bug.bug_density if bug else 0.0)
        
        time_series = calculate_time_series(commit_history, file_path, weeks=26)
        trend_slope = fit_linear_trend(time_series)
        
        likely_to_fail = False
        if trend_slope > 5 and complexity > 60:
            likely_to_fail = True
        
        failure_prob = calculate_failure_probability(complexity, churn, bug_density, bus_factor)
        
        composite_risk = (complexity * 0.3) + (churn * 0.3) + (bug_density * 0.4)
        
        risk_factors = []
        if complexity > 60:
            risk_factors.append("high complexity")
        if churn > 30:
            risk_factors.append("high churn")
        if bug_density > 20:
            risk_factors.append("high bug density")
        if bus_factor == 1:
            risk_factors.append("low bus factor (single point of failure)")
        if trend_slope > 5:
            risk_factors.append("increasing failure trend")
        
        predictions[file_path] = PredictionResult(
            file_path=file_path,
            failure_probability_90d=failure_prob,
            composite_risk=composite_risk,
            trend_slope=trend_slope,
            likely_to_fail=likely_to_fail,
            risk_factors=risk_factors
        )
    
    return predictions

if __name__ == "__main__":
    test_commit_history = {
        "src/main.py": {
            "commits": [
                {"date": datetime.now().isoformat(), "lines_added": 50, "lines_deleted": 10}
            ]
        }
    }
    
    from dataclasses import asdict
    
    class MockHealth:
        complexity_score = 70.0
        churn_rate = 40.0
        bus_factor = 1
    
    test_health = {"src/main.py": MockHealth()}
    test_bugs = {}
    
    result = run_prediction_agent(test_commit_history, test_health, test_bugs)
    for fp, pred in result.items():
        print(f"{fp}: {pred.failure_probability_90d:.2%} failure prob")