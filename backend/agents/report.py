"""
ReportSynthesisAgent - Generates CEO-readable business impact report using Claude API
"""
import os
import json
from typing import Dict, Optional
from dataclasses import dataclass
import anthropic

@dataclass
class ReportData:
    top_risks: list
    total_components: int
    high_risk_count: int
    avg_failure_probability: float
    estimated_cost_of_inaction: float
    recommended_actions: list

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

def get_pred_value(pred, key: str, default):
    """Get value from prediction object (dict or dataclass)"""
    if isinstance(pred, dict):
        return pred.get(key, default)
    return getattr(pred, key, default)

def calculate_cost_of_inaction(predictions: dict, dev_hourly_rate: float = 75, hours_per_incident: float = 8) -> float:
    """Calculate expected cost of inaction over 90 days"""
    total_cost = 0.0
    
    for file_path, pred in predictions.items():
        prob = get_pred_value(pred, "failure_probability_90d", 0.0)
        if prob > 0.3:
            expected_incidents = prob
            cost = expected_incidents * dev_hourly_rate * hours_per_incident
            total_cost += cost
    
    return total_cost

def get_recommended_actions(predictions: dict) -> list:
    """Generate prioritized recommended actions"""
    sorted_by_risk = sorted(
        predictions.items(),
        key=lambda x: get_pred_value(x[1], "failure_probability_90d", 0.0),
        reverse=True
    )
    
    actions = []
    for i, (file_path, pred) in enumerate(sorted_by_risk[:5]):
        prob = get_pred_value(pred, "failure_probability_90d", 0.0)
        risk = get_pred_value(pred, "composite_risk", 0.0)
        factors = get_pred_value(pred, "risk_factors", [])
        
        priority = "Critical" if prob > 0.7 else "High" if prob > 0.5 else "Medium"
        actions.append({
            "priority": priority,
            "file": file_path,
            "reason": ", ".join(factors[:2]) if factors else "High failure probability",
            "estimated_effort": "2-4 days" if risk > 60 else "1-2 days"
        })
    
    return actions

def generate_claude_report(predictions: dict, dev_hourly_rate: float = 75) -> dict:
    """Generate business report using Claude API"""
    if not ANTHROPIC_API_KEY:
        return generate_fallback_report(predictions, dev_hourly_rate)
    
    sorted_risks = sorted(
        predictions.items(),
        key=lambda x: get_pred_value(x[1], "failure_probability_90d", 0.0),
        reverse=True
    )
    
    top_risks = []
    for file_path, pred in sorted_risks[:10]:
        top_risks.append({
            "file_path": file_path,
            "failure_probability": round(get_pred_value(pred, "failure_probability_90d", 0.0) * 100, 1),
            "composite_risk": round(get_pred_value(pred, "composite_risk", 0.0), 1),
            "risk_factors": get_pred_value(pred, "risk_factors", [])
        })
    
    total_components = len(predictions)
    high_risk_count = sum(1 for _, p in predictions.items() if get_pred_value(p, "failure_probability_90d", 0.0) > 0.5)
    avg_prob = sum(get_pred_value(p, "failure_probability_90d", 0.0) for _, p in predictions.items()) / total_components if total_components > 0 else 0
    cost_of_inaction = calculate_cost_of_inaction(predictions, dev_hourly_rate)
    actions = get_recommended_actions(predictions)
    
    system_prompt = """You are a technical advisor writing a business impact report for a non-technical CEO. Use plain English, no jargon. Format: Executive Summary (3 sentences), Top 3 Risk Areas (what breaks, when, what it costs), Recommended Actions (prioritized, with ROI), Cost of Inaction (total $ estimate over 90 days). Be direct and specific. Keep it concise and actionable."""
    
    user_message = json.dumps({
        "top_risks": top_risks[:5],
        "total_components": total_components,
        "high_risk_count": high_risk_count,
        "avg_failure_probability": round(avg_prob * 100, 1),
        "cost_of_inaction_90d": round(cost_of_inaction, 2),
        "dev_hourly_rate": dev_hourly_rate
    })
    
    try:
        client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)
        
        response = client.messages.create(
            model="claude-sonnet-4-20250514",
            max_tokens=2000,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_message}
            ]
        )
        
        report_md = ""
        for block in response.content:
            if hasattr(block, 'text'):
                report_md += block.text
            elif hasattr(block, 'type') and block.type == 'text':
                report_md += block.text
        
    except Exception as e:
        print(f"Claude API error: {e}")
        report_md = generate_fallback_markdown(top_risks, high_risk_count, cost_of_inaction, actions)
    
    return {
        "report_md": report_md,
        "report_json": {
            "top_risks": top_risks,
            "total_components": total_components,
            "high_risk_count": high_risk_count,
            "avg_failure_probability": round(avg_prob * 100, 1),
            "cost_of_inaction_90d": round(cost_of_inaction, 2),
            "recommended_actions": actions
        }
    }

