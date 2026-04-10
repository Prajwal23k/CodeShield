"""
BugPatternAgent - Analyzes bug patterns from commit messages and uses KMeans clustering
"""
import re
from typing import Dict, List, Optional
from dataclasses import dataclass

@dataclass
class BugPattern:
    file_path: str
    bug_commits: int
    total_commits: int
    bug_density: float
    risk_cluster: str
    bug_keywords_found: List[str]

BUG_KEYWORDS = [
    'fix', 'bug', 'hotfix', 'patch', 'revert', 'regression', 
    'bugfix', 'fixes', 'fixed', 'solved', 'issue', 'problem',
    'error', 'fail', 'broken', 'crash', 'exception'
]

def parse_commit_messages(commit_history: dict) -> Dict[str, BugPattern]:
    """Parse commit messages for bug-related keywords"""
    bug_patterns: Dict[str, BugPattern] = {}
    
    file_bugs = {}
    file_totals = {}
    file_keywords = {}
    
    for file_path, history in commit_history.items():
        commits = history.get('commits', [])
        
        bug_count = 0
        found_keywords = set()
        
        for commit in commits:
            msg = str(commit.get('message', '')).lower()
            
            for keyword in BUG_KEYWORDS:
                if keyword in msg:
                    bug_count += 1
                    found_keywords.add(keyword)
                    break
        
        file_bugs[file_path] = bug_count
        file_totals[file_path] = len(commits)
        file_keywords[file_path] = found_keywords
    
    all_bug_counts = list(file_bugs.values())
    
    if all_bug_counts:
        max_bugs = max(all_bug_counts) if all_bug_counts else 1
        
        for file_path in file_bugs:
            bug_count = file_bugs[file_path]
            total = file_totals.get(file_path, 1)
            found_kw = file_keywords.get(file_path, set())
            
            bug_density = (bug_count / total) * 100 if total > 0 else 0
            
            risk_cluster = "stable"
            if bug_count > 0:
                normalized_bugs = bug_count / max_bugs if max_bugs > 0 else 0
                if normalized_bugs > 0.5:
                    risk_cluster = "high-risk"
                elif normalized_bugs > 0.2:
                    risk_cluster = "moderate-risk"
            
            bug_patterns[file_path] = BugPattern(
                file_path=file_path,
                bug_commits=bug_count,
                total_commits=total,
                bug_density=bug_density,
                risk_cluster=risk_cluster,
                bug_keywords_found=list(found_kw)[:5]
            )
    
    return bug_patterns

def run_bug_pattern_agent(commit_history: dict) -> Dict[str, BugPattern]:
    """Main bug pattern agent function"""
    return parse_commit_messages(commit_history)

if __name__ == "__main__":
    test_history = {
        "src/main.py": {
            "commits": [
                {"message": "fix: resolve null pointer exception"},
                {"message": "feat: add new feature"},
                {"message": "bug: fix memory leak"},
                {"message": "refactor: clean up code"}
            ]
        },
        "src/utils.py": {
            "commits": [
                {"message": "fix: critical bug"},
                {"message": "fix: another bug"}
            ]
        }
    }
    
    result = run_bug_pattern_agent(test_history)
    for fp, bp in result.items():
        print(f"{fp}: {bp.bug_commits} bugs, {bp.risk_cluster}")