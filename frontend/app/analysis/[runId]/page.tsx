"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  GitBranch, Activity, Bug, TrendingUp, FileText, Loader2, 
  CheckCircle, XCircle, Clock, ArrowLeft, ChevronRight, Circle,
  Database, HeartPulse, AlertTriangle, Zap, FileCheck
} from "lucide-react";

const AGENT_INFO = {
  ingestion: {
    name: "Ingestion Agent",
    description: "Clone repo and extract commit history",
    icon: GitBranch,
    color: "text-blue-400",
    bg: "bg-blue-500/20"
  },
  code_health: {
    name: "Code Health Agent", 
    description: "Calculate complexity, churn rate, bus factor",
    icon: HeartPulse,
    color: "text-emerald-400",
    bg: "bg-emerald-500/20"
  },
  bug_pattern: {
    name: "Bug Pattern Agent",
    description: "Detect bug patterns and anti-patterns",
    icon: Bug,
    color: "text-red-400",
    bg: "bg-red-500/20"
  },
  prediction: {
    name: "Prediction Agent",
    description: "Predict failures and risk scores",
    icon: TrendingUp,
    color: "text-amber-400",
    bg: "bg-amber-500/20"
  },
  report: {
    name: "Report Synthesis Agent",
    description: "Generate CEO-ready report",
    icon: FileText,
    color: "text-purple-400",
    bg: "bg-purple-500/20"
  }
};