def generate_fallback_report(predictions: dict, dev_hourly_rate: float = 75) -> dict:
    """Generate a fallback report when Claude API is unavailable"""
    sorted_risks = sorted(
        predictions.items(),
        key=lambda x: get_pred_value(x[1], "failure_probability_90d", 0.0),
        reverse=True
    )
    
    top_risks = []
    for file_path, pred in sorted_risks[:10]:
        top_risks.append({
            "file_path": file_path,
            "failure_probability": round(get_pred_value(pred, "failure_probability_90d", 0.0) * 100, 1),
            "composite_risk": round(get_pred_value(pred, "composite_risk", 0.0), 1),
            "risk_factors": get_pred_value(pred, "risk_factors", [])
        })
    
    total_components = len(predictions)
    high_risk_count = sum(1 for _, p in predictions.items() if get_pred_value(p, "failure_probability_90d", 0.0) > 0.5)
    avg_prob = sum(get_pred_value(p, "failure_probability_90d", 0.0) for _, p in predictions.items()) / total_components if total_components > 0 else 0
    cost_of_inaction = calculate_cost_of_inaction(predictions, dev_hourly_rate)
    actions = get_recommended_actions(predictions)
    
    report_md = generate_fallback_markdown(top_risks, high_risk_count, cost_of_inaction, actions)
    
    return {
        "report_md": report_md,
        "report_json": {
            "top_risks": top_risks,
            "total_components": total_components,
            "high_risk_count": high_risk_count,
            "avg_failure_probability": round(avg_prob * 100, 1),
            "cost_of_inaction_90d": round(cost_of_inaction, 2),
            "recommended_actions": actions
        }
    }

def generate_fallback_markdown(top_risks: list, high_risk_count: int, cost_of_inaction: float, actions: list) -> str:
    """Generate markdown report without Claude API"""
    md = """# Predictive Engineering Intelligence Report

## Executive Summary
Analysis of your codebase reveals {} components with {} identified as high-risk. 
The estimated cost of inaction over the next 90 days is ${:,.2f}. 
Immediate attention to critical components can reduce potential incidents by up to 40%.

## Top Risk Areas

""".format(len(top_risks), high_risk_count, cost_of_inaction)
    
    for i, risk in enumerate(top_risks[:3], 1):
        md += f"### {i}. {risk['file_path']}\n"
        md += f"- Failure Probability: {risk['failure_probability']}%\n"
        md += f"- Composite Risk Score: {risk['composite_risk']}\n"
        md += f"- Risk Factors: {', '.join(risk['risk_factors']) if risk['risk_factors'] else 'None identified'}\n\n"
    
    md += "## Recommended Actions\n\n"
    for action in actions:
        md += f"- **{action['priority']}**: Review and refactor `{action['file']}` - {action['reason']} (Est. {action['estimated_effort']})\n"
    
    md += f"\n## Cost of Inaction\n\n**Total estimated cost over 90 days: ${cost_of_inaction:,.2f}**\n\n"
    md += "This represents potential lost developer time, downtime, and incident response costs.\n"
    
    return md

def run_report_synthesis_agent(
    predictions: dict,
    dev_hourly_rate: float = 75
) -> dict:
    """Main report synthesis agent function"""
    return generate_claude_report(predictions, dev_hourly_rate)

if __name__ == "__main__":
    test_predictions = {
        "src/main.py": {"failure_probability_90d": 0.85, "composite_risk": 75.0, "risk_factors": ["high complexity", "single point of failure"]},
        "src/auth.js": {"failure_probability_90d": 0.65, "composite_risk": 60.0, "risk_factors": ["high churn"]},
        "src/utils.py": {"failure_probability_90d": 0.30, "composite_risk": 40.0, "risk_factors": ["moderate risk"]},
    }
    
    result = run_report_synthesis_agent(test_predictions, dev_hourly_rate=100)
    print(result["report_md"][:500])