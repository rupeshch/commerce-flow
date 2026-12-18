import unittest
from unittest.mock import patch

from affected import changed_paths, comparison, select


class AffectedTests(unittest.TestCase):
    def assert_scopes(self, paths, frontend, backend):
        self.assertEqual(select(paths, "frontend-ci"), frontend)
        for workflow in ("backend-ci", "backend-integration"):
            self.assertEqual(select(paths, workflow), backend)

    def test_isolated_apps_and_cross_app_move(self):
        admin = "frontend/apps/admin-portal/src/App.tsx"
        customer = "frontend/apps/customer-storefront/src/App.tsx"
        self.assert_scopes({admin}, "apps/admin-portal", "none")
        self.assert_scopes({customer}, "apps/customer-storefront", "none")
        self.assert_scopes({admin, customer}, "apps", "none")

    def test_shared_frontend_inputs(self):
        for path in ("packages/api-client/src/index.ts", "pnpm-lock.yaml", "vitest.shared.ts"):
            self.assert_scopes({"frontend/" + path}, "all", "none")

    def test_catalog_inputs(self):
        for path in (
            "backend/services/CatalogService/CatalogService.API/Program.cs",
            "backend/Directory.Packages.props", "global.json",
            "infrastructure/docker/postgres/init-catalog.sh",
        ):
            self.assert_scopes({path}, "none", "all")

    def test_mixed_change(self):
        self.assert_scopes({
            "frontend/apps/admin-portal/package.json", "backend/Directory.Build.props",
        }, "apps/admin-portal", "all")

    def test_unrelated_changes(self):
        self.assert_scopes({"docs/requirements.md", "README.md"}, "none", "none")
        self.assert_scopes({"backend/services/OtherService/Program.cs"}, "none", "none")
        self.assert_scopes(set(), "none", "none")

    def test_workflows_validate_themselves(self):
        self.assert_scopes({".github/scripts/affected.py"}, "all", "all")
        self.assert_scopes({".github/workflows/frontend-ci.yml"}, "all", "none")
        paths = {".github/workflows/backend-ci.yml"}
        self.assertEqual(select(paths, "backend-ci"), "all")
        self.assertEqual(select(paths, "backend-integration"), "none")

    def test_pr_uses_merge_base_and_push_uses_previous_tip(self):
        pr = {"base": {"sha": "base"}, "head": {"sha": "head"}}
        self.assertEqual(comparison("pull_request", {"pull_request": pr}), "base...head")
        push = {"before": "old", "after": "new"}
        self.assertEqual(comparison("push", push), "old..new")
        push.update(before="0" * 40, ref="refs/heads/feature/example")
        self.assertEqual(comparison("push", push), "origin/develop...new")

    def test_manual_and_unavailable_history_run_full_checks(self):
        self.assert_scopes(changed_paths(comparison("workflow_dispatch", {})), "all", "all")
        with patch("affected.subprocess.run") as git, patch("builtins.print"):
            git.return_value.returncode = 128
            self.assert_scopes(changed_paths("missing..head"), "all", "all")
