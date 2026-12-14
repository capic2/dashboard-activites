"""Shared API entry point for Parapente and Karting."""

from __future__ import annotations

from contextlib import AsyncExitStack, asynccontextmanager
from datetime import datetime, timedelta, timezone

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from jose import jwt

import config
import main as parapente
from auth import authenticate_user, get_current_user
from database import SessionLocal
from karting.app.main import app as karting


@asynccontextmanager
async def lifespan(_: FastAPI):
    async with AsyncExitStack() as stack:
        await stack.enter_async_context(parapente.app.router.lifespan_context(parapente.app))
        await stack.enter_async_context(karting.router.lifespan_context(karting))
        yield


app = FastAPI(title="Dashboard Activités API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "service": "dashboard-activites"}


@app.post("/api/auth/login")
async def login(request: Request, response: Response) -> dict[str, str]:
    try:
        payload = await request.json()
        email = str(payload.get("email", payload.get("username", "")))
        password = str(payload.get("password", ""))
    except (ValueError, AttributeError):
        form = await request.form()
        email = str(form.get("username", form.get("email", "")))
        password = str(form.get("password", ""))

    db = SessionLocal()
    try:
        user = authenticate_user(db, email, password)
    finally:
        db.close()
    if user is None:
        raise HTTPException(status_code=401, detail="Identifiants invalides")

    expires = datetime.now(timezone.utc) + timedelta(hours=config.JWT_EXPIRE_HOURS)
    token = jwt.encode(
        {"sub": user.email, "purpose": "access", "exp": expires},
        config.JWT_SECRET,
        algorithm="HS256",
    )
    for cookie_name in ("access_token", "karting_token"):
        response.set_cookie(
            cookie_name,
            token,
            httponly=True,
            secure=request.url.scheme == "https",
            samesite="lax",
            max_age=config.JWT_EXPIRE_HOURS * 60 * 60,
        )
    return {"email": user.email, "access_token": token, "token_type": "bearer"}


@app.post("/api/auth/logout")
def logout(response: Response) -> dict[str, bool]:
    for cookie_name in ("access_token", "karting_token"):
        response.delete_cookie(cookie_name, httponly=True, samesite="lax")
    return {"ok": True}


@app.get("/api/auth/me")
def who_am_i(request: Request) -> dict[str, str | int]:
    db = SessionLocal()
    try:
        user = get_current_user(request, db)
        return {"id": user.id, "email": user.email}
    finally:
        db.close()


app.mount("/api/parapente", parapente.app, name="parapente-api")
app.mount("/api/karting", karting, name="karting-api")
