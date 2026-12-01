"""Auto-generacja kluczy VAPID: push działa bez ręcznego .env, klucz przeżywa
restart (baza). Pomijane, gdy brak pywebpush (zależność prod)."""
import re

import pytest

pytest.importorskip("pywebpush")

from app.config import Settings
from app.services import push_notifier, risk_manager


def test_gen_vapid_keypair_format():
    pub, priv = push_notifier._gen_vapid_keypair()
    assert pub and priv and pub != priv
    assert re.fullmatch(r"[A-Za-z0-9_-]+", pub)
    assert re.fullmatch(r"[A-Za-z0-9_-]+", priv)
    assert len(pub) >= 80          # 65B nieskompresowany punkt P-256
    assert 40 <= len(priv) <= 48   # 32B skalar


def test_ensure_vapid_generates_persists_reuses(db_session):
    s = Settings(_env_file=None)
    assert not s.vapid_public_key and not s.vapid_private_key
    push_notifier.ensure_vapid_keys(db_session, s)
    assert s.vapid_public_key and s.vapid_private_key
    st = risk_manager.get_state(db_session)
    assert st.vapid_public_key == s.vapid_public_key
    assert st.vapid_private_key == s.vapid_private_key
    # reużycie: nowa instancja ustawień dostaje TE SAME klucze (bez regeneracji)
    s2 = Settings(_env_file=None)
    push_notifier.ensure_vapid_keys(db_session, s2)
    assert s2.vapid_public_key == s.vapid_public_key
    assert s2.vapid_private_key == s.vapid_private_key
    # env ma pierwszeństwo — z ustawionym kluczem nic nie rusza
    s3 = Settings(_env_file=None, vapid_public_key="PUB", vapid_private_key="PRIV")
    push_notifier.ensure_vapid_keys(db_session, s3)
    assert (s3.vapid_public_key, s3.vapid_private_key) == ("PUB", "PRIV")
