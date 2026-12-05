"""Entrypoint da API na Vercel.

A aplicacao FastAPI vive em backend/server.py. Este modulo so a expoe no
caminho que o runtime Python da Vercel espera (api/index.py -> variavel `app`).
O vercel.json inclui backend/** no bundle da funcao via includeFiles.
"""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "backend"))

from server import app  # noqa: E402,F401
