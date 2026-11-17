import io
import os
import re
import tempfile
import unittest
from contextlib import redirect_stdout

from app import app
import structure


class StructureCliTests(unittest.TestCase):
    def test_main_function_exists(self):
        self.assertTrue(hasattr(structure, "main"), "main() should exist for the console entry point")

    def test_cli_runs_against_current_directory(self):
        original = os.getcwd()
        stream = io.StringIO()
        try:
            os.chdir(os.path.dirname(__file__))
            with redirect_stdout(stream):
                structure.main([])
        finally:
            os.chdir(original)

        output = stream.getvalue().upper()
        self.assertIn("ARCHITECTURE", output)

    def test_build_tree_lines_respects_depth_and_exclusions(self):
        with tempfile.TemporaryDirectory() as root_path:
            os.makedirs(os.path.join(root_path, "alpha"))
            os.makedirs(os.path.join(root_path, ".git"))
            with open(os.path.join(root_path, "alpha", "nested.txt"), "w", encoding="utf-8"):
                pass
            with open(os.path.join(root_path, "root.txt"), "w", encoding="utf-8"):
                pass
            with open(os.path.join(root_path, "ignored.pyc"), "w", encoding="utf-8"):
                pass

            lines = structure.build_tree_lines(root_path, max_depth=3)
            shallow_lines = structure.build_tree_lines(root_path, max_depth=1)

        self.assertEqual(
            lines,
            ["├── alpha/", "│   └── nested.txt", "└── root.txt"],
        )
        self.assertEqual(shallow_lines, ["└── alpha/"])

    def test_main_rejects_non_positive_depth(self):
        with self.assertRaises(SystemExit):
            structure.main(["0"])

    def test_render_tree_matches_line_builder(self):
        with tempfile.TemporaryDirectory() as root_path:
            with open(os.path.join(root_path, "example.txt"), "w", encoding="utf-8"):
                pass
            expected = structure.build_tree_lines(root_path, max_depth=2)
            stream = io.StringIO()
            with redirect_stdout(stream):
                structure.render_tree(root_path, max_depth=2)

        output = re.sub(r"\033\[[0-9;]*m", "", stream.getvalue()).splitlines()
        self.assertEqual(output, expected)

    def test_web_app_accepts_quoted_folder_path(self):
        target_path = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
        response = app.test_client().post(
            "/",
            data={"path": f'"{target_path}"', "depth": "2"},
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn(target_path, response.get_data(as_text=True))


if __name__ == "__main__":
    unittest.main()
