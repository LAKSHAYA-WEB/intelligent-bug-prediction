# PredictiveBug – User Guide & Workflow Walkthrough

Follow this step-by-step workflow to analyze any GitHub repository and generate predictive risk-based testing strategies:

## 1. Register & Log In
1. Open the application at `http://localhost:5173`.
2. Navigate to **Get Started Free** / **Register**.
3. Create your account with username, email, and password.
4. Sign in to your dashboard.

## 2. Create a Project
1. Go to **Projects** from the sidebar.
2. Click **+ New Project**.
3. Enter your project title and an optional description.
4. Click **Create & Connect GitHub**.

## 3. Connect & Synchronize GitHub Repository
1. Enter your GitHub repository URL (e.g. `https://github.com/psf/requests` or your own repository).
2. Click **Verify** to validate repository metadata (language, default branch, stars).
3. If the repository is private, provide your GitHub Personal Access Token.
4. Click **Connect Repository**.
5. Under **Repository Synchronization**, choose the max commit depth (50, 100, or 200) and click **⚡ Sync Repository Now**.
6. The system automatically extracts commit records, tracks file additions and deletions, detects distinct modules, and calculates code metrics.

## 4. Explore Code Metrics & Historical Bugs
1. **Code Metrics**: Inspect Lines of Code (LOC), Cyclomatic Complexity via Radon, commit frequency, code churn, and modification density.
2. **Historical Bugs**: Click **Mine GitHub Bugs** to collect closed and open defect issues from GitHub, or upload a custom defect CSV file.

## 5. Train Machine Learning Models
1. Navigate to **ML Training**.
2. Select your preferred classifier algorithm or choose **Auto (Evaluate All & Pick Best F1-Score)**.
3. Click **⚡ Train Model Now**.
4. The system engineers feature matrices, trains Random Forest, Gradient Boosting, Decision Tree, and Logistic Regression models, selects the best performer, and displays Accuracy, Precision, Recall, F1-Score, Confusion Matrix, and Feature Importance.

## 6. Generate Bug Predictions
1. Navigate to **Bug Prediction**.
2. Adjust risk thresholds if desired (Default: Low `< 39`, High `>= 70`).
3. Click **⚡ Generate Predictions**.
4. View predicted defect probabilities, risk scores (0–100), risk tiers, and specific risk drivers per module.

## 7. Change Impact Propagation Simulator
1. Navigate to **Impact Propagation**.
2. Select a target module from the dropdown.
3. Click **⚡ Simulate Impact**.
4. View the Change Impact Score, directly affected modules, and cascading ripple effects.

## 8. Prioritized Testing Plan & Live Execution
1. Navigate to **Testing Plan**.
2. Review the recommended test execution sequence (Order 1 to N) prioritized by predicted risk.
3. Update the testing status (`Pending`, `In Progress`, `Completed`).
4. Click **Log Result** on any module to record actual execution outcomes, tester notes, and discovered defects.

## 9. Export Reports
1. Navigate to **Reports**.
2. Click **📑 Download PDF Report** to export a printable audit document with risk tables and testing recommendations.
3. Click **📊 Export CSV Data** for module prediction analytics in spreadsheet format.
