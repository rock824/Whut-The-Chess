"""API tests. They need an empty Postgres database in TEST_DATABASE_URL and wipe its data."""

import asyncio
import os
import re
from concurrent.futures import ThreadPoolExecutor

import asyncpg
import pytest

DATABASE_URL = os.environ["TEST_DATABASE_URL"]
if "test" not in DATABASE_URL.rsplit("/", 1)[-1]:
    raise RuntimeError("TEST_DATABASE_URL must name a database with 'test' in it, because these tests delete data")
INVITE = "test-invite-code"
os.environ.update(DATABASE_URL=DATABASE_URL, SESSION_SECRET="s" * 48, REGISTRATION_CODE=INVITE)

from fastapi.testclient import TestClient  # noqa: E402

from app import main  # noqa: E402

PIN = "123456"
WRONG = "000000"


def sql(statement):
    async def run():
        connection = await asyncpg.connect(DATABASE_URL)
        try:
            return await connection.fetch(statement)
        finally:
            await connection.close()
    return asyncio.run(run())


def new_client():
    return TestClient(main.app, base_url="https://testserver")


@pytest.fixture
def client():
    with new_client() as test_client:
        sql("TRUNCATE players, player_progress, account_tokens, rate_limits")
        yield test_client


@pytest.fixture
def outbox(monkeypatch):
    sent = []
    for name in ("SMTP_HOST", "SMTP_USERNAME", "SMTP_PASSWORD", "SMTP_FROM"):
        monkeypatch.setattr(main, name, "configured")
    monkeypatch.setattr(main, "send_email", lambda to, subject, text, html: sent.append((to, text)))
    return sent


def register(client, username="Knight", code=INVITE, ip="198.51.100.1"):
    return client.post("/auth/register", json={"username": username, "pin": PIN, "inviteCode": code},
                       headers={"CF-Connecting-IP": ip})


def login(client, pin=PIN, username="Knight", ip="203.0.113.1"):
    return client.post("/auth/login", json={"username": username, "pin": pin}, headers={"CF-Connecting-IP": ip})


def save_email(client, email):
    return client.put("/api/profile", json={"displayName": "K", "email": email})


def test_register_login_and_progress(client):
    assert register(client).status_code == 201
    assert client.put("/api/progress", json={"xp": 50}).status_code == 200
    client.cookies.clear()
    assert client.get("/api/me").status_code == 401
    assert login(client).json()["progress"]["xp"] == 50


def test_revision_conflict_and_explicit_retry(client):
    assert register(client).status_code == 201
    def save(xp):
        return client.put("/api/progress", json={"xp": xp, "baseUpdatedAt": None})

    with ThreadPoolExecutor(2) as workers:
        replies = list(workers.map(save, [10, 20]))
    assert sorted(r.status_code for r in replies) == [200, 409]
    winner = next(r.json()["progress"] for r in replies if r.status_code == 200)
    assert "baseUpdatedAt" not in winner
    assert all(r.json()["progress"] == winner for r in replies)
    assert client.get("/api/progress").json()["progress"] == winner
    retry = client.put("/api/progress", json={"xp": 30, "baseUpdatedAt": winner["updatedAt"]})
    assert retry.status_code == 200
    assert save(40).status_code == 409
    assert client.get("/api/me").json()["progress"]["xp"] == 30


def test_health_and_private_errors(client, monkeypatch):
    assert client.get("/health").json() == {"status": "ok"}
    invalid = client.post("/auth/login", json={"username": "Test", "pin": "private-invalid-pin"})
    assert invalid.status_code == 422
    assert "private-invalid-pin" not in invalid.text
    assert invalid.headers["cache-control"] == "no-store"
    assert register(client).headers["cache-control"] == "no-store"
    assert client.get("/api/me").headers["cache-control"] == "no-store"

    async def unavailable(*args):
        raise OSError("private connection information")

    monkeypatch.setattr(asyncpg.Pool, "fetchval", unavailable)
    response = client.get("/health")
    assert response.status_code == 503
    assert "private connection" not in response.text


def test_one_address_is_limited(client):
    register(client)
    assert [login(client, WRONG).status_code for _ in range(6)] == [401] * 5 + [429]
    assert login(client).status_code == 429
    assert login(client, ip="203.0.113.2").status_code == 200


def test_changing_address_does_not_avoid_player_limit(client):
    register(client)
    codes = [login(client, WRONG, ip=f"203.0.113.{n}").status_code for n in range(25)]
    assert codes == [401] * 20 + [429] * 5
    assert login(client, ip="203.0.113.200").status_code == 429


