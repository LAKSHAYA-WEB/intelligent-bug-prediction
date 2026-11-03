# PredictiveBug – System Architecture

## 1. Overview
PredictiveBug is an intelligent bug prediction and risk-based testing system. It continuously mines GitHub commit histories, performs code complexity static analysis using Radon, formulates module feature matrices, trains supervised machine learning classification algorithms, calculates dependency impact propagation, and recommends prioritized testing schedules.

```
                    ┌─────────────────────────┐
                    │      React + Vite       │
                    │   Frontend Dashboard    │
                    └────────────┬────────────┘
                                 │ HTTP / REST (JWT)
                                 ▼
                    ┌─────────────────────────┐
                    │     FastAPI Backend     │
                    │   Application Gateway   │
                    └──────┬───────────┬──────┘
                           │           │
            ┌──────────────▼─────┐   ┌─▼──────────────────┐
            │ Services & Analysis│   │  SQLAlchemy ORM    │
            │  - GitHub Miner    │   │  & MySQL Database  │
            │  - Radon Metrics   │   └────────────────────┘
            │  - ML Engine       │
            │  - Impact Graph    │
            │  - Test Engine     │
            └────────────────────┘
```

## 2. Technology Stack
- **Frontend**: React.js 18, Vite, Recharts, React Router v6, CSS3
- **Backend API**: Python 3.13, FastAPI, Pydantic v2, Uvicorn
- **Database**: MySQL 8.0, PyMySQL, SQLAlchemy 2.0 ORM
- **Machine Learning**: Scikit-learn, Pandas, NumPy, Joblib
- **Static Analysis & Complexity**: Radon, PyGithub, Requests
- **Document Generation**: ReportLab (PDF), Python CSV module
- **Testing**: Pytest, FastAPI TestClient

## 3. Subsystem Breakdown

### A. Authentication & User Isolation
- Password hashing using `passlib` with `bcrypt`.
- JWT token authentication (`python-jose`).
- Strict user-level foreign key isolation on `projects` and derived entities.

### B. GitHub Miner
- Extracts commit SHA, message, author, date, additions, deletions, and changed files.
- Identifies file renames and deduplicates commits across sync operations.
- Collects defect issues based on labels (`bug`, `defect`) and keywords.

### C. Code Metrics Engine
- LOC (Lines of Code)
- Cyclomatic Complexity (via Radon AST parsing)
- Code Churn (additions + deletions)
- Commit modification count & contributor frequency
- Recent modification velocity (90-day window)
- Defect density (defects per 1,000 LOC)

### D. Machine Learning Pipeline
- Evaluates:
  1. Random Forest Classifier
  2. Gradient Boosting Classifier
  3. Logistic Regression (Balanced)
  4. Decision Tree Classifier
- Computes Accuracy, Precision, Recall, F1-Score, ROC-AUC, and Confusion Matrix.
- Classifies modules into:
  - **LOW RISK**: 0 – 39
  - **MEDIUM RISK**: 40 – 69
  - **HIGH RISK**: 70 – 100
- Transparent data sourcing: Flags clearly whether models were trained on Real Data or Demo Benchmark Data.

### E. Change Impact Propagation
- Bi-directional dependency and co-change mining graph.
- Breadth-First Search (BFS) distance traversal for direct (Distance=1) and cascading indirect (Distance>=2) impacted modules.
- Impact Score computation: `(total_affected / total_modules) * 100`.

### F. Intelligent Testing Prioritization
- Composite risk scoring weighing predicted defect likelihood, Cyclomatic Complexity, code churn, and past defect history.
- Optimal test ordering (1 to N).
- Status tracking (`pending`, `in_progress`, `completed`).
- Live defect discovery and execution recording.
