import requests
import json

BASE_URL = "http://127.0.0.1:8000/api/v1"

# 1. Login as student Rohit
login_resp = requests.post(f"{BASE_URL}/auth/login", json={"username": "rohit_student", "password": "student123"})
if login_resp.status_code != 200:
    print("Login failed:", login_resp.text)
    exit(1)

token = login_resp.json()["access_token"]
headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

# Reset any active bookings first
import sqlite3
con = sqlite3.connect("campusride.db")
con.execute("UPDATE booking_requests SET status='COMPLETED' WHERE status IN ('REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP')")
con.commit()
con.close()

combinations = [
    ("Shuttle (Free)", "CASH", "SHUTTLE", 1, 3),
    ("Shuttle (Free)", "WALLET", "SHUTTLE", 1, 3),
    ("Shuttle (Free)", "RAZORPAY", "SHUTTLE", 1, 3),
    ("Golf Cart (Paid)", "CASH", "GOLF_CART", 1, 3),
    ("Golf Cart (Paid)", "WALLET", "GOLF_CART", 1, 3),
    ("Golf Cart (Paid)", "RAZORPAY", "GOLF_CART", 1, 3),
]

print("--- REPRODUCING 6 COMBINATIONS VIA API & LOGIC ---")
for ride_label, method, v_type, p_id, d_id in combinations:
    # Reset active bookings before each attempt
    con = sqlite3.connect("campusride.db")
    con.execute("UPDATE booking_requests SET status='COMPLETED' WHERE status IN ('REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP')")
    con.commit()
    con.close()

    payload = {
        "pickup_stop_id": p_id,
        "drop_stop_id": d_id,
        "passenger_count": 1,
        "vehicle_type": v_type,
        "payment_method": method,
        "is_priority": False,
        "scheduled_for": None
    }
    url = f"{BASE_URL}/lastmile/bookings"
    resp = requests.post(url, json=payload, headers=headers)
    print(f"\nCombination: {ride_label} + {method}")
    print(f"Request: POST {url}")
    print(f"Payload: {json.dumps(payload)}")
    print(f"Response Status: {resp.status_code}")
    if resp.status_code == 200:
        data = resp.json()
        print(f"Booking ID: {data.get('id')}, Status: {data.get('status')}, Fare Paise: {data.get('fare_amount_paise')}, Payment Status: {data.get('payment_status')}, Payment Method: {data.get('payment_method')}")
        
        # Test what happens if we attempt payments endpoint
        b_id = data.get('id')
        fare_paise = data.get('fare_amount_paise', 0)
        
        if method == "WALLET":
            w_resp = requests.post(f"{BASE_URL}/payments/wallet/pay", json={"booking_id": b_id}, headers=headers)
            print(f"  Wallet Pay endpoint: POST /payments/wallet/pay -> Status {w_resp.status_code}: {w_resp.text}")
        elif method == "RAZORPAY":
            o_resp = requests.post(f"{BASE_URL}/payments/create-order", json={"amount_paise": fare_paise, "booking_id": b_id}, headers=headers)
            print(f"  Razorpay create-order: POST /payments/create-order -> Status {o_resp.status_code}: {o_resp.text}")
    else:
        print(f"Response Body: {resp.text}")
