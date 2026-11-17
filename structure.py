#!/usr/bin/env python3
import os
import sys

EXCLUDED_DIRS = {
    ".git", ".venv", "venv", "__pycache__", "node_modules", ".next",
    ".pytest_cache", "build", "dist", ".turbo", ".idea", ".vscode",
    "coverage", "backups"
}
EXCLUDED_FILES = {".DS_Store", "Thumbs.db", ".pyc", ".pyo", ".tsbuildinfo"}

CLR_DIR = "\033[38;5;51m"
CLR_FILE = "\033[38;5;250m"
CLR_TREE = "\033[38;5;60m"
CLR_HEAD = "\033[1;38;5;48m"
RESET = "\033[0m"

if os.name == "nt":
    try:
        import ctypes
        kernel32 = ctypes.windll.kernel32
        kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
    except Exception:
        CLR_DIR = CLR_FILE = CLR_TREE = CLR_HEAD = RESET = ""


def _is_excluded(name: str) -> bool:
    if name in EXCLUDED_DIRS:
        return True
    return any(name.endswith(ext) for ext in EXCLUDED_FILES)


def _walk_tree(root_path, max_depth, current_depth=0, prefix=""):
    if current_depth >= max_depth:
        return

    try:
        with os.scandir(root_path) as directory:
            entries = sorted(directory, key=lambda entry: entry.name.casefold())
    except OSError:
        return

    visible_entries = []
    for entry in entries:
        if _is_excluded(entry.name):
            continue
        try:
            is_directory = entry.is_dir()
        except OSError:
            continue
        if not is_directory and current_depth >= max_depth - 1:
            continue
        visible_entries.append((entry, is_directory))

    for index, (entry, is_directory) in enumerate(visible_entries):
        is_last = index == len(visible_entries) - 1
        connector = "└── " if is_last else "├── "
        child_prefix = "    " if is_last else "│   "
        yield prefix, connector, entry.name, is_directory

        if is_directory:
            yield from _walk_tree(
                entry.path,
                max_depth,
                current_depth + 1,
                prefix + child_prefix,
            )


def build_tree_lines(root_path, max_depth=5):
    if not isinstance(max_depth, int) or isinstance(max_depth, bool) or max_depth < 1:
        raise ValueError("max_depth must be a positive integer")

    return [
        f"{prefix}{connector}{name}{'/' if is_directory else ''}"
        for prefix, connector, name, is_directory in _walk_tree(root_path, max_depth)
    ]


def render_tree(root_path, max_depth=5, current_depth=0, prefix=""):
    if not isinstance(max_depth, int) or isinstance(max_depth, bool) or max_depth < 1:
        raise ValueError("max_depth must be a positive integer")

    for line_prefix, connector, name, is_directory in _walk_tree(
        root_path,
        max_depth,
        current_depth,
        prefix,
    ):
        color = CLR_DIR if is_directory else CLR_FILE
        suffix = "/" if is_directory else ""
        print(f"{line_prefix}{CLR_TREE}{connector}{color}{name}{suffix}{RESET}")


def main(argv=None):
    args = sys.argv[1:] if argv is None else list(argv)
    depth = 5
    target_dir = os.getcwd()

    if len(args) == 1:
        arg = args[0].strip()
        if arg.lstrip("+-").isdigit():
            depth = int(arg)
        else:
            target_dir = os.path.abspath(os.path.expanduser(arg))
    elif len(args) == 2:
        target_dir = os.path.abspath(os.path.expanduser(args[0].strip()))
        try:
            depth = int(args[1])
        except ValueError as error:
            raise SystemExit("Depth must be a positive integer.") from error
    elif len(args) > 2:
        raise SystemExit("Usage: structure.py [folder] [depth]")

    if depth < 1:
        raise SystemExit("Depth must be a positive integer.")
    if not os.path.isdir(target_dir):
        raise SystemExit(f"Not a valid folder: {target_dir}")

    folder_name = os.path.basename(target_dir) or target_dir
    print(f"\n{CLR_HEAD}📁 {folder_name.upper()} ARCHITECTURE (depth={depth}){RESET}")
    print(f"{CLR_TREE}───────────────────────────────────────────────────────{RESET}")
    render_tree(target_dir, max_depth=depth)
    print(f"{CLR_TREE}───────────────────────────────────────────────────────{RESET}")


if __name__ == "__main__":
    main()
