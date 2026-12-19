"""Unit tests for RoleLens AI backend analyzer & Lambda HTTP router."""

from __future__ import annotations

import json
import os
import sys
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src")))

import handler  # noqa: E402
from analyzer import (  # noqa: E402
    analyze_resume_heuristic,
    evaluate_interview_answer_heuristic,
    extract_skills,
    generate_interview_questions_heuristic,
)

SAMPLE_RESUME = """
Aarav Sharma
aarav.sharma@example.com | +91 98765 43210 | github.com/aaravsharma

Summary
Computer science student building serverless web applications on AWS and React.

Skills
AWS, Lambda, API Gateway, DynamoDB, S3, Python, JavaScript, React, Git, Docker

Projects
Serverless Expense Tracker
- Worked on building a REST API using AWS Lambda, API Gateway, and DynamoDB.
- Deployed static frontend on Amazon S3 cutting hosting cost by 80% for 500+ users.
- Responsible for setting up CloudWatch logs and reducing API latency to 180ms.

Education
B.Tech in Computer Science, 2027
"""


class RoleLensBackendTests(unittest.TestCase):
    def test_extract_skills_detects_aws_stack(self):
        skills = extract_skills(SAMPLE_RESUME)
        for expected in ("AWS", "Lambda", "API Gateway", "DynamoDB", "S3", "Python", "React"):
            self.assertIn(expected, skills)

    def test_analyze_resume_scores_and_identifies_gaps(self):
        report = analyze_resume_heuristic(SAMPLE_RESUME, "Cloud / AWS Engineer")
        self.assertGreaterEqual(report["overallScore"], 60)
        self.assertIn("Lambda", report["matchedSkills"])
        self.assertIn("IAM", report["missingSkills"])
        self.assertGreaterEqual(report["metricsCount"], 2)
        self.assertTrue(report["rewrites"])
        self.assertEqual(report["contacts"]["email"], True)

    def test_generate_and_evaluate_interview(self):
        questions = generate_interview_questions_heuristic("Cloud / AWS Engineer", SAMPLE_RESUME, ["IAM", "Terraform"])
        self.assertEqual(len(questions), 5)
        evaluation = evaluate_interview_answer_heuristic(
            questions[0]["question"],
            "When traffic spiked 3x on our AWS Lambda API, I decided to add DynamoDB indexing and CloudWatch alarms. As a result, p95 latency dropped by 45% to 140ms.",
            "Cloud / AWS Engineer",
            "Lambda",
        )
        self.assertGreaterEqual(evaluation["overallScore"], 65)
        self.assertIn("clarity", evaluation["rubric"])

    def test_lambda_health_and_analyze_routes(self):
        os.environ["ENABLE_BEDROCK"] = "false"
        health_resp = handler.lambda_handler({"requestContext": {"http": {"method": "GET"}}, "rawPath": "/health"})
        self.assertEqual(health_resp["statusCode"], 200)
        health_body = json.loads(health_resp["body"])
        self.assertEqual(health_body["status"], "ok")

        bad_resp = handler.lambda_handler({
            "requestContext": {"http": {"method": "POST"}},
            "rawPath": "/analyze",
            "body": json.dumps({"resumeText": "too short"}),
        })
        self.assertEqual(bad_resp["statusCode"], 400)

        analyze_resp = handler.lambda_handler({
            "requestContext": {"http": {"method": "POST"}},
            "rawPath": "/analyze",
            "headers": {"x-workspace-id": "unit-test"},
            "body": json.dumps({"resumeText": SAMPLE_RESUME, "targetRole": "Cloud / AWS Engineer"}),
        })
        self.assertEqual(analyze_resp["statusCode"], 200)
        body = json.loads(analyze_resp["body"])
        self.assertEqual(body["engine"], "serverless-heuristic")
        self.assertGreater(body["overallScore"], 50)


if __name__ == "__main__":
    unittest.main()
