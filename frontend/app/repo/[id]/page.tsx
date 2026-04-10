"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useState, useEffect } from "react";
import ComponentTable from "@/components/ComponentTable";
import TimeBombDial from "@/components/TimeBombDial";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ArrowLeft, Clock, Activity, FileText } from "lucide-react";

const mockTimelineData = [
  { week: "W1", risk: 65 },
  { week: "W2", risk: 68 },
  { week: "W3", risk: 62 },
  { week: "W4", risk: 70 },
  { week: "W5", risk: 75 },
  { week: "W6", risk: 72 },
  { week: "W7", risk: 78 },
  { week: "W8", risk: 82 },
  { week: "W9", risk: 85 },
  { week: "W10", risk: 80 },
  { week: "W11", risk: 88 },
  { week: "W12", risk: 90 },
];

export default function RepoPage() {
  const params = useParams();
  const repoId = decodeURIComponent(params?.id as string || "");

  const [scores, setScores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
     if (!repoId) return;
     fetch(`http://127.0.0.1:8001/api/repos/${encodeURIComponent(repoId)}/scores`)
        .then(res => res.json())
        .then(data => {
           setScores(data.scores || []);
           setLoading(false);
        })
        .catch(err => {
           console.error(err);
           setLoading(false);
        });
  }, [repoId]);

  const topRisk = [...scores].sort((a,b) => b.composite_risk - a.composite_risk)[0] || null;

  return (
    <div className="min-h-screen bg-background relative overflow-hidden text-foreground">
      <div className="glow-orb bg-indigo-500/10 w-[700px] h-[700px] top-[-300px] left-[-300px]"></div>
      
      <header className="bg-card/50 backdrop-blur-xl border-b border-white/10 relative z-10 sticky top-0">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="p-2 hover:bg-white/10 rounded-lg transition text-muted-foreground hover:text-white">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-white truncate max-w-[200px] sm:max-w-sm">Repository: {repoId.split("/").pop() || repoId}</h1>
              <p className="text-sm text-muted-foreground truncate max-w-[200px] sm:max-w-sm">{repoId} • {scores.length} files analyzed</p>
            </div>
          </div>
          <Link
            href={`/report/${encodeURIComponent(repoId)}`}
            className="btn btn-primary"
          >
            <FileText className="w-5 h-5 mr-2" />
            View Report
          </Link>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 glass-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-muted-foreground" />
                Risk Timeline (Last 12 Weeks)
              </h2>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
                <span className="text-sm text-muted-foreground">Trend: +25%</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={mockTimelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="week" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip 
                  contentStyle={{ background: 'rgba(0,0,0,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }}
                  itemStyle={{ color: '#ef4444' }}
                />
                <Line type="monotone" dataKey="risk" stroke="#ef4444" strokeWidth={3} dot={{ fill: '#ef4444', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          
          <div className="glass-card p-6">
            <h2 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
              <Clock className="w-5 h-5 text-red-400" />
              Time Bomb: #1 Risk
            </h2>
            <div className="flex flex-col items-center">
              {topRisk ? (
                 <>
                   <TimeBombDial value={topRisk.composite_risk} />
                   <div className="mt-6 text-center">
                     <div className="font-semibold text-white text-lg break-all px-2">{topRisk.file_path.split("/").pop()}</div>
                     <div className="text-red-400 font-medium mt-1">
                       {Math.round(topRisk.failure_probability_90d * 100)}% failure prob
                     </div>
                     <div className="text-sm text-muted-foreground mt-2">
                       {topRisk.complexity_score > 50 ? "High complexity" : "Moderate complexity"} • {topRisk.bus_factor} authors
                     </div>
                   </div>
                 </>
              ) : (
                 <div className="py-12 text-muted-foreground">Waiting for analysis...</div>
              )}
            </div>
          </div>
        </div>

        <div className="glass-card overflow-hidden">
          <div className="p-6 border-b border-white/10 bg-black/20">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-muted-foreground" />
              Component Analysis
            </h2>
          </div>
          {loading ? (
             <div className="p-8 text-center text-muted-foreground">Loading file scores...</div>
          ) : (
             <ComponentTable data={scores} />
          )}
        </div>
      </main>
    </div>
  );
}