"""
LangGraph Orchestrator - Wires all agents into a state graph
"""
import os
import shutil
from typing import Dict, TypedDict, Optional, Any, List
from datetime import datetime
from langgraph.graph import StateGraph, END

from agents.ingestion import run_ingestion_agent, extract_commit_history, clone_repo, extract_commit_history_github
from agents.code_health import run_code_health_agent
from agents.bug_pattern import run_bug_pattern_agent
from agents.prediction import run_prediction_agent
from agents.report import run_report_synthesis_agent
from dataclasses import asdict

class PlatformState(TypedDict):
    repo_id: str
    repo_url: str
    github_token: Optional[str]
    commit_history: Dict[str, Any]
    health_metrics: Dict[str, Any]
    bug_patterns: Dict[str, Any]
    predictions: Dict[str, Any]
    report: Dict[str, Any]
    status: str
    error: Optional[str]

def create_graph():
    """Create LangGraph orchestrator with proper state handling"""
    
    class NodeState(TypedDict):
        repo_id: str
        repo_url: str
        github_token: Optional[str]
        commit_history: Dict[str, Any]
        health_metrics: Dict[str, Any]
        bug_patterns: Dict[str, Any]
        predictions: Dict[str, Any]
        report: Dict[str, Any]
        status: str
        error: Optional[str]
    
    graph = StateGraph(NodeState)
    
    def ingest(state: NodeState) -> NodeState:
        repo_url = state.get("repo_url", "")
        github_token = state.get("github_token")
        temp_dir = None
        try:
            temp_dir = clone_repo(repo_url, github_token)
            commit_history = extract_commit_history(temp_dir, days=180)
            
            if not commit_history:
                commit_history = extract_commit_history_github(repo_url, github_token, days=180)
            
            commit_history_dict = {}
            for k, v in commit_history.items():
                if hasattr(v, '__dataclass_fields__'):
                    commit_history_dict[k] = asdict(v)
                else:
                    commit_history_dict[k] = v
            
            if temp_dir:
                shutil.rmtree(temp_dir, ignore_errors=True)
            
            return {
                "commit_history": commit_history_dict,
                "status": "ingested",
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "health_metrics": {},
                "bug_patterns": {},
                "predictions": {},
                "report": {},
                "error": None
            }
        except Exception as e:
            if temp_dir:
                shutil.rmtree(temp_dir, ignore_errors=True)
            return {
                "status": "error",
                "error": str(e),
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": {},
                "health_metrics": {},
                "bug_patterns": {},
                "predictions": {},
                "report": {}
            }
    
    def health(state: NodeState) -> NodeState:
        repo_url = state.get("repo_url", "")
        github_token = state.get("github_token")
        commit_history = state.get("commit_history", {})
        temp_dir = None
        try:
            temp_dir = clone_repo(repo_url, github_token)
            health_metrics = run_code_health_agent(temp_dir, commit_history)
            
            health_dict = {}
            for k, v in health_metrics.items():
                if hasattr(v, '__dataclass_fields__'):
                    health_dict[k] = asdict(v)
                else:
                    health_dict[k] = v
            
            if temp_dir:
                shutil.rmtree(temp_dir, ignore_errors=True)
            
            return {
                "health_metrics": health_dict,
                "status": "health_analyzed",
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "bug_patterns": {},
                "predictions": {},
                "report": {},
                "error": None
            }
        except Exception as e:
            if temp_dir:
                shutil.rmtree(temp_dir, ignore_errors=True)
            return {
                "status": "error",
                "error": str(e),
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": {},
                "bug_patterns": {},
                "predictions": {},
                "report": {}
            }
    
    def bugs(state: NodeState) -> NodeState:
        commit_history = state.get("commit_history", {})
        try:
            bug_patterns = run_bug_pattern_agent(commit_history)
            
            bug_dict = {}
            for k, v in bug_patterns.items():
                if hasattr(v, '__dataclass_fields__'):
                    bug_dict[k] = asdict(v)
                else:
                    bug_dict[k] = v
            
            return {
                "bug_patterns": bug_dict,
                "status": "bugs_analyzed",
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": {},
                "predictions": {},
                "report": {},
                "error": None
            }
        except Exception as e:
            return {
                "status": "error",
                "error": str(e),
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": {},
                "bug_patterns": {},
                "predictions": {},
                "report": {}
            }
    
    def predict(state: NodeState) -> NodeState:
        commit_history = state.get("commit_history", {})
        health_metrics = state.get("health_metrics", {})
        bug_patterns = state.get("bug_patterns", {})
        try:
            predictions = run_prediction_agent(commit_history, health_metrics, bug_patterns)
            
            pred_dict = {}
            for k, v in predictions.items():
                if hasattr(v, '__dataclass_fields__'):
                    pred_dict[k] = asdict(v)
                else:
                    pred_dict[k] = v
            
            return {
                "predictions": pred_dict,
                "status": "predicted",
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": state["health_metrics"],
                "bug_patterns": state["bug_patterns"],
                "report": {},
                "error": None
            }
        except Exception as e:
            return {
                "status": "error",
                "error": str(e),
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": state["health_metrics"],
                "bug_patterns": state["bug_patterns"],
                "predictions": {},
                "report": {}
            }
    
    def report(state: NodeState) -> NodeState:
        predictions = state.get("predictions", {})
        try:
            report = run_report_synthesis_agent(predictions, dev_hourly_rate=75)
            return {
                "report": report,
                "status": "completed",
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": state["health_metrics"],
                "bug_patterns": state["bug_patterns"],
                "predictions": state["predictions"],
                "error": None
            }
        except Exception as e:
            return {
                "status": "error",
                "error": str(e),
                "repo_id": state["repo_id"],
                "repo_url": state["repo_url"],
                "github_token": state["github_token"],
                "commit_history": state["commit_history"],
                "health_metrics": state["health_metrics"],
                "bug_patterns": state["bug_patterns"],
                "predictions": state["predictions"],
                "report": {}
            }
    
    graph.add_node("ingest", ingest)
    graph.add_node("health", health)
    graph.add_node("bugs", bugs)
    graph.add_node("predict", predict)
    graph.add_node("report", report)
    
    graph.set_entry_point("ingest")
    graph.add_edge("ingest", "health")
    graph.add_edge("ingest", "bugs")
    graph.add_edge("health", "predict")
    graph.add_edge("bugs", "predict")
    graph.add_edge("predict", "report")
    graph.add_edge("report", END)
    
    return graph.compile()

