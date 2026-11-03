# PredictiveBug – Test Report

## 1. Overview

This report documents the backend testing performed for the Intelligent Bug Prediction project. The tests verify authentication behavior and the existing backend test suite.

## 2. Testing Environment

- **Operating System:** Windows
- **Python:** 3.11.9
- **Testing Framework:** Pytest
- **API Framework:** FastAPI
- **Test Client:** Starlette TestClient
- **Project Branch:** `feature/madhu-testing-docs`

## 3. Authentication Test Cases

| Test Case | Description | Expected Result | Actual Result | Status |
|---|---|---|---|---|
| AUTH-01 | Register a new user | Registration succeeds and returns an access token | Registration succeeded | PASS |
| AUTH-02 | Register with duplicate email | Request is rejected with status 400 | Request rejected with status 400 | PASS |
| AUTH-03 | Login with incorrect password | Request is rejected with status 401 | Request rejected with status 401 | PASS |
| AUTH-04 | Get current user profile | User details are returned | User details returned | PASS |
| AUTH-05 | Update user profile | Profile update succeeds | Profile update succeeded | PASS |
| AUTH-06 | Register with invalid email | Request is rejected with validation error | Test passed | PASS |
| AUTH-07 | Get profile without token | Request is rejected as unauthorized | Test passed | PASS |
| AUTH-08 | Login with unknown email | Request is rejected with status 401 | Test passed | PASS |

## 4. Test Execution Summary

| Test Run | Result |
|---|---|
| Authentication tests | 5 passed |
| Additional authentication validation tests | 3 passed |
| Full backend test suite | 15 passed |
| Warnings during full suite | 12 |

## 5. Notes

- All 15 tests in the full backend test suite passed.
- The test run reported 12 dependency and deprecation warnings.
- The bcrypt compatibility issue was resolved in the local virtual environment by installing `bcrypt==4.0.1`.
- No application logic was modified as part of resolving the local test environment issue.

## 6. Conclusion

The current backend test suite completed successfully. Authentication tests and the full set of collected backend tests passed in the local Windows development environment.
