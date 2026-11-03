import io

def test_complete_ml_and_testing_pipeline(client, auth_headers):
    # 1. Create Project
    p_res = client.post("/api/projects", headers=auth_headers, json={
        "name": "Integration Pipeline Project",
        "description": "Full end-to-end integration test"
    })
    assert p_res.status_code == 201
    project_id = p_res.json()["id"]

    # 2. GitHub URL Validation
    v_res = client.post("/api/github/validate", headers=auth_headers, json={
        "github_url": "https://invalid-url"
    })
    assert v_res.status_code == 200
    assert v_res.json()["valid"] is False

    # 3. Upload CSV historical bugs
    csv_content = """title,description,labels,state,module
Database timeout exception,Thread deadlocks under heavy load,bug,closed,src/database.py
NullPointer in auth middleware,Token parser crashes on malformed jwt,bug,closed,src/auth.py
Memory leak in parser,Regex memory consumption grows indefinitely,defect,closed,src/parser.py
"""
    files = {"file": ("bugs.csv", io.BytesIO(csv_content.encode("utf-8")), "text/csv")}
    bug_upload_res = client.post(f"/api/bugs/upload/{project_id}", headers=auth_headers, files=files)
    assert bug_upload_res.status_code == 200
    assert bug_upload_res.json()["imported_count"] == 3

    # List bugs
    bugs_res = client.get(f"/api/bugs/{project_id}", headers=auth_headers)
    assert bugs_res.status_code == 200
    assert len(bugs_res.json()) == 3

    # 4. Extract features
    feat_res = client.post(f"/api/features/{project_id}/extract", headers=auth_headers)
    assert feat_res.status_code == 200

    # 5. ML Model Training
    train_res = client.post(f"/api/ml/train/{project_id}", headers=auth_headers, json={"algorithm": "auto"})
    assert train_res.status_code == 200
    train_data = train_res.json()
    assert "best_model" in train_data
    assert "metrics" in train_data
    assert "accuracy" in train_data["metrics"]

    # Model performance retrieval
    perf_res = client.get(f"/api/predictions/{project_id}/model-performance", headers=auth_headers)
    assert perf_res.status_code == 200
    assert perf_res.json()["has_model"] is True

    # 6. Bug Prediction Generation
    pred_gen_res = client.post(f"/api/predictions/{project_id}", headers=auth_headers, json={
        "low_threshold": 39.0,
        "high_threshold": 70.0
    })
    assert pred_gen_res.status_code == 200

    # Retrieve Predictions
    preds_res = client.get(f"/api/predictions/{project_id}", headers=auth_headers)
    assert preds_res.status_code == 200
    preds = preds_res.json()
    for pred in preds:
        assert 0.0 <= pred["defect_probability"] <= 1.0
        assert 0.0 <= pred["risk_score"] <= 100.0
        assert pred["risk_category"] in ["LOW", "MEDIUM", "HIGH"]
        assert pred["explanation"] is not None

    # 7. Impact Propagation
    impact_res = client.post(f"/api/impact/analyze/{project_id}", headers=auth_headers, json={})
    assert impact_res.status_code == 200
    impact_data = impact_res.json()
    assert "impact_score" in impact_data
    assert "directly_affected" in impact_data
    assert "indirectly_affected" in impact_data

    # Dependency graph
    dep_res = client.get(f"/api/impact/dependencies/{project_id}", headers=auth_headers)
    assert dep_res.status_code == 200
    assert "nodes" in dep_res.json()
    assert "edges" in dep_res.json()

    # 8. Intelligent Testing Priorities
    rec_res = client.get(f"/api/testing/recommendations/{project_id}", headers=auth_headers)
    assert rec_res.status_code == 200
    recs = rec_res.json()
    if recs:
        rec_id = recs[0]["id"]
        # Update recommendation status
        st_res = client.put(f"/api/testing/recommendations/{rec_id}/status", headers=auth_headers, json={"status": "in_progress"})
        assert st_res.status_code == 200
        assert st_res.json()["status"] == "in_progress"

        # Record test execution result
        res_log = client.post("/api/testing/results", headers=auth_headers, json={
            "recommendation_id": rec_id,
            "tester_name": "QA Specialist",
            "result_status": "passed",
            "defects_found": 0,
            "notes": "Verified without regression."
        })
        assert res_log.status_code == 200

    # 9. Dashboard APIs
    dash_res = client.get(f"/api/dashboard/{project_id}", headers=auth_headers)
    assert dash_res.status_code == 200
    dash_data = dash_res.json()
    assert "stats" in dash_data
    assert "risk_distribution" in dash_data

    overview_res = client.get("/api/dashboard/overview", headers=auth_headers)
    assert overview_res.status_code == 200
    assert overview_res.json()["total_projects"] >= 1

    # 10. Reports Generation
    rep_res = client.get(f"/api/reports/{project_id}", headers=auth_headers)
    assert rep_res.status_code == 200
    assert "metrics_summary" in rep_res.json()

    # CSV Export
    csv_res = client.get(f"/api/reports/{project_id}/csv", headers=auth_headers)
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res.headers["content-type"]
    assert b"Risk Category" in csv_res.content

    # PDF Export
    pdf_res = client.get(f"/api/reports/{project_id}/pdf", headers=auth_headers)
    assert pdf_res.status_code == 200
    assert "application/pdf" in pdf_res.headers["content-type"]
    assert pdf_res.content.startswith(b"%PDF")
def test_generate_predictions_for_nonexistent_project_returns_404(client, auth_headers):
    res = client.post(
        "/api/predictions/999999",
        headers=auth_headers,
        json={}
    )

    assert res.status_code == 404
    assert res.json()["detail"] == "Project not found."