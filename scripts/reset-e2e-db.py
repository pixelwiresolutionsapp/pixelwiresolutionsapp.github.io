#!/usr/bin/env python3
"""Make a pristine e2e copy of the inventory DB: items kept (stock 0, QB state
reset), customers/sales/stock moves wiped, connector password kept."""
import shutil
import sqlite3
import sys

SRC = '/home/z/my-project/db/custom.db'
DST = '/home/z/my-project/db/e2e-copy.db'

shutil.copyfile(SRC, DST)
con = sqlite3.connect(DST)
cur = con.cursor()
cur.executescript(
    """
    DELETE FROM StockMove;
    DELETE FROM SaleLine;
    DELETE FROM Sale;
    DELETE FROM Customer;
    DELETE FROM WcSession;
    UPDATE Item SET stock = 0, qbStatus = 'PENDING', qbListId = NULL;
    """
)
con.commit()
print('items:', cur.execute('SELECT COUNT(*) FROM Item').fetchone()[0])
print('sales:', cur.execute('SELECT COUNT(*) FROM Sale').fetchone()[0])
print('customers:', cur.execute('SELECT COUNT(*) FROM Customer').fetchone()[0])
print('users:', cur.execute('SELECT COUNT(*) FROM User').fetchone()[0])
con.close()
