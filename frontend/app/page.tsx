import Link from "next/link";
import { Activity, FileText, ArrowRight, GitBranch } from "lucide-react";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden">
      {/* Background Orbs */}
      <div className="glow-orb bg-indigo-500/30 w-[500px] h-[500px] top-[-100px] left-[-100px]"></div>
      <div className="glow-orb bg-purple-500/20 w-[600px] h-[600px] bottom-[-200px] right-[-100px]" style={{ animationDelay: '2s' }}></div>
      
      {/* Hero Section */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center pt-20">
        <div className="animate-fade-in mb-8">
          <span className="badge badge-success px-4 py-2 text-sm backdrop-blur-md bg-emerald-500/10 border-emerald-500/20">
            <Activity className="w-4 h-4 mr-2 inline" /> AI-Powered Code Analysis
          </span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight tracking-tight animate-fade-in" style={{ animationDelay: '0.1s' }}>
          <span className="text-white">Predictive</span>{" "}
          <span className="text-gradient">Engineering</span>
          <br />
          Intelligence Platform
        </h1>
        
        <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '0.2s' }}>
          Analyze your GitHub repository, predict component failures, 
          and generate actionable CEO reports in minutes with our sophisticated LangGraph multi-agent AI.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-6 justify-center w-full max-w-md animate-fade-in" style={{ animationDelay: '0.3s' }}>
          <Link href="/dashboard" className="btn btn-primary flex-1 group text-lg py-4">
            Launch Dashboard
            <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
          <a href="#" className="btn btn-secondary flex-1 text-lg py-4">
            <GitBranch className="w-5 h-5 mr-2" />
            GitHub Repo
          </a>
        </div>
      </div>
      
      {/* Features Section */}
      <div className="relative z-10 py-24 px-8 mt-12">
        <div className="max-w-6xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8 stagger-children">
            <div className="glass-card p-8 text-center animate-float">
              <div className="w-16 h-16 bg-blue-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-blue-400">
                <GitBranch className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">Connect Repository</h3>
              <p className="text-muted-foreground">
                Connect any public or private GitHub repository and we&apos;ll instantly clone and map its entire commit history.
              </p>
            </div>
            
            <div className="glass-card p-8 text-center animate-float" style={{ animationDelay: '1.5s' }}>
              <div className="w-16 h-16 bg-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-emerald-400">
                <Activity className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">AI Analysis</h3>
              <p className="text-muted-foreground">
                Our multi-agent system calculates cyclomatic complexity, churn rate, bug density, and bus factor metrics.
              </p>
            </div>
            
            <div className="glass-card p-8 text-center animate-float" style={{ animationDelay: '3s' }}>
              <div className="w-16 h-16 bg-purple-500/20 rounded-2xl flex items-center justify-center mx-auto mb-6 text-purple-400">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-white mb-3">CEO Report</h3>
              <p className="text-muted-foreground">
                Get a business-ready report with predictive risk models, cost estimates, and actionable engineering recommendations.
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Stats Section */}
      <div className="relative z-10 border-t border-white/10 bg-white/5 py-12 px-8 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-blue-400 mb-2">Multi-Agent</div>
              <div className="text-muted-foreground">LangGraph Architecture</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-emerald-400 mb-2">90-Day</div>
              <div className="text-muted-foreground">Failure Predictions</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-400 mb-2">Radon</div>
              <div className="text-muted-foreground">Complexity Mapping</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-amber-400 mb-2">Automated</div>
              <div className="text-muted-foreground">Cost Estimates ($)</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}