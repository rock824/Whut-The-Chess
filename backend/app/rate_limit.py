"""Rate limits stored in Postgres, so every API replica shares them and restarts keep them."""

import hashlib
import ipaddress
import random
from dataclasses import dataclass

import asyncpg
from fastapi import Request


@dataclass(frozen=True)
class Limit:
    scope: str
    attempts: int
    window_seconds: int


# One address guessing at one player.
LOGIN_PLAYER_ADDRESS = Limit("login-player-address", 5, 600)
# One address trying many players.
LOGIN_ADDRESS = Limit("login-address", 30, 600)
# Any number of addresses guessing at one player.
LOGIN_PLAYER = Limit("login-player", 20, 3600)
REGISTER_ADDRESS = Limit("register-address", 5, 3600)
# Wrong invitation codes from everywhere combined.
REGISTER_GLOBAL = Limit("register-global", 50, 3600)
RESET_ADDRESS = Limit("reset-address", 4, 900)
RESET_PLAYER = Limit("reset-player", 8, 3600)
VERIFY_PLAYER = Limit("verify-player", 5, 3600)


async def create_table(connection: asyncpg.Connection) -> None:
    await connection.execute("""
        CREATE TABLE IF NOT EXISTS rate_limits (
            key CHAR(64) PRIMARY KEY,
            attempts INTEGER NOT NULL,
            expires_at TIMESTAMPTZ NOT NULL
        )
    """)
    await connection.execute("CREATE INDEX IF NOT EXISTS rate_limits_expiry_idx ON rate_limits (expires_at)")


def client_address(request: Request) -> str:
    """Return the caller's address, treating an IPv6 /64 as one caller.

    One home or server usually controls a whole /64, so limiting single IPv6
    addresses would let a caller switch addresses for free.
    """
    forwarded = request.headers.get("cf-connecting-ip") or request.headers.get("x-forwarded-for", "")
    raw = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
    try:
        address = ipaddress.ip_address(raw)
    except ValueError:
        return raw
    if address.version == 6:
        if address.ipv4_mapped:
            return str(address.ipv4_mapped)
        return str(ipaddress.ip_network((int(address), 64), strict=False))
    return str(address)


def _key(limit: Limit, identity: str) -> str:
    return hashlib.sha256(f"{limit.scope}:{identity}".encode("utf-8")).hexdigest()


async def consume(pool: asyncpg.Pool, limit: Limit, identity: str) -> bool:
    """Record an attempt and return whether it is allowed.

    Attempts are counted before the guess is checked, in one statement, so
    parallel requests cannot slip past the limit.
    """
    attempts = await pool.fetchval(
        """INSERT INTO rate_limits (key, attempts, expires_at)
           VALUES ($1, 1, NOW() + ($2 * INTERVAL '1 second'))
           ON CONFLICT (key) DO UPDATE SET
               attempts = CASE WHEN rate_limits.expires_at <= NOW() THEN 1
                               ELSE LEAST(rate_limits.attempts, $3) + 1 END,
               expires_at = CASE WHEN rate_limits.expires_at <= NOW() THEN EXCLUDED.expires_at
                                 ELSE rate_limits.expires_at END
           RETURNING attempts""",
        _key(limit, identity), limit.window_seconds, limit.attempts,
    )
    if random.random() < 0.01:
        await pool.execute("DELETE FROM rate_limits WHERE expires_at <= NOW()")
    return attempts <= limit.attempts


async def refund(pool: asyncpg.Pool, limit: Limit, identity: str) -> None:
    """Give back one attempt that turned out to be legitimate."""
    await pool.execute(
        "UPDATE rate_limits SET attempts = GREATEST(attempts - 1, 0) WHERE key = $1",
        _key(limit, identity),
    )


async def clear(pool: asyncpg.Pool, limit: Limit, identity: str) -> None:
    await pool.execute("DELETE FROM rate_limits WHERE key = $1", _key(limit, identity))
