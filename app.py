import os
import threading
import webbrowser

from flask import Flask, render_template, request

from structure import build_tree_lines

app = Flask(__name__)


def normalize_folder_path(value):
    normalized = value.strip()
    if len(normalized) >= 2 and normalized[0] in {'"', "'"} and normalized[0] == normalized[-1]:
        normalized = normalized[1:-1].strip()
    return normalized


@app.route("/", methods=["GET", "POST"])
def index():
    root_path = normalize_folder_path(request.form.get("path") or os.getcwd())
    depth_value = request.form.get("depth") or "3"

    error = None
    tree_lines = []

    try:
        depth = max(1, min(int(depth_value), 8))
    except ValueError:
        depth = 3

    if not os.path.isdir(root_path):
        error = f"'{root_path}' is not a valid folder."
    else:
        tree_lines = build_tree_lines(root_path, max_depth=depth)

    return render_template(
        "index.html",
        path=root_path,
        depth=depth,
        tree_lines=tree_lines,
        error=error,
    )


if __name__ == "__main__":
    url = "http://127.0.0.1:5000"
    print(f"Folder Structure Studio is starting at {url}")
    threading.Timer(1, lambda: webbrowser.open(url)).start()
    app.run(debug=False, host="127.0.0.1", port=5000)
