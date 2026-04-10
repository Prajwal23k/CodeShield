"""
CodeHealthAgent - Analyzes code health metrics using Radon
"""
import os
import tempfile
import shutil
from typing import Dict, Optional
from dataclasses import dataclass
from radon.complexity import cc_visit
from radon.metrics import mi_visit, mi_compute, mi_rank
from radon.raw import analyze
import git

@dataclass
class HealthMetrics:
    file_path: str
    complexity_score: float
    complexity_rank: str
    maintainability_index: float
    maintainability_rank: str
    churn_rate: float
    bus_factor: int
    lines_of_code: int
    file_size: int

def calculate_complexity(file_path: str) -> tuple[float, str]:
    """Calculate cyclomatic complexity using Radon"""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            code = f.read()
        
        result = cc_visit(code)
        complexity = sum(r.complexity for r in result)
        
        if complexity > 50:
            rank = "F"
        elif complexity > 40:
            rank = "E"
        elif complexity > 30:
            rank = "D"
        elif complexity > 20:
            rank = "C"
        elif complexity > 10:
            rank = "B"
        else:
            rank = "A"
        
        return float(complexity), rank
    
    except Exception as e:
        return 0.0, "A"

def calculate_maintainability(file_path: str) -> tuple[float, str]:
    """Calculate maintainability index using Radon"""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            code = f.read()
        
        raw_results = analyze(code)
        sloc = raw_results.sloc
        comments = raw_results.comments
        
        mi_result = mi_visit(code, False)
        
        rank = mi_rank(mi_result)
        
        return mi_result, rank
    
    except Exception as e:
        return 100.0, "A"

def normalize_metric(value: float, min_val: float, max_val: float) -> float:
    """Normalize a metric to 0-100 scale"""
    if max_val <= min_val:
        return 50.0
    normalized = ((value - min_val) / (max_val - min_val)) * 100
    return max(0, min(100, normalized))

def run_code_health_agent(local_path: str, commit_history: dict) -> Dict[str, HealthMetrics]:
    """Main code health agent function"""
    health_metrics: Dict[str, HealthMetrics] = {}
    
    file_sizes = {}
    code_files = []
    for root, dirs, files in os.walk(local_path):
        dirs[:] = [d for d in dirs if d != '.git' and d != '__pycache__']
        for file in files:
            if file.endswith(('.py', '.js', '.ts', '.jsx', '.tsx', '.java', '.cpp', '.c', '.go', '.rs')):
                file_path = os.path.join(root, file)
                rel_path = os.path.relpath(file_path, local_path).replace('\\', '/')
                file_sizes[rel_path] = os.path.getsize(file_path)
                code_files.append(file_path)
    
    file_locs = {}
    for full_path in code_files:
        rel_path = os.path.relpath(full_path, local_path).replace('\\', '/')
        try:
            with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                code = f.read()
            raw = analyze(code)
            file_locs[rel_path] = raw.sloc
        except:
            file_locs[rel_path] = 0
    
    complexity_values = []
    maintainability_values = []
    churn_values = []
    
    for rel_path in file_sizes:
        full_path = os.path.join(local_path, rel_path.replace('/', os.sep))
        
        if not os.path.exists(full_path):
            continue
        
        complexity, _ = calculate_complexity(full_path)
        maintainability, _ = calculate_maintainability(full_path)
        
        history = commit_history.get(rel_path, {})
        
        churn_rate = 0.0
        if rel_path in file_locs and file_locs[rel_path] > 0:
            lines_changed_30d = history.get('lines_changed_30d', 0)
            churn_rate = (lines_changed_30d / file_locs[rel_path]) * 100 if file_locs[rel_path] > 0 else 0
        
        bus_factor = history.get('unique_authors', 1)
        if bus_factor == 0:
            bus_factor = 1
        
        complexity_values.append(complexity)
        maintainability_values.append(maintainability)
        churn_values.append(churn_rate)
        
        health_metrics[rel_path] = HealthMetrics(
            file_path=rel_path,
            complexity_score=complexity,
            complexity_rank="",
            maintainability_index=maintainability,
            maintainability_rank="",
            churn_rate=churn_rate,
            bus_factor=bus_factor,
            lines_of_code=file_locs.get(rel_path, 0),
            file_size=file_sizes.get(rel_path, 0)
        )
    
    if complexity_values:
        min_complexity = min(complexity_values)
        max_complexity = max(complexity_values)
        min_maint = min(maintainability_values) if maintainability_values else 0
        max_maint = max(maintainability_values) if maintainability_values else 100
        min_churn = min(churn_values) if churn_values else 0
        max_churn = max(churn_values) if churn_values else 1
        
        for rel_path in health_metrics:
            hm = health_metrics[rel_path]
            
            hm.complexity_score = normalize_metric(hm.complexity_score, min_complexity, max_complexity)
            hm.maintainability_index = normalize_metric(hm.maintainability_index, min_maint, max_maint)
            hm.churn_rate = normalize_metric(hm.churn_rate, min_churn, max_churn)
            
            if hm.complexity_score > 60:
                hm.complexity_rank = "D"
            elif hm.complexity_score > 40:
                hm.complexity_rank = "C"
            elif hm.complexity_score > 20:
                hm.complexity_rank = "B"
            else:
                hm.complexity_rank = "A"
            
            if hm.maintainability_index > 80:
                hm.maintainability_rank = "A"
            elif hm.maintainability_index > 60:
                hm.maintainability_rank = "B"
            elif hm.maintainability_index > 40:
                hm.maintainability_rank = "C"
            elif hm.maintainability_index > 20:
                hm.maintainability_rank = "D"
            else:
                hm.maintainability_rank = "E"
    
    return health_metrics

if __name__ == "__main__":
    import tempfile
    import git
    
    temp_dir = tempfile.mkdtemp()
    try:
        git.Repo.clone_from("https://github.com/kristerain/jokes-api", temp_dir)
        commit_history = {}
        result = run_code_health_agent(temp_dir, commit_history)
        print(f"Health metrics calculated for {len(result)} files")
    finally:
        shutil.rmtree(temp_dir)