import os
import threading
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes_auth import router as auth_router
from app.api.routes_control import router as control_router
from app.api.routes_dashboard import router as dashboard_router
from app.api.routes_health import router as health_router
from app.api.routes_push import router as push_router
from app.auth import SessionAuthMiddleware
from app.config import get_settings
from app.db import init_db
from app.logging_setup import configure_logging
from app.security_headers import SecurityHeadersMiddleware
from app.services.scheduler import prime_portfolio_snapshots, start_scheduler, stop_scheduler
from app.session_secret import get_session_secret, init_session_secret

configure_logging()

FRONTEND_DIST = os.path.join(os.path.dirname(__file__), "..", "static")


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    init_session_secret()
    # Alpaca: nałóż runtime-owe klucze z panelu (jeśli ustawione) NA START, żeby
    # po restarcie dalej używać konta podłączonego z „Podłącz konto Alpaca",
    # zamiast wracać do (starych) kluczy z env.
    try:
        from app.db import SessionLocal
        from app.services.broker_credentials import apply_override

        _cred_db = SessionLocal()
        try:
            apply_override(_cred_db, get_settings())
        finally:
            _cred_db.close()
    except Exception:  # pragma: no cover - brak override nie może blokować startu
        pass
    # PUSH (Web Push): zapewnij klucze VAPID bez ręcznego .env — wygeneruj raz i
    # trzymaj w bazie, wstrzyknij do ustawień. Dzięki temu „Włącz powiadomienia" w
    # STER działa od razu po wdrożeniu (env, jeśli ustawione, ma pierwszeństwo).
    try:
        from app.db import SessionLocal
        from app.services import push_notifier

        _vapid_db = SessionLocal()
        try:
            push_notifier.ensure_vapid_keys(_vapid_db, get_settings())
        finally:
            _vapid_db.close()
    except Exception:  # pragma: no cover - push nie może blokować startu
        pass
    # KRAKEN: jednorazowy czysty start przy migracji z Alpaca (kasuje trupy z ery
    # Alpaca, zdejmuje fałszywy HALT -100%, epoka=teraz, krypto zostaje aktywne).
    # Idempotentny (znacznik kraken_slate_reset_at), więc bezpieczny na każdy restart.
    try:
        from app.db import SessionLocal
        from app.services.history_reset import kraken_clean_slate, kraken_full_cutover

        _slate_db = SessionLocal()
        try:
            kraken_clean_slate(_slate_db)
            # PEŁNE PRZEPIĘCIE NA KRAKEN: wytnij erę Alpaca/extended (snapshoty/decyzje/
            # transakcje), re-baza ryzyka, zdejmij widmowy halt. Krypto + lekcje zostają.
            kraken_full_cutover(_slate_db)
        finally:
            _slate_db.close()
    except Exception:  # pragma: no cover - migracja nie może blokować startu
        pass
    # OPUS KONTROLER (P1): env-seed włączenia (raz, dopóki właściciel nie przełączy).
    try:
        from app.db import SessionLocal
        from app.services.opus_controller import seed_enabled_from_env

        _seed_db = SessionLocal()
        try:
            seed_enabled_from_env(_seed_db, get_settings())
        finally:
            _seed_db.close()
    except Exception:  # pragma: no cover - seed nie może blokować startu
        pass
    # #85: ostrzeż w logu na starcie, gdy konfiguracja wejść grozi paraliżem
    # (za dużo nakładających się filtrów trendu -> ~0 wejść). Widać od razu w logu,
    # nie dopiero gdy właściciel zauważy, że bot nie handluje. Nieblokujące.
    try:
        import logging as _logging

        from app.services import config_audit
        from app.services.strategy_profiles import effective_settings
        _s = get_settings()
        if _s.crypto_enabled:
            _audit = config_audit.entry_gate_audit(effective_settings(_s, "crypto"))
            if _audit.get("paralysis_risk"):
                _logging.getLogger("app.startup").warning("KONFIG WEJŚĆ — %s", _audit.get("note"))
    except Exception:  # pragma: no cover - audyt nie może blokować startu
        pass
    start_scheduler()
    # Priming (snapshot z brokera + odczyt reżimu) robi BLOKUJĄCE wywołania
    # sieciowe i potrafi trwać dziesiątki sekund. NIE wolno nim blokować startu
    # serwera: lifespan-startup biegnie PRZED rozpoczęciem obsługi żądań, więc
    # dopóki priming nie skończy, apka nie oddaje ani /api/status, ani plików --
    # to była przyczyna "panel bez bebechów" po każdym restarcie. Odpalamy w tle
    # (osobny wątek, żeby nie zablokować pętli zdarzeń); snapshoty dojdą za chwilę,
    # a dashboard i tak od razu pokazuje ostatni znany stan z bazy.
    threading.Thread(target=prime_portfolio_snapshots, name="prime", daemon=True).start()
    yield
    stop_scheduler()


app = FastAPI(title="GielDarek Trading Bot", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    SessionAuthMiddleware,
    credentials=lambda: get_settings().dashboard_credentials,
    get_secret=get_session_secret,
    get_share_token=lambda: get_settings().share_token,
)
# Dodane OSTATNIE = warstwa NAJBARDZIEJ zewnętrzna: nagłówki bezpieczeństwa
# (HSTS itd.) trafiają na KAŻDĄ odpowiedź, także 401/503 z bramki logowania.
app.add_middleware(SecurityHeadersMiddleware)

app.include_router(auth_router)
app.include_router(dashboard_router)
app.include_router(control_router)
app.include_router(health_router)
app.include_router(push_router)

if os.path.isdir(FRONTEND_DIST):
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="static")
