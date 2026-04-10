"""
IngestionAgent - Clones repo and extracts commit history using PyDriller and GitHub API
"""
import os
import tempfile
import shutil
from typing import Dict, List, Optional
from datetime import datetime, timedelta, timezone
from dataclasses import dataclass, asdict
from pydriller import Repository
from github import Github
import git as gitpython

@dataclass 
class CommitInfo:
    hash: str
    author: str
    author_email: str
    date: str
    message: str
    files_changed: List[str]
    lines_added: int
    lines_deleted: int

@dataclass
class FileCommitHistory:
    file_path: str
    commits: List[CommitInfo]
    total_commits: int
    unique_authors: int
    lines_added_total: int
    lines_deleted_total: int

def parse_github_url(url: str) -> tuple[str, str]:
    """Extract owner and repo name from GitHub URL"""
    url = url.strip().rstrip('/')
    if url.endswith('.git'):
        url = url[:-4]
    
    if url.startswith('https://github.com/'):
        parts = url.replace('https://github.com/', '').split('/')
        owner = parts[0]
        repo = parts[1]
    else:
        owner = ""
        repo = ""
    
    return owner, repo

def clone_repo(repo_url: str, token: Optional[str] = None) -> str:
    """Clone the repository to a temporary directory"""
    if not token:
        token = os.environ.get("GITHUB_TOKEN")
    
    temp_dir = tempfile.mkdtemp(prefix="peip_")
    
    if token:
        auth_url = repo_url.replace("https://", f"https://{token}@")
        gitpython.Repo.clone_from(auth_url, temp_dir)
    else:
        gitpython.Repo.clone_from(repo_url, temp_dir)
    
    return temp_dir

def extract_commit_history(local_path: str, days: int = 180) -> Dict[str, FileCommitHistory]:
    """Extract commit history using PyDriller"""
    cutoff_date = datetime(2020, 1, 1, tzinfo=timezone.utc)
    
    file_history: Dict[str, FileCommitHistory] = {}
    
    if not local_path or not os.path.isdir(local_path):
        print(f"Invalid local path: {local_path}")
        return file_history
    
    try:
        repo = Repository(local_path)
        commits = list(repo)
        for commit in commits:
            try:
                author_name = commit.author.name if commit.author else "unknown"
                author_email = commit.author.email if commit.author else "unknown"
                
                files_changed = []
                lines_added = 0
                lines_deleted = 0
                
                for mf in commit.modified_files:
                    try:
                        if mf.new_path:
                            files_changed.append(mf.new_path)
                        lines_added += mf.added_lines
                        lines_deleted += mf.deleted_lines
                    except Exception:
                        continue
                
                commit_info = CommitInfo(
                    hash=commit.hash,
                    author=author_name,
                    author_email=author_email,
                    date=commit.author_date.isoformat() if commit.author_date else datetime.now().isoformat(),
                    message=commit.msg or "",
                    files_changed=files_changed,
                    lines_added=lines_added,
                    lines_deleted=lines_deleted
                )
                
                for file_path in commit_info.files_changed:
                    if file_path not in file_history:
                        file_history[file_path] = FileCommitHistory(
                            file_path=file_path,
                            commits=[],
                            total_commits=0,
                            unique_authors=0,
                            lines_added_total=0,
                            lines_deleted_total=0
                        )
                    
                    file_history[file_path].commits.append(commit_info)
                    file_history[file_path].total_commits += 1
                    file_history[file_path].lines_added_total += commit_info.lines_added
                    file_history[file_path].lines_deleted_total += commit_info.lines_deleted
            except Exception as e:
                continue
        
        for file_path, history in file_history.items():
            history.unique_authors = len(set(c.author for c in history.commits))
    
    except Exception as e:
        print(f"Error extracting commit history: {e}")
    
    return file_history