export default function AnalysisPage() {
  const params = useParams();
  const router = useRouter();
  const runId = params.runId as string;
  
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  useEffect(() => {
    if (!runId) return;
    
    const fetchData = async () => {
      try {
        const res = await fetch(`http://127.0.0.1:8001/api/runs/${runId}`);
        if (res.ok) {
          const result = await res.json();
          setData(result);
          if (result.status === "completed" || result.status === "error") {
            setLoading(false);
          }
        }
      } catch (err) {
        console.error("Failed to fetch", err);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, [runId]);

  const agents = data?.agents || {};
  const completedAgents = Object.values(agents).filter((a: any) => a.status === "completed").length;
  const totalAgents = Object.keys(AGENT_INFO).length;

  if (loading && !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto mb-4" />
          <div className="text-xl text-white">Loading Analysis...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className="w-80 bg-card/50 backdrop-blur-xl border-r border-white/10 flex flex-col">
        <div className="p-4 border-b border-white/10">
          <Link href="/dashboard" className="flex items-center text-muted-foreground hover:text-white transition-colors mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Link>
          <div className="text-sm text-muted-foreground">Analysis ID</div>
          <div className="font-mono text-lg text-white truncate">{runId}</div>
          {data?.repo_url && (
            <div className="text-xs text-muted-foreground truncate mt-1" title={data.repo_url}>
              {data.repo_url}
            </div>
          )}
        </div>

        <div className="p-4 border-b border-white/10">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-muted-foreground">Progress</span>
            <span className="text-sm text-white">{completedAgents}/{totalAgents}</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500"
              style={{ width: `${(completedAgents / totalAgents) * 100}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-muted-foreground">
            {data?.current_step || "Processing..."}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {Object.entries(AGENT_INFO).map(([key, info]: [string, any]) => {
            const agent = agents[key] || { status: "pending", output: "" };
            const isActive = selectedAgent === key;
            const Icon = info.icon;
            
            return (
              <button
                key={key}
                onClick={() => setSelectedAgent(key)}
                className={`w-full p-3 rounded-xl text-left transition-all ${
                  isActive 
                    ? "bg-primary/20 border border-primary/50" 
                    : "bg-white/5 border border-white/5 hover:border-white/20"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg ${info.bg} flex items-center justify-center`}>
                    {agent.status === "completed" ? (
                      <CheckCircle className={`w-4 h-4 ${info.color}`} />
                    ) : agent.status === "error" ? (
                      <XCircle className="w-4 h-4 text-red-400" />
                    ) : agent.status === "running" ? (
                      <Loader2 className={`w-4 h-4 animate-spin ${info.color}`} />
                    ) : (
                      <Circle className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-medium text-sm ${info.color}`}>{info.name}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {agent.output || info.description}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </button>
            );
          })}
        </div>

        {data?.error && (
          <div className="p-4 border-t border-red-500/30 bg-red-500/10">
            <div className="text-red-400 text-sm font-medium">Error</div>
            <div className="text-red-300 text-xs">{data.error}</div>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {selectedAgent && data?.agents?.[selectedAgent] ? (
          <AgentDetail agentKey={selectedAgent} data={data} />
        ) : !selectedAgent ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Activity className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <div className="text-xl">Select an agent from the sidebar</div>
              <div className="text-sm mt-2">to view its analysis output</div>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}

function AgentDetail({ agentKey, data }: { agentKey: string; data: any }) {
  const AGENT_INFO_KEYS: Record<string, any> = {
    ingestion: { title: "Ingestion Agent", icon: GitBranch },
    code_health: { title: "Code Health Analysis", icon: HeartPulse },
    bug_pattern: { title: "Bug Pattern Detection", icon: Bug },
    prediction: { title: "Failure Predictions", icon: TrendingUp },
    report: { title: "CEO Report", icon: FileText }
  };
  
  const agent = data.agents[agentKey];
  const info = AGENT_INFO_KEYS[agentKey];
  const Icon = info?.icon || FileText;

  const getContent = () => {
    switch (agentKey) {
      case "ingestion":
        const files = data.commit_history || {};
        const fileList = Object.entries(files).slice(0, 50);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-white">{Object.keys(files).length}</div>
                <div className="text-sm text-muted-foreground">Files Analyzed</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-blue-400">
                  {Object.values(files).reduce((acc: number, f: any) => acc + (f.total_commits || 0), 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Commits</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-emerald-400">
                  {new Set(Object.values(files).map((f: any) => f.unique_authors).filter(Boolean)).size}
                </div>
                <div className="text-sm text-muted-foreground">Unique Authors</div>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-white font-medium mb-3">File Commit History</div>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {fileList.map(([path, info]: [string, any]) => (
                  <div key={path} className="flex items-center justify-between p-2 rounded bg-white/5 text-sm">
                    <div className="text-blue-300 truncate flex-1">{path}</div>
                    <div className="text-muted-foreground">{info.total_commits || 0} commits</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      
      case "code_health":
        const metrics = data.health_metrics || {};
        const metricList = Object.entries(metrics).slice(0, 30);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-white">{Object.keys(metrics).length}</div>
                <div className="text-sm text-muted-foreground">Files</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-amber-400">
                  {Math.round(Object.values(metrics).reduce((a: number, m: any) => a + (m.complexity_score || 0), 0) / Math.max(Object.keys(metrics).length, 1))}
                </div>
                <div className="text-sm text-muted-foreground">Avg Complexity</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-red-400">
                  {Math.round(Object.values(metrics).reduce((a: number, m: any) => a + (m.churn_rate || 0), 0) / Math.max(Object.keys(metrics).length, 1) * 100)}
                </div>
                <div className="text-sm text-muted-foreground">Avg Churn Rate %</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-emerald-400">
                  {Math.round(Object.values(metrics).reduce((a: number, m: any) => a + (m.bus_factor || 1), 0) / Math.max(Object.keys(metrics).length, 1))}
                </div>
                <div className="text-sm text-muted-foreground">Avg Bus Factor</div>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-white font-medium mb-3">Health Metrics by File</div>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {metricList.map(([path, m]: [string, any]) => (
                  <div key={path} className="flex items-center justify-between p-2 rounded bg-white/5 text-sm">
                    <div className="text-emerald-300 truncate flex-1">{path}</div>
                    <div className="flex gap-3 text-muted-foreground">
                      <span>Cx: {m.complexity_score || 0}</span>
                      <span>Churn: {m.churn_rate?.toFixed(1) || 0}</span>
                      <span>Bus: {m.bus_factor || 1}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      
      case "bug_pattern":
        const bugs = data.bug_patterns || {};
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-4">
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-white">{Object.keys(bugs).length}</div>
                <div className="text-sm text-muted-foreground">Files with Patterns</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-red-400">
                  {Object.values(bugs).reduce((a: number, b: any) => a + (b.patterns?.length || 0), 0)}
                </div>
                <div className="text-sm text-muted-foreground">Total Patterns</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-amber-400">High</div>
                <div className="text-sm text-muted-foreground">Severity Issues</div>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-white font-medium mb-3">Bug Patterns</div>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {Object.entries(bugs).slice(0, 30).map(([path, b]: [string, any]) => (
                  <div key={path} className="p-3 rounded bg-white/5">
                    <div className="text-red-300 font-medium">{path}</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {b.patterns?.join(", ") || "No patterns detected"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      
      case "prediction":
        const preds = data.predictions || {};
        const predList = Object.entries(preds);
        const avgRisk = predList.length > 0 
          ? predList.reduce((a: number, [, p]: [string, any]) => a + (p.composite_risk_score || 0), 0) / predList.length 
          : 0;
        const highRisk = predList.filter(([, p]: [string, any]) => (p.composite_risk_score || 0) > 60).length;
        
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-4">
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-white">{predList.length}</div>
                <div className="text-sm text-muted-foreground">Predictions</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-amber-400">{Math.round(avgRisk)}</div>
                <div className="text-sm text-muted-foreground">Avg Risk Score</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-red-400">{highRisk}</div>
                <div className="text-sm text-muted-foreground">High Risk</div>
              </div>
              <div className="glass-card p-4">
                <div className="text-2xl font-bold text-purple-400">
                  ${Math.round(avgRisk * 75 * 10).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Est. Cost</div>
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-white font-medium mb-3">Risk Predictions</div>
              <div className="space-y-1 max-h-96 overflow-y-auto">
                {predList.slice(0, 30).map(([path, p]: [string, any]) => (
                  <div key={path} className="flex items-center justify-between p-2 rounded bg-white/5 text-sm">
                    <div className="text-amber-300 truncate flex-1">{path}</div>
                    <div className="flex gap-3 text-muted-foreground">
                      <span>Risk: {Math.round(p.composite_risk_score || 0)}</span>
                      <span>Fail: {Math.round((p.failure_probability_90d || 0) * 100)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      
      case "report":
        const report = data.report || {};
        const reportMd = data.report_md || report.report_md || "";
        
        return (
          <div className="space-y-4">
            <div className="glass-card p-6">
              <div className="text-white font-medium mb-4">Generated Report</div>
              <pre className="text-sm text-muted-foreground whitespace-pre-wrap font-mono max-h-[500px] overflow-y-auto">
                {reportMd || report.summary || "No report generated yet..."}
              </pre>
            </div>
            {data.report_json && (
              <div className="glass-card p-4">
                <div className="text-white font-medium mb-3">Report JSON</div>
                <pre className="text-xs text-blue-300 font-mono max-h-64 overflow-y-auto">
                  {JSON.stringify(data.report_json, null, 2)}
                </pre>
              </div>
            )}
          </div>
        );
      
      default:
        return <div className="text-muted-foreground">No data available</div>;
    }
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
          <Icon className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white">{info?.title || agentKey}</h1>
          <div className="text-muted-foreground">{agent?.output || "Processing..."}</div>
        </div>
        <div className="ml-auto">
          {agent.status === "completed" ? (
            <span className="badge badge-success">Completed</span>
          ) : agent.status === "error" ? (
            <span className="badge badge-danger">Error</span>
          ) : (
            <span className="badge badge-warning">Processing</span>
          )}
        </div>
      </div>
      
      {getContent()}
    </div>
  );
}