def run_analysis(repo_url: str, github_token: Optional[str] = None, repo_id: str = "") -> dict:
    """Run the full analysis pipeline"""
    return run_analysis_simple(repo_url, github_token, repo_id)

def run_analysis_simple(repo_url: str, github_token: Optional[str] = None, repo_id: str = "") -> dict:
    """Run the full analysis pipeline without LangGraph"""
    if not repo_id:
        repo_id = f"repo_{int(datetime.now().timestamp())}"
    
    state: PlatformState = {
        "repo_id": repo_id,
        "repo_url": repo_url,
        "github_token": github_token,
        "commit_history": {},
        "health_metrics": {},
        "bug_patterns": {},
        "predictions": {},
        "report": {},
        "status": "started",
        "error": None
    }
    
    print("Step 1: Ingestion...")
    temp_dir = None
    try:
        temp_dir = clone_repo(repo_url, github_token)
        commit_history = extract_commit_history(temp_dir, days=180)
        
        if not commit_history:
            print("  Local git returned empty, trying GitHub API...")
            commit_history = extract_commit_history_github(repo_url, github_token, days=180)
            shutil.rmtree(temp_dir, ignore_errors=True)
            temp_dir = None
        
        state["commit_history"] = {k: asdict(v) for k, v in commit_history.items()} if commit_history else {}
        state["status"] = "ingested"
        print(f"  Files: {len(state['commit_history'])}")
    except Exception as e:
        print(f"  Local git failed: {e}, trying GitHub API...")
        try:
            commit_history = extract_commit_history_github(repo_url, github_token, days=180)
            state["commit_history"] = {k: asdict(v) for k, v in commit_history.items()} if commit_history else {}
            state["status"] = "ingested"
            print(f"  Files from GitHub API: {len(state['commit_history'])}")
        except Exception as github_e:
            state["error"] = f"Git: {e}, GitHub API: {github_e}"
            state["status"] = "error"
            return state
    finally:
        if temp_dir:
            shutil.rmtree(temp_dir, ignore_errors=True)
    
    if not state["commit_history"]:
        state["error"] = "No commit history could be extracted"
        state["status"] = "error"
        return state
    
    print("Step 2: Code Health...")
    try:
        temp_dir = clone_repo(repo_url, github_token)
        health_metrics = run_code_health_agent(temp_dir, state["commit_history"])
        shutil.rmtree(temp_dir, ignore_errors=True)
        state["health_metrics"] = {k: asdict(v) for k, v in health_metrics.items()} if health_metrics else {}
        state["status"] = "health_analyzed"
        print(f"  Metrics: {len(state['health_metrics'])}")
    except Exception as e:
        state["error"] = str(e)
        state["status"] = "error"
        return state
    finally:
        if temp_dir:
            shutil.rmtree(temp_dir, ignore_errors=True)
    
    print("Step 3: Bug Patterns...")
    try:
        bug_patterns = run_bug_pattern_agent(state["commit_history"])
        state["bug_patterns"] = {k: asdict(v) for k, v in bug_patterns.items()} if bug_patterns else {}
        state["status"] = "bugs_analyzed"
        print(f"  Patterns: {len(state['bug_patterns'])}")
    except Exception as e:
        state["error"] = str(e)
        state["status"] = "error"
        return state
    
    print("Step 4: Predictions...")
    try:
        predictions = run_prediction_agent(state["commit_history"], state["health_metrics"], state["bug_patterns"])
        state["predictions"] = {k: asdict(v) for k, v in predictions.items()} if predictions else {}
        state["status"] = "predicted"
        print(f"  Predictions: {len(state['predictions'])}")
    except Exception as e:
        state["error"] = str(e)
        state["status"] = "error"
        return state
    
    print("Step 5: Report Synthesis...")
    try:
        report = run_report_synthesis_agent(state["predictions"], dev_hourly_rate=75)
        state["report"] = report
        state["status"] = "completed"
        print(f"  Report generated")
    except Exception as e:
        state["error"] = str(e)
        state["status"] = "error"
        return state
    
    return state

if __name__ == "__main__":
    result = run_analysis("https://github.com/karpathy/llm.c")
    print(f"Status: {result.get('status')}")
    print(f"Files analyzed: {len(result.get('commit_history', {}))}")