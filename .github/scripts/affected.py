"""Select CI work from Git history without suppressing required GitHub checks."""

import json
import os
import subprocess
from pathlib import Path


def comparison(event, payload):
    if event == "pull_request":
        pr = payload["pull_request"]
        return f"{pr['base']['sha']}...{pr['head']['sha']}"
    if event == "push" and not payload.get("deleted"):
        if payload["before"] != "0" * 40:
            return f"{payload['before']}..{payload['after']}"
        if payload["ref"].startswith(("refs/heads/feature/", "refs/heads/release/")):
            return f"origin/develop...{payload['after']}"
    # Manual runs and new long-lived branches validate everything.
    return None


def changed_paths(revisions):
    if not revisions:
        return None
    # Treat a move as removal plus addition so both projects are checked.
    diff = subprocess.run(
        ["git", "diff", "--name-only", "-z", "--no-renames", revisions, "--"],
        stdout=subprocess.PIPE,
    )
    if diff.returncode:
        print("::warning::Git comparison unavailable. Running full checks.")
        return None
    return set(os.fsdecode(diff.stdout).split("\0")) - {""}


def select(paths, workflow):
    if paths is None or paths.intersection({
        ".editorconfig", ".gitattributes", ".github/scripts/affected.py",
        ".github/scripts/test_affected.py", f".github/workflows/{workflow}.yml",
    }):
        return "all"

    if workflow != "frontend-ci":
        catalog = any(path.startswith((
            "backend/services/CatalogService/", "backend/shared/", "backend/Directory.",
            "backend/services/Directory.", "Directory.",
        )) or path.lower() in {
            "global.json", "nuget.config", "backend/nuget.config",
            "backend/global.json", "infrastructure/docker/postgres/init-catalog.sh",
        } for path in paths)
        return "all" if catalog else "none"

    apps = set()
    for path in paths:
        if not path.startswith("frontend/"):
            continue
        if path.startswith("frontend/apps/admin-portal/"):
            apps.add("apps/admin-portal")
        elif path.startswith("frontend/apps/customer-storefront/"):
            apps.add("apps/customer-storefront")
        else:
            # Both apps consume api-client and the workspace toolchain/lockfile.
            return "all"
    return "apps" if len(apps) > 1 else next(iter(apps), "none")


if __name__ == "__main__":
    event = os.environ["GITHUB_EVENT_NAME"]
    payload = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    workflow = Path(os.environ["GITHUB_WORKFLOW_REF"].split("@", 1)[0]).stem
    scope = select(changed_paths(comparison(event, payload)), workflow)
    print(f"{workflow} affected scope: {scope}")
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print(f"scope={scope}", file=output)
