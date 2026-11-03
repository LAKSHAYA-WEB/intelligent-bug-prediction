from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
import csv
from datetime import datetime
from ..database import get_db
from ..models.project import Project
from ..models.repository import Repository
from ..models.commit import Commit
from ..models.module import Module
from ..models.ml_model import Prediction, MLModel
from ..models.bug import HistoricalBug
from ..models.testing import TestingRecommendation
from ..models.dependency import ImpactAnalysis
from ..models.user import User
from ..core.dependencies import get_current_user

router = APIRouter(prefix="/reports", tags=["Reports"])

def get_user_project(project_id: int, user: User, db: Session) -> Project:
    project = db.query(Project).filter(Project.id == project_id, Project.owner_id == user.id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project

@router.get("/{project_id}")
def get_report_data(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    repo = db.query(Repository).filter(Repository.project_id == project_id).first()
    commits = db.query(Commit).filter(Commit.project_id == project_id).count()
    modules = db.query(Module).filter(Module.project_id == project_id).all()
    bugs = db.query(HistoricalBug).filter(HistoricalBug.project_id == project_id).count()
    preds = db.query(Prediction).filter(Prediction.project_id == project_id).order_by(Prediction.risk_score.desc()).all()
    model = db.query(MLModel).filter(MLModel.project_id == project_id, MLModel.is_active == True).first()
    impacts = db.query(ImpactAnalysis).filter(ImpactAnalysis.project_id == project_id).order_by(ImpactAnalysis.analyzed_at.desc()).first()
    recs = db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id).order_by(TestingRecommendation.testing_order.asc()).all()
    
    high_count = sum(1 for p in preds if p.risk_category == "HIGH")
    med_count = sum(1 for p in preds if p.risk_category == "MEDIUM")
    low_count = sum(1 for p in preds if p.risk_category == "LOW")
    
    return {
        "generated_at": datetime.utcnow().isoformat(),
        "project": {
            "id": project.id,
            "name": project.name,
            "description": project.description,
            "status": project.status,
            "created_at": project.created_at.isoformat() if project.created_at else None,
        },
        "repository": {
            "github_url": repo.github_url if repo else None,
            "full_name": repo.full_name if repo else None,
            "language": repo.primary_language if repo else None,
            "default_branch": repo.default_branch if repo else "main",
            "stars": repo.stars if repo else 0,
            "forks": repo.forks if repo else 0,
        } if repo else None,
        "metrics_summary": {
            "total_commits": commits,
            "total_modules": len(modules),
            "total_defects": bugs,
            "total_predictions": len(preds),
            "high_risk": high_count,
            "medium_risk": med_count,
            "low_risk": low_count,
        },
        "active_model": {
            "name": model.model_name if model else "N/A",
            "accuracy": model.accuracy if model else None,
            "f1_score": model.f1_score if model else None,
            "data_source": model.data_source if model else None,
        } if model else None,
        "predictions": [
            {
                "module_name": p.module.name if p.module else "",
                "module_path": p.module.module_path if p.module else "",
                "risk_score": p.risk_score,
                "risk_category": p.risk_category,
                "defect_probability": p.defect_probability,
                "explanation": p.explanation,
            }
            for p in preds
        ],
        "testing_recommendations": [
            {
                "order": r.testing_order,
                "module_path": r.module.module_path if r.module else "",
                "priority": r.priority,
                "type": r.recommendation_type,
                "status": r.status,
            }
            for r in recs
        ],
        "latest_impact": {
            "changed_module": impacts.changed_module_path if impacts else None,
            "impact_score": impacts.impact_score if impacts else None,
            "total_affected": impacts.total_affected_count if impacts else 0,
        } if impacts else None
    }

@router.get("/{project_id}/csv")
def export_csv_report(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    preds = db.query(Prediction).filter(Prediction.project_id == project_id).order_by(Prediction.risk_score.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Module Name",
        "Module Path",
        "Risk Category",
        "Risk Score (0-100)",
        "Defect Probability",
        "LOC",
        "Complexity",
        "Commit Count",
        "Code Churn",
        "Historical Defects",
        "Explanation"
    ])
    
    for p in preds:
        m = p.module
        met = m.metrics if m else None
        writer.writerow([
            m.name if m else "",
            m.module_path if m else "",
            p.risk_category,
            f"{p.risk_score:.2f}",
            f"{p.defect_probability:.4f}",
            met.loc if met else 0,
            met.cyclomatic_complexity if met else 0.0,
            met.commit_count if met else 0,
            met.code_churn if met else 0,
            met.historical_defect_count if met else 0,
            p.explanation or ""
        ])
        
    output.seek(0)
    filename = f"predictivebug_{project.name.replace(' ', '_').lower()}_report.csv"
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/{project_id}/pdf")
def export_pdf_report(project_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    project = get_user_project(project_id, current_user, db)
    repo = db.query(Repository).filter(Repository.project_id == project_id).first()
    preds = db.query(Prediction).filter(Prediction.project_id == project_id).order_by(Prediction.risk_score.desc()).all()
    recs = db.query(TestingRecommendation).filter(TestingRecommendation.project_id == project_id).order_by(TestingRecommendation.testing_order.asc()).all()
    
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib.units import inch
        from reportlab.lib import colors
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch, leftMargin=0.5*inch, rightMargin=0.5*inch)
        styles = getSampleStyleSheet()
        
        title_style = ParagraphStyle('ReportTitle', parent=styles['Heading1'], fontSize=18, textColor=colors.HexColor('#4f46e5'))
        h2_style = ParagraphStyle('ReportH2', parent=styles['Heading2'], fontSize=12, textColor=colors.HexColor('#1f2937'))
        normal_style = styles['Normal']
        
        story = []
        
        # Header
        story.append(Paragraph("<b>PredictiveBug – Bug Prediction & Risk Assessment Report</b>", title_style))
        story.append(Spacer(1, 0.1*inch))
        story.append(Paragraph(f"<b>Project:</b> {project.name} | <b>Owner:</b> {current_user.username}", normal_style))
        if repo:
            story.append(Paragraph(f"<b>Repository:</b> {repo.full_name} ({repo.primary_language or 'N/A'}) | <b>Branch:</b> {repo.default_branch}", normal_style))
        story.append(Paragraph(f"<b>Date:</b> {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S UTC')}", normal_style))
        story.append(Spacer(1, 0.15*inch))
        story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#4f46e5')))
        story.append(Spacer(1, 0.15*inch))
        
        # Summary Table
        high = sum(1 for p in preds if p.risk_category == "HIGH")
        med = sum(1 for p in preds if p.risk_category == "MEDIUM")
        low = sum(1 for p in preds if p.risk_category == "LOW")
        
        summary_data = [
            ["Metric", "Value", "Risk Category", "Count"],
            ["Total Modules", str(len(preds)), "High Risk (70-100)", str(high)],
            ["Total Recommendations", str(len(recs)), "Medium Risk (40-69)", str(med)],
            ["Status", project.status.upper(), "Low Risk (0-39)", str(low)],
        ]
        sum_table = Table(summary_data, colWidths=[2.0*inch, 1.5*inch, 2.0*inch, 1.5*inch])
        sum_table.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#e0e7ff')),
            ('TEXTCOLOR', (0,0), (-1,0), colors.HexColor('#1e1b4b')),
            ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#c7d2fe')),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ]))
        story.append(sum_table)
        story.append(Spacer(1, 0.2*inch))
        
        # Bug Prediction Table (Top 15)
        story.append(Paragraph("<b>Top Defect-Prone Modules</b>", h2_style))
        story.append(Spacer(1, 0.05*inch))
        
        pred_data = [["Module Path", "Risk Score", "Risk Category", "Probability"]]
        for p in preds[:15]:
            path_display = p.module.module_path if p.module else "Unknown"
            if len(path_display) > 42:
                path_display = path_display[:39] + "..."
            pred_data.append([
                path_display,
                f"{p.risk_score:.1f}",
                p.risk_category,
                f"{p.defect_probability:.1%}"
            ])
            
        if len(pred_data) > 1:
            ptable = Table(pred_data, colWidths=[3.8*inch, 1.2*inch, 1.2*inch, 1.2*inch])
            ptable.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#4f46e5')),
                ('TEXTCOLOR', (0,0), (-1,0), colors.white),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 8),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
            ]))
            story.append(ptable)
        else:
            story.append(Paragraph("No module predictions generated yet.", normal_style))
            
        story.append(Spacer(1, 0.2*inch))
        
        # Testing recommendations
        story.append(Paragraph("<b>Recommended Testing Priorities</b>", h2_style))
        story.append(Spacer(1, 0.05*inch))
        
        rec_data = [["Order", "Module", "Priority", "Recommended Strategy", "Status"]]
        for r in recs[:12]:
            mpath = r.module.module_path if r.module else ""
            if len(mpath) > 30:
                mpath = mpath[:27] + "..."
            rec_data.append([
                str(r.testing_order),
                mpath,
                r.priority,
                r.recommendation_type[:32],
                r.status.upper()
            ])
            
        if len(rec_data) > 1:
            rtable = Table(rec_data, colWidths=[0.6*inch, 2.5*inch, 1.0*inch, 2.2*inch, 1.1*inch])
            rtable.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#312e81')),
                ('TEXTCOLOR', (0,0), (-1,0), colors.white),
                ('FONTNAME', (0,0), (-1,0), 'Helvetica-Bold'),
                ('FONTSIZE', (0,0), (-1,-1), 8),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f8fafc')]),
            ]))
            story.append(rtable)
            
        doc.build(story)
        buffer.seek(0)
        
        filename = f"predictivebug_{project.name.replace(' ', '_').lower()}_report.pdf"
        return StreamingResponse(
            buffer,
            media_type="application/pdf",
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation error: {str(e)}")
