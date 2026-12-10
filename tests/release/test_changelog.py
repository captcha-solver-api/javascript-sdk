"""Offline release-note checks; no npm publishing or API requests."""

import importlib.util
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SCRIPT = Path(__file__).resolve().parents[2] / ".github/scripts/generate_changelog.py"
PREVIOUS = "## [1.0.0] - 2000-01-01\n\n### Added\n\n- Previous release.\n"


class ChangelogTests(unittest.TestCase):
    def setUp(self):
        spec = importlib.util.spec_from_file_location("generate_changelog", SCRIPT)
        self.generator = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.generator)
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        cwd = Path.cwd()
        os.chdir(self.temporary.name)
        self.addCleanup(os.chdir, cwd)
        argv = ["generate_changelog.py", "--tag", "v2.0.0", "--repository", "owner/sdk"]
        patch = mock.patch.object(sys, "argv", argv)
        patch.start()
        self.addCleanup(patch.stop)
        self.subjects = "feat: generated feature\nfix: generated fix"
        patch = mock.patch.object(self.generator, "git", side_effect=self.git)
        patch.start()
        self.addCleanup(patch.stop)

    def git(self, *args):
        if args == ("tag", "--sort=-version:refname"):
            return "v2.0.0\nv1.0.0"
        self.assertEqual(args, ("log", "v1.0.0..v2.0.0", "--format=%s"))
        return self.subjects

    def run_release(self, notes=None):
        initial = "# Changelog\n\nAll notable changes are documented here.\n\n"
        if notes is not None:
            initial += "## [Unreleased]\n\n" + notes + "\n"
        Path("CHANGELOG.md").write_text(initial + PREVIOUS, encoding="utf-8")
        self.generator.main()
        changelog = Path("CHANGELOG.md").read_text(encoding="utf-8")
        release = Path("release-notes.md").read_text(encoding="utf-8")
        self.assertIn(release, changelog)
        self.assertTrue(changelog.endswith(PREVIOUS))
        self.assertEqual(changelog.count("## [2.0.0]"), 1)
        self.assertIn("https://github.com/owner/sdk/compare/v1.0.0...v2.0.0", release)
        return changelog, release

    def test_curated_notes_move_out_of_unreleased(self):
        notes = "### Added\n\n- Reviewed Friendly Captcha feature.\n"
        changelog, release = self.run_release(notes)
        self.assertIn(notes.strip(), release)
        self.assertNotIn("generated feature", release)
        self.assertEqual(changelog.count("Reviewed Friendly Captcha feature."), 1)
        self.assertIn("## [Unreleased]\n\n## [2.0.0]", changelog)

    def test_empty_unreleased_uses_commit_notes(self):
        changelog, release = self.run_release("")
        self.assertIn("- generated feature", release)
        self.assertIn("## [Unreleased]\n\n## [2.0.0]", changelog)

    def test_historical_changelog_without_unreleased_uses_commit_notes(self):
        _, release = self.run_release()
        self.assertIn("- generated feature", release)
        self.assertIn("- generated fix", release)

    def test_reverted_and_changelog_commits_stay_excluded(self):
        self.subjects = (
            'Revert "feat: reverted feature"\nfeat: reverted feature\n'
            'docs: update changelog for v1.0.0\nfeat: retained feature'
        )
        _, release = self.run_release()
        self.assertIn("- retained feature", release)
        self.assertNotIn("reverted feature", release)
        self.assertNotIn("update changelog", release)

    def test_rerun_preserves_notes_date_and_future_unreleased_changes(self):
        released = "## [2.0.0] - 2001-02-03\n\n### Added\n\n- Reviewed feature.\n"
        initial = (
            "# Changelog\n\nAll notable changes are documented here.\n\n"
            "## [Unreleased]\n\n- Future change.\n\n" + released + "\n" + PREVIOUS
        )
        Path("CHANGELOG.md").write_text(initial, encoding="utf-8")
        self.generator.main()
        self.assertEqual(Path("CHANGELOG.md").read_text(encoding="utf-8"), initial)
        self.assertEqual(Path("release-notes.md").read_text(encoding="utf-8"), released)


if __name__ == "__main__":
    unittest.main()
