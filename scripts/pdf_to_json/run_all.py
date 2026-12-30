"""Run the complete Infostaan PDF-to-JSON migration pipeline."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS = [
    "extract_engineering.py",
    "extract_fyjc.py",
    "extract_courses.py",
    "build_data_sources_and_report.py",
]


def main() -> None:
    for script in SCRIPTS:
        path = HERE / script
        print(f"\n=== Running {script} ===")
        subprocess.run([sys.executable, str(path)], check=True)
    print("\n=== Complete! All JSON datasets and validation report regenerated. ===")


if __name__ == "__main__":
    main()
