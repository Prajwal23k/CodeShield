"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const mockReportMd = `# Predictive Engineering Intelligence Report

## Executive Summary
Analysis of your codebase reveals 127 components with 12 identified as high-risk. 
The estimated cost of inaction over the next 90 days is $24,500. 
Immediate attention to critical components can reduce potential incidents by up to 40%.

## Top Risk Areas

### 1. train_gpt2.c
- Failure Probability: 85%
- Composite Risk Score: 82
- Risk Factors: high complexity, single point of failure

### 2. train_gpt2.py
- Failure Probability: 72%
- Composite Risk Score: 70
- Risk Factors: high churn

### 3. test_gpt2.c
- Failure Probability: 35%
- Composite Risk Score: 45
- Risk Factors: moderate risk

## Recommended Actions

- **Critical**: Review and refactor \`train_gpt2.c\` - high complexity, single point of failure (Est. 2-4 days)
- **High**: Review and refactor \`train_gpt2.py\` - high churn (Est. 1-2 days)
- **Medium**: Monitor \`test_gpt2.c\` - moderate risk (Est. 1 day)

## Cost of Inaction

**Total estimated cost over 90 days: $24,500**

This represents potential lost developer time, downtime, and incident response costs.`;

export default function ReportPage() {
  const params = useParams();
  const runId = params?.run_id;
  const [hourlyRate, setHourlyRate] = useState(75);

  const costOfInaction = 24500;
  const potentialSavings = costOfInaction * 0.4;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="p-2 hover:bg-slate-100 rounded-lg transition">
              <svg className="w-5 h-5 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Business Impact Report</h1>
              <p className="text-sm text-slate-500">Generated for llm.c repository</p>
            </div>
          </div>
          <button
            onClick={handlePrint}
            className="btn btn-primary"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Download PDF
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Executive Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card p-6 border-l-4 border-blue-500">
            <div className="text-sm text-slate-500 mb-2">Total Components</div>
            <div className="text-3xl font-bold text-slate-800">127</div>
            <div className="text-sm text-slate-500 mt-2">Analyzed</div>
          </div>
          
          <div className="card p-6 border-l-4 border-red-500">
            <div className="text-sm text-slate-500 mb-2">High Risk</div>
            <div className="text-3xl font-bold text-red-600">12</div>
            <div className="text-sm text-slate-500 mt-2">Components</div>
          </div>
          
          <div className="card p-6 border-l-4 border-orange-500">
            <div className="text-sm text-slate-500 mb-2">Cost of Inaction</div>
            <div className="text-3xl font-bold text-orange-600">$24,500</div>
            <div className="text-sm text-slate-500 mt-2">90-day projection</div>
          </div>
        </div>

        {/* Report Content */}
        <div className="card p-8 mb-8">
          <div className="prose max-w-none">
            {mockReportMd.split("\n").map((line, idx) => {
              if (line.startsWith("# ")) {
                return <h1 key={idx} className="text-3xl font-bold mt-8 mb-6 text-slate-800 border-b pb-4">{line.slice(2)}</h1>;
              }
              if (line.startsWith("## ")) {
                return <h2 key={idx} className="text-2xl font-semibold mt-8 mb-4 text-slate-700">{line.slice(3)}</h2>;
              }
              if (line.startsWith("### ")) {
                return <h3 key={idx} className="text-xl font-medium mt-6 mb-3 text-slate-800 flex items-center gap-2">
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                  {line.slice(4)}
                </h3>;
              }
              if (line.startsWith("- **")) {
                const match = line.match(/- \*\*(\w+)\*\*: (.+)/);
                if (match) {
                  const priority = match[1];
                  const color = priority === 'Critical' ? 'bg-red-100 text-red-700' : priority === 'High' ? 'bg-orange-100 text-orange-700' : 'bg-yellow-100 text-yellow-700';
                  return (
                    <div key={idx} className="flex items-start gap-3 my-3 p-3 bg-slate-50 rounded-lg">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${color}`}>{priority}</span>
                      <span className="text-slate-700">{match[2]}</span>
                    </div>
                  );
                }
              }
              if (line.startsWith("- ")) {
                return <li key={idx} className="ml-4 text-slate-600 my-1">{line.slice(2)}</li>;
              }
              if (line.startsWith("**") && line.endsWith("**")) {
                return <p key={idx} className="font-bold my-3 text-slate-800 text-lg">{line.replace(/\*\*/g, "")}</p>;
              }
              if (line.trim().startsWith("Failure Probability:") || line.trim().startsWith("Composite Risk Score:") || line.trim().startsWith("Risk Factors:")) {
                return <p key={idx} className="my-1 text-slate-600 ml-4">{line}</p>;
              }
              if (line.trim()) {
                return <p key={idx} className="my-3 text-slate-600 leading-relaxed">{line}</p>;
              }
              return null;
            })}
          </div>
        </div>

        {/* ROI Calculator */}
        <div className="card p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            Fix ROI Calculator
          </h2>
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-slate-600">Developer Hourly Rate ($):</label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="border border-slate-300 rounded-lg px-4 py-2 w-32 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex-1 p-4 bg-green-50 rounded-xl border border-green-200">
              <div className="text-sm text-green-700">Potential Savings (40% risk reduction)</div>
              <div className="text-3xl font-bold text-green-800 mt-1">
                ${(costOfInaction * 0.4).toLocaleString()}
              </div>
              <div className="text-sm text-green-600 mt-1">Return on investment</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-slate-500">
          <p>Report generated by Predictive Engineering Intelligence Platform</p>
          <p className="mt-2">Powered by LangGraph • Claude • Radon • PyDriller</p>
        </div>
      </main>
    </div>
  );
}