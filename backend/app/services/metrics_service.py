from sqlalchemy.orm import Session
from typing import List, Dict, Set, Optional
from datetime import datetime, timedelta
import os
from ..models.module import Module
from ..models.metrics import CodeMetrics
from ..models.commit import Commit, ChangedFile
from ..models.bug import HistoricalBug

try:
    from radon.complexity import cc_visit
    from radon.raw import analyze as radon_raw_analyze
    RADON_AVAILABLE = True
except ImportError:
    RADON_AVAILABLE = False

class MetricsService:
    def __init__(self, db: Session, project_id: int):
        self.db = db
        self.project_id = project_id
    
    def calculate_all(self, file_contents: Optional[Dict[str, str]] = None) -> int:
        file_contents = file_contents or {}
        modules = self.db.query(Module).filter(Module.project_id == self.project_id).all()
        if not modules:
            return 0
        
        # Pre-fetch commit data
        commits = self.db.query(Commit).filter(Commit.project_id == self.project_id).all()
        commit_ids = [c.id for c in commits]
        commit_map = {c.id: c for c in commits}
        
        # Pre-fetch bugs to count module defects
        bugs = self.db.query(HistoricalBug).filter(HistoricalBug.project_id == self.project_id).all()
        
        # Build file metrics aggregation
        file_commits: Dict[str, Set[int]] = {}
        file_authors: Dict[str, Set[str]] = {}
        file_churn: Dict[str, int] = {}
        file_additions: Dict[str, int] = {}
        file_deletions: Dict[str, int] = {}
        file_recent_mods: Dict[str, int] = {}
        
        ninety_days_ago = datetime.utcnow() - timedelta(days=90)
        
        if commit_ids:
            changed_files = self.db.query(ChangedFile).filter(ChangedFile.commit_id.in_(commit_ids)).all()
            for cf in changed_files:
                fn = cf.filename
                c = commit_map.get(cf.commit_id)
                
                if fn not in file_commits:
                    file_commits[fn] = set()
                    file_authors[fn] = set()
                    file_churn[fn] = 0
                    file_additions[fn] = 0
                    file_deletions[fn] = 0
                    file_recent_mods[fn] = 0
                
                file_commits[fn].add(cf.commit_id)
                if c and c.author_email:
                    file_authors[fn].add(c.author_email)
                elif c and c.author_name:
                    file_authors[fn].add(c.author_name)
                    
                file_churn[fn] += (cf.additions + cf.deletions)
                file_additions[fn] += cf.additions
                file_deletions[fn] += cf.deletions
                
                if c and c.committed_at and c.committed_at >= ninety_days_ago:
                    file_recent_mods[fn] += 1
        
        updated_count = 0
        for mod in modules:
            path = mod.module_path
            commit_set = file_commits.get(path, set())
            author_set = file_authors.get(path, set())
            churn = file_churn.get(path, 0)
            adds = file_additions.get(path, 0)
            dels = file_deletions.get(path, 0)
            recent_count = file_recent_mods.get(path, 0)
            recent_freq = round(recent_count / 90.0, 4)
            
            # Historical defect count heuristic (matching file/module name in issue text)
            mod_slug = os.path.splitext(os.path.basename(path))[0].lower()
            defect_count = 0
            for bug in bugs:
                text = f"{bug.title} {bug.description or ''}".lower()
                if path.lower() in text or (len(mod_slug) > 3 and mod_slug in text):
                    defect_count += 1
            
            # LOC & Cyclomatic Complexity
            loc = 0
            complexity = 1.0
            content = file_contents.get(path)
            
            if content:
                # Actual code available
                loc, complexity = self._analyze_code_content(path, content)
            else:
                # Estimate from git churn history
                loc = max(10, adds - dels) if adds > 0 else 10
                complexity = self._estimate_complexity(len(commit_set), churn, loc)
            
            # Defect density: bugs per 1,000 LOC
            defect_density = 0.0
            if loc > 0:
                defect_density = round((defect_count / loc) * 1000.0, 4)
            
            # Upsert into CodeMetrics
            metrics = self.db.query(CodeMetrics).filter(CodeMetrics.module_id == mod.id).first()
            if not metrics:
                metrics = CodeMetrics(module_id=mod.id)
                self.db.add(metrics)
            
            metrics.loc = loc
            metrics.cyclomatic_complexity = round(float(complexity), 2)
            metrics.commit_count = len(commit_set)
            metrics.contributor_count = max(1, len(author_set))
            metrics.code_churn = churn
            metrics.modification_count = len(commit_set)
            metrics.additions = adds
            metrics.deletions = dels
            metrics.historical_defect_count = defect_count
            metrics.defect_density = defect_density
            metrics.recent_change_frequency = recent_freq
            metrics.calculated_at = datetime.utcnow()
            
            updated_count += 1
        
        self.db.commit()
        return updated_count
    
    def _analyze_code_content(self, filename: str, content: str) -> (int, float):
        lines = content.splitlines()
        loc = len([line for line in lines if line.strip() and not line.strip().startswith("#") and not line.strip().startswith("//")])
        loc = max(loc, 1)
        
        complexity = 1.0
        if RADON_AVAILABLE and filename.endswith(".py"):
            try:
                blocks = cc_visit(content)
                if blocks:
                    complexities = [b.complexity for b in blocks]
                    complexity = sum(complexities) / len(complexities)
            except Exception:
                pass
        else:
            # Fallback heuristic complexity for non-python or parse failure
            keywords = ["if ", "else", "for ", "while ", "switch", "case ", "catch", "&&", "||", "?", "return"]
            decision_points = sum(content.count(kw) for kw in keywords)
            complexity = max(1.0, 1.0 + (decision_points / max(1, len(lines) // 10)))
            complexity = min(complexity, 50.0)
            
        return loc, complexity

    def _estimate_complexity(self, commit_count: int, churn: int, loc: int) -> float:
        base = 1.0 + (commit_count * 0.15) + (churn / 400.0) + (loc / 150.0)
        return min(max(base, 1.0), 45.0)
