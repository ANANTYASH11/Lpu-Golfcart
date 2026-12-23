import sqlite3

con = sqlite3.connect('backend/campusride.db')
cur = con.cursor()
cur.execute("UPDATE booking_requests SET status='COMPLETED' WHERE status IN ('REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP')")
con.commit()
print("Updated booking_requests:", cur.rowcount)
con.close()
