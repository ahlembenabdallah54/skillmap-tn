"""Start the web application: python -m src.api"""

import uvicorn
from dotenv import load_dotenv

from src.machine_learning.config import ROOT


def main():
    load_dotenv(ROOT / ".env")
    print("SKILLMAP TN: open http://localhost:8000 in your browser (Ctrl+C to stop)")
    # Local use only: the server is not reachable from other computers
    uvicorn.run("src.api.app:app", host="127.0.0.1", port=8000, log_level="warning")


if __name__ == "__main__":
    main()