def test_changing_username_case_does_not_avoid_player_limit(client):
    register(client)
    names = ["knight", "KNIGHT"]
    codes = [login(client, WRONG, names[n % 2], f"203.0.113.{n}").status_code for n in range(21)]
    assert codes[-1] == 429


def test_one_address_trying_many_players_is_limited(client):
    codes = [login(client, WRONG, f"player{n}").status_code for n in range(31)]
    assert codes == [401] * 30 + [429]


def test_ipv6_addresses_in_one_network_share_a_limit(client):
    register(client)
    codes = [login(client, WRONG, ip=f"2001:db8:1:2::{n:x}").status_code for n in range(1, 7)]
    assert codes == [401] * 5 + [429]


def test_parallel_guesses_cannot_pass_the_limit(client):
    register(client)
    with ThreadPoolExecutor(12) as workers:
        codes = list(workers.map(lambda _: login(client, WRONG).status_code, range(12)))
    assert codes.count(401) == 5


def test_limits_survive_restart(client):
    register(client)
    for _ in range(5):
        login(client, WRONG)
    with new_client() as restarted:
        assert login(restarted).status_code == 429


def test_limit_expires(client):
    register(client)
    for _ in range(6):
        login(client, WRONG)
    sql("UPDATE rate_limits SET expires_at = NOW() - INTERVAL '1 second'")
    assert login(client).status_code == 200


def test_successful_login_resets_count(client):
    register(client)
    for _ in range(3):
        assert [login(client, WRONG).status_code for _ in range(4)] == [401] * 4
        assert login(client).status_code == 200


def test_invite_code_guessing_is_limited(client):
    assert [register(client, code="wrong-code").status_code for _ in range(6)] == [403] * 5 + [429]
    assert register(client).status_code == 429
    assert register(client, ip="198.51.100.2").status_code == 201


def test_invite_code_guessing_is_limited_across_addresses(client):
    codes = [register(client, code="wrong-code", ip=f"198.51.100.{n}").status_code for n in range(51)]
    assert codes == [403] * 50 + [429]


def test_valid_sign_ups_do_not_use_the_limit(client):
    assert [register(client, f"player{n}").status_code for n in range(8)] == [201] * 8


def test_non_ascii_invite_code_is_rejected_cleanly(client):
    assert register(client, code="s\u00e9same").status_code == 403


def test_profile_can_be_saved_and_cleared(client):
    register(client)
    assert save_email(client, "k@example.com").json()["player"]["email"] == "k@example.com"
    assert save_email(client, None).json()["player"]["email"] is None


def test_verification_emails_are_limited(client, outbox):
    register(client)
    replies = [save_email(client, f"k{n}@example.com") for n in range(7)]
    assert all(reply.status_code == 200 for reply in replies)
    assert len(outbox) == 5
    assert replies[-1].json()["player"]["email"] == "k6@example.com"
    assert "wait an hour" in replies[-1].json()["message"]
    assert client.post("/api/profile/send-verification").status_code == 429
    assert len(outbox) == 5


def test_reset_emails_are_limited_and_reset_unlocks_player(client, outbox):
    register(client)
    save_email(client, "k@example.com")
    token = re.search(r"#verify-email=(\S+)", outbox[-1][1]).group(1)
    assert client.post("/auth/verify-email", json={"token": token}).status_code == 200
    outbox.clear()
    for n in range(20):
        login(client, WRONG, ip=f"203.0.113.{n}")
    assert login(client, ip="203.0.113.99").status_code == 429

    for n in range(10):
        reply = client.post("/auth/request-pin-reset", json={"username": "Knight", "email": "k@example.com"},
                            headers={"CF-Connecting-IP": f"192.0.2.{n}"})
        assert reply.status_code == 202
    assert len(outbox) == 8
    token = re.search(r"#reset-pin=(\S+)", outbox[-1][1]).group(1)
    assert client.post("/auth/reset-pin", json={"token": token, "pin": "654321"}).status_code == 200
    assert client.get("/api/me").status_code == 401
    assert login(client, "654321", ip="203.0.113.99").status_code == 200


@pytest.mark.parametrize("path", ["/docs", "/redoc", "/openapi.json"])
def test_api_docs_are_off(client, path):
    assert client.get(path).status_code == 404


def test_stored_limits_do_not_reveal_names_or_addresses(client):
    login(client, WRONG)
    assert all(re.fullmatch(r"[0-9a-f]{64}", row["key"]) for row in sql("SELECT key FROM rate_limits"))
