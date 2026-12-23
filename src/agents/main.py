"""
Run the agent from a terminal, at the root of the repository:

    python -m src.agents.main "I want to become a Data Scientist" --skills Python SQL
"""

import argparse
import sys

from dotenv import load_dotenv

from src.agents.graph import run_analysis
from src.agents.tools import NoJobDataError
from src.machine_learning.classifier import ModelNotFoundError
from src.machine_learning.config import ROOT


def main():
    parser = argparse.ArgumentParser(description="SKILLMAP TN career advisor")
    parser.add_argument("query", nargs="?", default="I want to become a Data Scientist")
    parser.add_argument("--skills", nargs="*", default=["Python"], help="skills you already have")
    parser.add_argument("--hours", type=int, default=8, help="study hours per week")
    args = parser.parse_args()
    if args.hours <= 0:
        parser.error("--hours must be positive")

    load_dotenv(ROOT / ".env")

    # Accented skill names must not crash on a Windows terminal
    sys.stdout.reconfigure(encoding="utf-8")

    try:
        result = run_analysis(args.skills, user_query=args.query, hours_per_week=args.hours)
    except ModelNotFoundError:
        sys.exit("The classifier is not trained yet. Run:\n"
                 "python -m src.machine_learning.train --model linear_svm --with-test")
    except NoJobDataError as error:
        sys.exit(str(error))

    print(result["final_response"])


if __name__ == "__main__":
    main()
