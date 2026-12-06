"""Sobe a app FastAPI real contra um MongoDB em memoria.

O server.py levanta RuntimeError na importacao se MONGO_URL nao existir, e
cria o AsyncIOMotorClient no nivel do modulo. Por isso as variaveis de
ambiente e o patch do driver tem que vir ANTES do import de server.
"""

import os
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))

os.environ.setdefault("MONGO_URL", "mongodb://memoria-de-teste:27017")
os.environ.setdefault("DB_NAME", "jm_test")

import motor.motor_asyncio as motor_asyncio  # noqa: E402
from mongomock_motor import AsyncMongoMockClient  # noqa: E402

# Troca o driver antes de server.py chamar AsyncIOMotorClient(MONGO_URL).
motor_asyncio.AsyncIOMotorClient = lambda *args, **kwargs: AsyncMongoMockClient()

import pytest  # noqa: E402

import server  # noqa: E402


@pytest.fixture
def api():
    """Cliente HTTP sobre a app, com banco limpo a cada teste."""
    import asyncio
    from contextlib import asynccontextmanager

    import httpx

    server.client = AsyncMongoMockClient()
    server.db = server.client[os.environ["DB_NAME"]]

    @asynccontextmanager
    async def _client():
        transport = httpx.ASGITransport(app=server.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://teste") as c:
            yield c

    def run(coro_fn):
        async def _wrap():
            async with _client() as c:
                return await coro_fn(c)

        return asyncio.run(_wrap())

    return run
