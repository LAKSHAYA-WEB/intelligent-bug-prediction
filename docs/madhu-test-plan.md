# PredictiveBug – Test Plan

## 1. Objective

To verify the correctness and reliability of the backend authentication, project management, GitHub integration, and machine learning features through systematic testing.

## 2. Scope

### In Scope
- User registration and login
- Authentication and profile validation
- Project creation, retrieval, update, and deletion
- GitHub repository URL validation and connection
- Commit synchronization
- Machine learning feature extraction
- Model training and prediction
- Handling insufficient training data

### Out of Scope
- Frontend UI testing
- Production database changes
- Changes to application business logic

## 3. Testing Approach

- Use Pytest for automated testing.
- Use FastAPI's test client to send API requests.
- Use test fixtures and mock external services where appropriate.
- Verify successful requests, invalid inputs, and error handling.
- Run the full test suite after adding tests.

## 4. Test Categories

| Category | Planned Coverage |
|---|---|
| Authentication | Registration, login, invalid credentials, input validation, profile access |
| Project Management | Create, retrieve, update, and delete projects |
| GitHub Integration | Repository URL validation, connection behavior, commit synchronization |
| Machine Learning | Feature extraction, training, prediction, insufficient data handling |

## 5. Test Environment

- Python 3.11
- Pytest
- FastAPI TestClient
- Local virtual environment
- Mocked external services where required

## 6. Completion Criteria

- Tests execute successfully or failures are documented.
- Expected and actual results are recorded.
- The full backend test suite is run.
- Test documentation is saved in the `docs` folder.
