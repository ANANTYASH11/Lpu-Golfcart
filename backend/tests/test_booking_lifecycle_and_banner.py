import pytest
from datetime import datetime, timezone, timedelta
from app.models.last_mile import BookingRequest, GolfCart, BookingAuditLog
from app.services.cart_dispatcher import run_booking_expiry_and_cleanup

@pytest.mark.asyncio
async def test_user_with_no_active_booking_returns_null(client, student_auth_headers):
    """Verifies that when a student has no active booking, GET /api/v1/bookings/active returns null."""
    res = client.get("/api/v1/bookings/active", headers=student_auth_headers)
    assert res.status_code == 200
    assert res.json() is None

@pytest.mark.asyncio
async def test_create_and_cancel_clears_active_booking_and_releases_cart(client, student_auth_headers, db):
    """Creating then cancelling a ride releases the cart, writes an audit log, and clears active booking."""
    # 1. Create ride
    res = client.post("/api/v1/lastmile/bookings", json={
        "pickup_stop_id": 1,
        "drop_stop_id": 3,
        "passenger_count": 1
    }, headers=student_auth_headers)
    assert res.status_code == 200
    booking_id = res.json()["id"]
    assigned_cart_id = res.json()["assigned_cart_id"]

    # Active booking should return this ride
    active_res = client.get("/api/v1/bookings/active", headers=student_auth_headers)
    assert active_res.status_code == 200
    assert active_res.json() is not None
    assert active_res.json()["id"] == booking_id

    # 2. Cancel ride
    cancel_res = client.post(f"/api/v1/lastmile/bookings/{booking_id}/cancel", json={
        "reason": "Changed plans"
    }, headers=student_auth_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "CANCELLED"

    # Active booking must now return null (server as single source of truth)
    after_cancel = client.get("/api/v1/bookings/active", headers=student_auth_headers)
    assert after_cancel.status_code == 200
    assert after_cancel.json() is None

    # Cart must be released to IDLE
    if assigned_cart_id:
        cart = db.query(GolfCart).filter(GolfCart.id == assigned_cart_id).first()
        assert cart.status == "IDLE"

    # Audit log entry must exist
    audit = db.query(BookingAuditLog).filter(BookingAuditLog.booking_id == booking_id).first()
    assert audit is not None
    assert audit.new_status == "CANCELLED"
    assert audit.action == "USER_OR_DRIVER_CANCEL"

@pytest.mark.asyncio
async def test_requested_after_5_minutes_auto_expires_with_audit_log(client, student_auth_headers, db):
    """REQUESTED booking with no driver after 5 minutes becomes EXPIRED and writes audit log."""
    now = datetime.now(timezone.utc)
    booking = BookingRequest(
        id=701,
        student_id=1,
        pickup_stop_id=1,
        drop_stop_id=3,
        passenger_count=1,
        status="REQUESTED",
        assigned_cart_id=None,
        requested_at=now - timedelta(minutes=6)  # 6 minutes ago
    )
    db.add(booking)
    db.commit()

    await run_booking_expiry_and_cleanup(db)

    db.refresh(booking)
    assert booking.status == "EXPIRED"

    # Active endpoint must not return expired booking
    active_res = client.get("/api/v1/bookings/active", headers=student_auth_headers)
    assert active_res.status_code == 200
    assert active_res.json() is None

    # Audit log check
    audit = db.query(BookingAuditLog).filter(
        BookingAuditLog.booking_id == 701,
        BookingAuditLog.action == "EXPIRED_NO_DRIVER"
    ).first()
    assert audit is not None
    assert audit.new_status == "EXPIRED"

@pytest.mark.asyncio
async def test_accepted_stale_10_minutes_auto_cancels_with_audit_log_and_releases_cart(client, student_auth_headers, db):
    """ACCEPTED with no driver movement for 10 minutes becomes CANCELLED (reason: stale) and releases cart."""
    now = datetime.now(timezone.utc)
    cart = db.query(GolfCart).filter(GolfCart.id == 1).first()
    cart.status = "ASSIGNED"
    cart.last_location_update_at = now - timedelta(minutes=12)  # 12 minutes without movement

    booking = BookingRequest(
        id=702,
        student_id=1,
        pickup_stop_id=1,
        drop_stop_id=3,
        passenger_count=1,
        status="ACCEPTED",
        assigned_cart_id=1,
        requested_at=now - timedelta(minutes=15)
    )
    db.add(booking)
    db.commit()

    await run_booking_expiry_and_cleanup(db)

    db.refresh(booking)
    db.refresh(cart)
    assert booking.status == "CANCELLED"
    assert "stale" in (booking.cancellation_reason or "").lower()
    assert cart.status == "IDLE"

    # Audit log check
    audit = db.query(BookingAuditLog).filter(
        BookingAuditLog.booking_id == 702,
        BookingAuditLog.action == "CANCELLED_STALE"
    ).first()
    assert audit is not None
    assert audit.new_status == "CANCELLED"

@pytest.mark.asyncio
async def test_picked_up_auto_completes_past_trip_time_plus_30m(client, student_auth_headers, db):
    """PICKED_UP past expected trip time + 30 minutes becomes COMPLETED (reason: auto-closed) and releases cart."""
    now = datetime.now(timezone.utc)
    cart = db.query(GolfCart).filter(GolfCart.id == 2).first()
    cart.status = "IN_SERVICE"

    booking = BookingRequest(
        id=703,
        student_id=1,
        pickup_stop_id=1,
        drop_stop_id=3,
        passenger_count=1,
        status="PICKED_UP",
        assigned_cart_id=2,
        estimated_wait_mins=5,
        requested_at=now - timedelta(minutes=40)  # 40 mins ago (> 5 + 30)
    )
    db.add(booking)
    db.commit()

    await run_booking_expiry_and_cleanup(db)

    db.refresh(booking)
    db.refresh(cart)
    assert booking.status == "COMPLETED"
    assert cart.status == "IDLE"

    audit = db.query(BookingAuditLog).filter(
        BookingAuditLog.booking_id == 703,
        BookingAuditLog.action == "AUTO_COMPLETED"
    ).first()
    assert audit is not None
    assert audit.new_status == "COMPLETED"

@pytest.mark.asyncio
async def test_root_active_endpoint_alias(client, student_auth_headers):
    """Validates /api/bookings/active and /api/v1/bookings/active are both available."""
    r1 = client.get("/api/bookings/active", headers=student_auth_headers)
    assert r1.status_code == 200
    r2 = client.get("/api/v1/bookings/active", headers=student_auth_headers)
    assert r2.status_code == 200