def extract_commit_history_github(repo_url: str, token: Optional[str] = None, days: int = 180) -> Dict[str, FileCommitHistory]:
    """Extract commit history using GitHub API (fallback when local git fails)"""
    owner, repo_name = parse_github_url(repo_url)
    file_history: Dict[str, FileCommitHistory] = {}
    
    if not owner or not repo_name:
        return file_history
    
    if not token:
        token = os.environ.get("GITHUB_TOKEN")
    
    try:
        g = Github(token) if token else Github()
        repo = g.get_repo(f"{owner}/{repo_name}")
        
        cutoff = datetime.now(timezone.utc) - timedelta(days=days)
        
        for commit in repo.get_commits().get_page(0):
            if commit.commit.author.date < cutoff:
                break
            
            author_name = commit.commit.author.name or "unknown"
            author_email = commit.commit.author.email or "unknown"
            commit_date = commit.commit.author.date.isoformat()
            message = commit.commit.message or ""
            
            files_changed = []
            
            try:
                commit_detail = repo.get_commit(commit.sha)
                for f in commit_detail.files:
                    files_changed.append(f.filename)
            except Exception:
                pass
            
            commit_info = CommitInfo(
                hash=commit.sha,
                author=author_name,
                author_email=author_email,
                date=commit_date,
                message=message,
                files_changed=files_changed,
                lines_added=0,
                lines_deleted=0
            )
            
            for file_path in files_changed:
                if file_path not in file_history:
                    file_history[file_path] = FileCommitHistory(
                        file_path=file_path,
                        commits=[],
                        total_commits=0,
                        unique_authors=0,
                        lines_added_total=0,
                        lines_deleted_total=0
                    )
                
                file_history[file_path].commits.append(commit_info)
                file_history[file_path].total_commits += 1
        
        for file_path, history in file_history.items():
            history.unique_authors = len(set(c.author for c in history.commits))
        
    except Exception as e:
        print(f"Error extracting GitHub commit history: {e}")
    
    return file_history

def fetch_github_metadata(repo_url: str, token: Optional[str] = None) -> dict:
    """Fetch additional metadata from GitHub REST API"""
    owner, repo_name = parse_github_url(repo_url)
    
    result = {
        "open_prs": [],
        "merged_prs_count": 0,
        "issues_count": 0,
        "repo_info": {}
    }
    
    if not owner or not repo_name:
        return result
    
    if not token:
        token = os.environ.get("GITHUB_TOKEN")
    
    try:
        g = Github(token) if token else Github()
        repo = g.get_repo(f"{owner}/{repo_name}")
        
        result["repo_info"] = {
            "name": repo.name,
            "full_name": repo.full_name,
            "description": repo.description,
            "stars": repo.stargazers_count,
            "forks": repo.forks_count,
            "open_issues": repo.open_issues_count,
            "language": repo.language,
            "created_at": repo.created_at.isoformat(),
            "updated_at": repo.updated_at.isoformat()
        }
        
        for pr in repo.get_pulls(state="open"):
            if len(result["open_prs"]) < 50:
                result["open_prs"].append({
                    "number": pr.number,
                    "title": pr.title,
                    "author": pr.user.login,
                    "created_at": pr.created_at.isoformat()
                })
        
        result["merged_prs_count"] = repo.get_pulls(state="closed").totalCount
        
        result["issues_count"] = repo.get_issues(state="open").totalCount
        
    except Exception as e:
        print(f"Error fetching GitHub metadata: {e}")
    
    return result

def run_ingestion_agent(repo_url: str, github_token: Optional[str] = None) -> dict:
    """Main ingestion agent function"""
    temp_dir = None
    
    try:
        temp_dir = clone_repo(repo_url, github_token)
        
        commit_history = extract_commit_history(temp_dir, days=180)
        
        if not commit_history:
            print("Local git extraction returned empty, trying GitHub API...")
            commit_history = extract_commit_history_github(repo_url, github_token, days=180)
        
        github_metadata = fetch_github_metadata(repo_url, github_token)
        
        return {
            "success": True,
            "commit_history": {k: asdict(v) for k, v in commit_history.items()},
            "github_metadata": github_metadata,
            "files_analyzed": len(commit_history)
        }
    
    except Exception as e:
        try:
            commit_history = extract_commit_history_github(repo_url, github_token, days=180)
            if commit_history:
                github_metadata = fetch_github_metadata(repo_url, github_token)
                return {
                    "success": True,
                    "commit_history": {k: asdict(v) for k, v in commit_history.items()},
                    "github_metadata": github_metadata,
                    "files_analyzed": len(commit_history)
                }
        except Exception as github_error:
            print(f"GitHub API fallback also failed: {github_error}")
        
        return {
            "success": False,
            "error": str(e),
            "commit_history": {},
            "github_metadata": {}
        }
    
    finally:
        if temp_dir and os.path.exists(temp_dir):
            shutil.rmtree(temp_dir, ignore_errors=True)

if __name__ == "__main__":
    result = run_ingestion_agent("https://github.com/kristerain/jokes-api")
    print(f"Files analyzed: {result.get('files_analyzed', 0)}")
    print(f"Success: {result.get('success', False)}")