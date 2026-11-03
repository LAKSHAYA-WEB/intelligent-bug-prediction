# PredictiveBug – Database Design

PredictiveBug uses a relational MySQL database structured in 3NF (Third Normal Form) with strict foreign key constraints, cascading deletions, and indexes.

## Entity-Relationship Summary

| # | Table Name | Description | Key Relationships |
|---|------------|-------------|-------------------|
| 1 | `users` | User accounts and GitHub PAT credentials | 1-to-many with `projects` |
| 2 | `projects` | User workspaces and projects | Owned by `users`, has `repositories`, `commits`, `modules` |
| 3 | `repositories` | GitHub connected repository metadata | 1-to-1 with `projects` |
| 4 | `commits` | Synchronized repository commits | Owned by `projects`, has many `changed_files` |
| 5 | `changed_files` | Files modified per commit | Foreign key to `commits` |
| 6 | `modules` | Unique source code modules identified | Belongs to `projects`, has `code_metrics`, `predictions` |
| 7 | `code_metrics` | LOC, complexity, churn, defect density | 1-to-1 with `modules` |
| 8 | `historical_bugs` | Issues or defects from GitHub / CSV | Belongs to `projects`, has `module_defects` |
| 9 | `module_defects` | Mapping between historical defects and modules | Foreign key to `historical_bugs` |
| 10 | `extracted_features`| Prepared vectors for ML training | 1-to-1 with `modules` |
| 11 | `ml_models` | Serialized trained model weights and evaluation | Belongs to `projects`, references `predictions` |
| 12 | `predictions` | Probability and risk category per module | Belongs to `modules` & `ml_models` |
| 13 | `module_dependencies`| Direct and co-change links between modules | Foreign keys to `source_module` & `target_module` |
| 14 | `impact_analyses` | Change impact propagation simulations | Belongs to `projects` |
| 15 | `testing_recommendations`| Prioritized test strategy & ordering | Belongs to `projects` & `modules` |
| 16 | `testing_results` | Test run execution logs & bugs found | Foreign key to `testing_recommendations` |

## Database Initialization
The schema can be created using the provided SQL script:
```bash
mysql -u root -p predictivebug < database/schema.sql
```
Or automatically via the backend auto-migration runner:
```bash
cd backend
python setup_db.py
```
