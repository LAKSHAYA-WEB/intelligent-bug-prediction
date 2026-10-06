# PredictiveBug - Complete Project Structure

## Project Vision
PredictiveBug is an AI-based software engineering assistant that uses repository history,
code metrics, bug history and dependency/impact information to predict defect risk and
prioritize testing.

## Sprint Plan

### Sprint 1 - Foundation
Status: IMPLEMENTED
- User Registration
- User Login
- Project Creation
- GitHub Repository Integration
- Repository Validation

### Sprint 2 - Data Collection & Code Analysis
Planned:
- Collect Commit Data
- Store Bug History
- Calculate Code Metrics
- Module Analysis

### Sprint 3 - ML Bug Prediction
Planned:
- Prepare ML Dataset
- Train ML Prediction Model
- Predict Bug-Prone Modules
- Calculate Bug Risk Score

### Sprint 4 - Unique Feature: Bug Impact Propagation
Planned:
- Build module dependency graph
- Identify high-risk dependent modules
- Calculate impact propagation score
- Show affected modules when one module is predicted risky
- Recommend testing order based on risk + dependency impact

### Sprint 5 - Intelligent Testing
Planned:
- Testing Priority Recommendation
- Risk-based test queue
- Test execution/result tracking
- Recalculate priority after test results

### Sprint 6 - Dashboard & Reporting
Planned:
- Prediction Dashboard
- Prediction History
- Generate Bug Prediction Report
- Project-level analytics
- Final presentation/demo

## Important
Only Sprint 1 contains implementation code in this package.
Future sprint folders are intentionally placeholders so the complete architecture
can be shown to the faculty without pretending that future work is already implemented.
