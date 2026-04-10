"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import DebtClock from "@/components/DebtClock";
import RiskHeatmap from "@/components/RiskHeatmap";
import { LayoutDashboard, Plus, GitBranch, HardDrive, AlertTriangle, TrendingUp, Loader2 } from "lucide-react";

export default function DashboardPage() {
  const [repoUrl, setRepoUrl] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);
  const [repos, setRepos] = useState<any[]>([]);
const [currentScores, setCurrentScores] = useState<any[]>([]);
  const [status, setStatus] = useState("");
  const [currentStep, setCurrentStep] = useState("");
  const [stepsLog, setStepsLog] = useState<string[]>([]);

  const startAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoUrl) return;
    setAnalyzing(true);
    setCurrentScores([]);
    setStepsLog([]);
    try {
      const res = await fetch("http://127.0.0.1:8001/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repo_url: repoUrl })
      });
      const data = await res.json();
      setRunId(data.run_id);
      setStatus("Started...");
      setCurrentStep("Initializing...");
      setStepsLog(["Starting analysis..."]);
    } catch (err) {
      console.error("Failed to start analysis", err);
      setAnalyzing(false);
      setStatus("Error Connecting To Backend");
    }
  };

  useEffect(() => {
    if (!runId) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8001/api/runs/${runId}`);
        if (res.ok) {
           const data = await res.json();
           setStatus(data.status);
           setCurrentStep(data.current_step || "Processing...");
           if (data.steps_log && Array.isArray(data.steps_log)) {
             setStepsLog(prev => [...new Set([...prev, ...data.steps_log])]);
           }
           if (data.status === "completed" || data.status === "error") {
              clearInterval(interval);
              setAnalyzing(false);
              if (data.status === "completed") {
                 const preds = data.predictions || {};
                 const scores = Object.entries(preds).map(([file_path, pred]: [string, any]) => ({
                   file_path,
                   complexity_score: pred?.complexity_score || 0,
                   churn_rate: pred?.churn_rate || 0,
                   bus_factor: pred?.bus_factor || 1,
                   composite_risk: pred?.composite_risk_score || 0,
                   failure_probability_90d: pred?.failure_probability_90d || 0
                 }));
                 setCurrentScores(scores);
                 
                 const newRepo = {
                   id: repoUrl,
                   runId: data.run_id,
                   name: repoUrl.split("/").pop() || repoUrl,
                   url: repoUrl,
                   riskScore: scores.length ? Math.round(scores.reduce((acc:any,s:any)=>acc+s.composite_risk,0)/scores.length) : 0,
                   lastAnalyzed: "Just now",
                   filesAnalyzed: scores.length || 0
                 };
                 setRepos(prev => [newRepo, ...prev]);
              } else if (data.status === "error") {
                setStepsLog(prev => [...prev, `Error: ${data.error || "Unknown error"}`]);
              }
            }
        }
      } catch (err) {
        console.error("Polling error", err);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, [runId, repoUrl]);

  const heatmapData = currentScores.slice(0, 20).map(s => ({
    name: s.file_path,
    size: s.complexity_score * 10 || 100, 
    risk: s.composite_risk || s.failure_probability_90d * 100
  }));

  if (heatmapData.length === 0) {
     heatmapData.push({ name: "Waiting for Analysis...", size: 100, risk: 0 });
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      <div className="glow-orb bg-blue-500/10 w-[800px] h-[800px] top-[-400px] right-[-200px]"></div>

      <header className="bg-card/50 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-primary to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">PEIP Dashboard</h1>
          </div>
          <Link href="/" className="btn btn-secondary glass-card text-white">
             Back Home
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10">
<div className="glass-card p-6 mb-8 flex flex-col md:flex-row gap-4 items-center">
              <form onSubmit={startAnalysis} className="flex-1 flex gap-4 w-full">
                <div className="relative flex-1">
                  <GitBranch className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
                  <input 
                    disabled={analyzing}
                    value={repoUrl}
                    onChange={e => setRepoUrl(e.target.value)}
                    type="url" 
                    placeholder="Enter GitHub Repository URL (e.g., https://github.com/facebook/react)" 
                    className="w-full bg-black/20 border border-white/10 rounded-lg py-3 pl-12 pr-4 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                    required
                  />
                </div>
                <button type="submit" disabled={analyzing} className="btn btn-primary min-w-[170px]">
                  {analyzing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {currentStep || status}</> : <><Plus className="w-4 h-4 mr-2" /> Analyze Repo</>}
                </button>
              </form>
        </div>

        {analyzing && stepsLog.length > 0 && (
          <div className="glass-card p-4 mb-6 font-mono text-sm">
            <div className="text-muted-foreground mb-2">Analysis Progress:</div>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {stepsLog.slice().reverse().map((log, i) => (
                <div key={i} className="text-blue-300">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 stagger-children">
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-muted-foreground font-medium text-sm">Analyzed Components</span>
              <div className="w-10 h-10 bg-blue-500/20 rounded-lg flex items-center justify-center">
                <HardDrive className="w-5 h-5 text-blue-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-white">{currentScores.length}</div>
            <div className="text-xs text-blue-400 mt-1">Found in active run</div>
          </div>
          
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-muted-foreground font-medium text-sm">High Risk Files</span>
              <div className="w-10 h-10 bg-red-500/20 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-red-400">{currentScores.filter(s => s.composite_risk > 60).length}</div>
            <div className="text-xs text-muted-foreground mt-1">Requires immediate attention</div>
          </div>
          
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-muted-foreground font-medium text-sm">Est. Cost of Inaction</span>
              <div className="w-10 h-10 bg-amber-500/20 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div className="text-3xl font-bold text-amber-400">
               ${currentScores.reduce((acc,s) => acc + (s.failure_probability_90d * 75 * 10), 0).toLocaleString(undefined,{maximumFractionDigits:0})}
            </div>
            <div className="text-xs text-muted-foreground mt-1">90-day projection</div>
          </div>
          
          <DebtClock hourlyRate={75} riskScore={currentScores.length ? currentScores.reduce((acc,s)=>acc + s.composite_risk, 0)/currentScores.length : 35} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="glass-card p-6 flex flex-col h-[500px]">
            <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <GitBranch className="w-5 h-5 text-muted-foreground" />
              Analyzed Repositories
            </h2>
            {repos.length === 0 ? (
               <div className="flex-1 flex items-center justify-center text-muted-foreground text-center px-4">
                  No repos analyzed locally in this session yet. Try analyzing a repository above!
               </div>
            ) : (
                <ul className="space-y-4 overflow-y-auto pr-2 flex-1">
                  {repos.map((repo, idx) => (
                    <li key={idx} className="animate-fade-in" style={{ animationDelay: `${idx * 0.1}s` }}>
                      <Link
                        href={repo.runId ? `/analysis/${repo.runId}` : `/repo/${encodeURIComponent(repo.id)}`}
                        className="block p-4 rounded-xl border border-white/5 hover:border-primary/50 hover:bg-white/5 transition-all bg-black/20"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="overflow-hidden">
                            <div className="font-semibold text-white truncate">{repo.name}</div>
                            <div className="text-xs text-muted-foreground truncate max-w-[200px]" title={repo.url}>{repo.url}</div>
                          </div>
                          <span className={`badge shrink-0 ${repo.riskScore > 40 ? 'badge-danger' : repo.riskScore > 25 ? 'badge-warning' : 'badge-success'}`}>
                            {repo.riskScore} risk
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                          <span>{repo.lastAnalyzed}</span>
                          <span>{repo.filesAnalyzed} files</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
            )}
          </div>

          <div className="lg:col-span-2 glass-card p-6 h-[500px] flex flex-col">
            <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <LayoutDashboard className="w-5 h-5 text-muted-foreground" />
              File Risk Heatmap
            </h2>
            <div className="flex-1 relative rounded-lg overflow-hidden border border-white/10 p-2 bg-black/20 min-h-[300px]">
               <RiskHeatmap data={heatmapData} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}