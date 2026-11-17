from setuptools import setup

setup(
    name="folder-structure",
    version="1.0.0",
    description="Lightweight folder-structure visualizer and web dashboard",
    py_modules=["structure"],
    entry_points={
        "console_scripts": [
            "structure=structure:main",
            "folder-structure=structure:main",
        ],
    },
)