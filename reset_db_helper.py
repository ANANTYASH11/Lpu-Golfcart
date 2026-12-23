import sys
import sqlite3

def main():
    if len(sys.argv) < 2:
        return
    cmd = sys.argv[1]
    con = sqlite3.connect('backend/campusride.db')
    cur = con.cursor()
    if cmd == 'reset':
        wallet_paise = int(sys.argv[2]) if len(sys.argv) > 2 else 20000
        cur.execute("UPDATE booking_requests SET status = 'COMPLETED' WHERE status IN ('REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP')")
        cur.execute("UPDATE golf_carts SET status = 'IDLE'")
        cur.execute("UPDATE wallet_accounts SET balance_paise = ? WHERE user_id = 1", (wallet_paise,))
        cur.execute("UPDATE sos_events SET status = 'RESOLVED' WHERE status = 'ACTIVE'")
        con.commit()
    elif cmd == 'complete_latest':
        cur.execute("UPDATE booking_requests SET status = 'COMPLETED' WHERE id = (SELECT id FROM booking_requests ORDER BY id DESC LIMIT 1)")
        cur.execute("UPDATE golf_carts SET status = 'IDLE'")
        con.commit()
    con.close()

if __name__ == '__main__':
    main()
