import json
import os
from collections import defaultdict, deque
from typing import Dict, List, Set, Optional, Tuple
from sqlalchemy.orm import Session
from ..models.module import Module
from ..models.dependency import ModuleDependency, ImpactAnalysis
from ..models.commit import Commit, ChangedFile

class ImpactService:
    def __init__(self, db: Session, project_id: int):
        self.db = db
        self.project_id = project_id
    
    def infer_and_sync_dependencies(self) -> int:
        modules = self.db.query(Module).filter(Module.project_id == self.project_id).all()
        if not modules:
            return 0
        
        mod_map = {m.module_path: m for m in modules}
        base_name_map = {}
        for m in modules:
            base = os.path.splitext(os.path.basename(m.module_path))[0]
            if base not in base_name_map:
                base_name_map[base] = []
            base_name_map[base].append(m)
        
        # 1. Co-change mining from Git commit history
        commits = self.db.query(Commit).filter(Commit.project_id == self.project_id).all()
        co_changes: Dict[int, Dict[int, int]] = defaultdict(lambda: defaultdict(int))
        
        for c in commits:
            changed_mod_ids = []
            for cf in c.changed_files:
                if cf.filename in mod_map:
                    changed_mod_ids.append(mod_map[cf.filename].id)
            
            unique_ids = list(set(changed_mod_ids))
            for i in range(len(unique_ids)):
                for j in range(i + 1, len(unique_ids)):
                    id1, id2 = unique_ids[i], unique_ids[j]
                    co_changes[id1][id2] += 1
                    co_changes[id2][id1] += 1
        
        # Query existing dependencies
        existing = set()
        for dep in self.db.query(ModuleDependency).join(
            Module, Module.id == ModuleDependency.source_module_id
        ).filter(Module.project_id == self.project_id).all():
            existing.add((dep.source_module_id, dep.target_module_id))
        
        created_count = 0
        # Add co-change dependencies for pairs modified together >= 2 times (or 1 if total commits < 5)
        threshold = 2 if len(commits) >= 5 else 1
        for src_id, targets in co_changes.items():
            for tgt_id, count in targets.items():
                if count >= threshold and (src_id, tgt_id) not in existing:
                    dep = ModuleDependency(
                        source_module_id=src_id,
                        target_module_id=tgt_id,
                        dependency_type="co_change"
                    )
                    self.db.add(dep)
                    existing.add((src_id, tgt_id))
                    created_count += 1
        
        # If still sparse, add directory / package sibling structural dependencies
        if len(existing) < len(modules) and len(modules) > 1:
            dir_groups = defaultdict(list)
            for m in modules:
                dirname = os.path.dirname(m.module_path)
                dir_groups[dirname].append(m)
            
            for dirname, group in dir_groups.items():
                if len(group) > 1:
                    for i in range(len(group) - 1):
                        m1 = group[i]
                        m2 = group[i + 1]
                        if (m1.id, m2.id) not in existing and (m2.id, m1.id) not in existing:
                            self.db.add(ModuleDependency(source_module_id=m1.id, target_module_id=m2.id, dependency_type="package_sibling"))
                            existing.add((m1.id, m2.id))
                            created_count += 1
        
        self.db.commit()
        return created_count
    
    def analyze(self, changed_module_path: Optional[str] = None) -> Dict:
        self.infer_and_sync_dependencies()
        
        modules = self.db.query(Module).filter(Module.project_id == self.project_id).all()
        if not modules:
            return {
                "changed_module": "",
                "directly_affected": [],
                "indirectly_affected": [],
                "impact_score": 0.0,
                "total_affected": 0,
                "total_modules": 0,
                "message": "No modules identified to analyze."
            }
        
        path_to_mod = {m.module_path: m for m in modules}
        id_to_mod = {m.id: m for m in modules}
        
        # Pick changed module if not specified
        if not changed_module_path or changed_module_path not in path_to_mod:
            # Pick module with most commits or the first module
            top_mod = modules[0]
            if top_mod.metrics and top_mod.metrics.commit_count > 0:
                top_mod = max(modules, key=lambda m: (m.metrics.commit_count if m.metrics else 0))
            changed_module_path = top_mod.module_path
        
        changed_mod = path_to_mod[changed_module_path]
        
        # Build dependency graph
        deps = self.db.query(ModuleDependency).join(
            Module, Module.id == ModuleDependency.source_module_id
        ).filter(Module.project_id == self.project_id).all()
        
        # Bi-directional / cascading propagation graph
        adj = defaultdict(set)
        for d in deps:
            adj[d.source_module_id].add(d.target_module_id)
            adj[d.target_module_id].add(d.source_module_id)
        
        # Direct dependencies (Distance = 1)
        direct_ids = adj.get(changed_mod.id, set())
        directly_affected = [id_to_mod[i].module_path for i in direct_ids if i in id_to_mod]
        
        # Indirect dependencies (Distance >= 2)
        indirect_ids = set()
        queue = deque([(i, 1) for i in direct_ids])
        visited = set(direct_ids)
        visited.add(changed_mod.id)
        
        while queue:
            curr_id, dist = queue.popleft()
            for neighbor in adj.get(curr_id, set()):
                if neighbor not in visited:
                    visited.add(neighbor)
                    indirect_ids.add(neighbor)
                    queue.append((neighbor, dist + 1))
        
        indirectly_affected = [id_to_mod[i].module_path for i in indirect_ids if i in id_to_mod]
        
        total_affected = len(directly_affected) + len(indirectly_affected)
        total_modules = len(modules)
        impact_score = round(min(100.0, (total_affected / max(1, total_modules)) * 100.0), 2)
        
        # Save analysis
        analysis = ImpactAnalysis(
            project_id=self.project_id,
            changed_module_path=changed_module_path,
            directly_affected=json.dumps(directly_affected),
            indirectly_affected=json.dumps(indirectly_affected),
            impact_score=impact_score,
            total_affected_count=total_affected,
        )
        self.db.add(analysis)
        self.db.commit()
        
        return {
            "changed_module": changed_module_path,
            "directly_affected": directly_affected,
            "indirectly_affected": indirectly_affected,
            "impact_score": impact_score,
            "total_affected": total_affected,
            "total_modules": total_modules,
            "message": f"Change impact propagation evaluated: {len(directly_affected)} direct and {len(indirectly_affected)} indirect modules affected."
        }
    
    def get_dependency_graph(self) -> Dict:
        self.infer_and_sync_dependencies()
        modules = self.db.query(Module).filter(Module.project_id == self.project_id).all()
        deps = self.db.query(ModuleDependency).join(
            Module, Module.id == ModuleDependency.source_module_id
        ).filter(Module.project_id == self.project_id).all()
        
        nodes = []
        for m in modules:
            risk = "LOW"
            if m.predictions:
                risk = m.predictions[0].risk_category
            nodes.append({
                "id": m.module_path,
                "name": m.name,
                "language": m.language or "Unknown",
                "risk": risk
            })
            
        edges = []
        for d in deps:
            if d.source_module and d.target_module:
                edges.append({
                    "source": d.source_module.module_path,
                    "target": d.target_module.module_path,
                    "type": d.dependency_type
                })
                
        return {"nodes": nodes, "edges": edges}
