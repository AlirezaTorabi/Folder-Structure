# Folder Structure Studio

A local folder-structure visualizer with a Python CLI and an Electron desktop app built with React and Vite.

## Ignored folders:
- Python: .venv, __pycache__, .pytest_cache
- JS/Node: node_modules, .next, build, dist
- IDE/Git: .git, .vscode, .idea, backups

## CLI usage:
- Linux/macOS: `./structure` or `./structure 2`
- Windows: `python structure.py 2` or double-click `structure.bat`

## Desktop app usage:
- Open a terminal in `desktop-app`
- Install dependencies: `npm install`
- Start the desktop app: `npm run dev`
- Build the Windows installer: `npm run build`

The desktop app accepts quoted or unquoted folder paths and also has a native folder picker. Its tree view is powered by the Kibo UI tree component.

## Legacy web app:
The Flask web preview can still be started with `python app.py` after installing `requirements.txt`.
