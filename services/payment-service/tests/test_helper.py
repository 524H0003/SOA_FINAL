"""Unit tests for the payment service CLI helper."""

from decimal import Decimal

import pytest
from sqlalchemy.orm import Session
from test_utils.database import MemoryDatabase

import app.helper as helper_module
from app.core import database as db_module
from app.helper import init_db, main, seed_all, seed_payments
from app.models.payment import Payment
from app.models.payment_method import PaymentMethod
from app.models.payment_status import PaymentStatus

pytestmark = pytest.mark.unit


def test_init_db_creates_tables(monkeypatch: pytest.MonkeyPatch, database: MemoryDatabase) -> None:
    """Verify init_db binds table creation to the configured engine."""
    monkeypatch.setattr(helper_module, "engine", database.engine)

    init_db()

    assert "payments" in db_module.Base.metadata.tables


def test_seed_payments_creates_records(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify seed_payments creates and refreshes payment records."""
    monkeypatch.setattr(helper_module.generic.numeric, "decimal_number", lambda start, end: 150000)
    monkeypatch.setattr(
        helper_module.generic,
        "choice",
        lambda values: values[0],
    )
    monkeypatch.setattr(helper_module.generic.random, "random", lambda: 0.6)
    monkeypatch.setattr(helper_module.finance, "cryptocurrency_symbol", lambda: "BTC")

    payments = seed_payments(db_session, count=1)

    assert len(payments) == 1
    assert all(payment.amount == Decimal("150000") for payment in payments)
    assert all(payment.status == PaymentStatus.PENDING for payment in payments)
    assert all(payment.method == PaymentMethod.CASH for payment in payments)
    assert all(payment.transaction_id == "BTC" for payment in payments)
    assert all(payment.paid_at is not None for payment in payments)


def test_seed_payments_omits_optional_fields(
    db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify low random values leave optional payment fields unset."""
    monkeypatch.setattr(helper_module.generic.numeric, "decimal_number", lambda start, end: 100000)
    monkeypatch.setattr(helper_module.generic, "choice", lambda values: values[-1])
    monkeypatch.setattr(helper_module.generic.random, "random", lambda: 0.1)

    payments = seed_payments(db_session, count=1)

    assert payments[0].transaction_id is None
    assert payments[0].paid_at is None


def test_seed_all_uses_session_factory(
    database: MemoryDatabase, db_session: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Verify seed_all obtains and closes its own database session."""
    monkeypatch.setattr(helper_module, "SessionLocal", database.session_factory)
    monkeypatch.setattr(helper_module.generic.numeric, "decimal_number", lambda start, end: 200000)
    monkeypatch.setattr(helper_module.generic, "choice", lambda values: values[0])
    monkeypatch.setattr(helper_module.generic.random, "random", lambda: 0.5)
    monkeypatch.setattr(helper_module.finance, "cryptocurrency_symbol", lambda: "ETH")

    seed_all(payment_count=1)

    payments = db_session.query(Payment).all()
    assert len(payments) == 1
    assert payments[0].amount == Decimal("200000")


def test_main_init_db(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify the init-db command calls init_db."""
    calls: list[str] = []
    monkeypatch.setattr(helper_module, "init_db", lambda: calls.append("init-db"))
    monkeypatch.setattr("sys.argv", ["helper.py", "init-db"])

    main()

    assert calls == ["init-db"]


def test_main_seed(monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify the seed command forwards the payment count."""
    counts: list[int] = []
    monkeypatch.setattr(helper_module, "seed_all", counts.append)
    monkeypatch.setattr("sys.argv", ["helper.py", "seed", "--payments", "3"])

    main()

    assert counts == [3]


def test_main_without_command_exits(
    monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    """Verify an unknown command prints help and exits with an error."""
    monkeypatch.setattr("sys.argv", ["helper.py"])

    with pytest.raises(SystemExit) as exc_info:
        main()

    assert exc_info.value.code == 1
    assert "usage:" in capsys.readouterr().out
