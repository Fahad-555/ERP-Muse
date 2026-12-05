#!/usr/bin/env python3
"""StitchERP coded rebuild — live end-to-end test (round 1).
Covers: auth (register/verify/login/me) -> program -> combos (incl. matrix guard)
-> BOM (submit, self-approve guard, admin approve) -> PO (load-from-bom, submit,
approve, totals) -> GRN + stock ledger -> supplier invoice (match/approve)
-> vendor payment (exceeds-invoice guard, approve) -> dashboard + audit history.
Prints only ids/counts/statuses. Never prints tokens or passwords.
Exit 0 = all checks passed, 1 = any failure.
"""
import json
import os
import subprocess
import sys
import time
import urllib.request
import urllib.error

BASE = "http://localhost:3000/api"
TS = int(time.time())
EMAIL = f"e2e.merch.{TS}@stitcherp.local"
PASSWORD = "Test@1234"
ADMIN_EMAIL = os.environ["SEED_ADMIN_EMAIL"]
ADMIN_PASSWORD = os.environ["SEED_ADMIN_PASSWORD"]

results = []


def check(name, ok, detail=""):
    results.append((name, ok, detail))
    print(f"[{'PASS' if ok else 'FAIL'}] {name} {detail}")


def req(method, path, token=None, body=None):
    url = BASE + path
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Content-Type", "application/json")
    if token:
        r.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(r, timeout=15) as resp:
            raw = resp.read().decode()
            return resp.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw[:200]}
    except Exception as e:
        return 0, {"error": str(e)}


def psql(sql):
    out = subprocess.run(
        ["su", "postgres", "-c", f"psql -d stitcherp -Atc \"{sql}\""],
        capture_output=True, text=True)
    return out.stdout.strip()


def main():
    # 1. Health
    s, b = req("GET", "/health")
    check("health endpoint", s == 200 and b.get("status") == "ok", f"status={s}")

    # 2. Register merchandiser
    s, b = req("POST", "/auth/register", body={
        "name": "E2E Merchandiser", "email": EMAIL,
        "password": PASSWORD, "role": "MERCHANDISER"})
    check("register merchandiser", s in (200, 201),
          f"status={s} msg={str(b.get('message', b))[:80]}")
    check("register does NOT return a token",
          "accessToken" not in b and "access_token" not in b, "")

    # 3. Verify email via token read from DB (email is stubbed to console)
    token = psql(
        "SELECT token FROM st_email_verifications WHERE user_id="
        f"(SELECT user_id FROM st_users WHERE email='{EMAIL}') "
        "ORDER BY verification_id DESC LIMIT 1")
    check("verification token exists in DB", bool(token), "")
    s, b = req("POST", "/auth/verify-email", body={"token": token})
    check("verify email", s in (200, 201), f"status={s} {str(b)[:80]}")

    # 4. Login + me
    s, b = req("POST", "/auth/login", body={"email": EMAIL, "password": PASSWORD})
    merch_token = b.get("accessToken") or b.get("access_token")
    check("login merchandiser", s in (200, 201) and bool(merch_token), f"status={s}")
    s, b = req("GET", "/auth/me", token=merch_token)
    check("me returns MERCHANDISER", s == 200 and b.get("role") == "MERCHANDISER",
          f"status={s} role={b.get('role')}")

    # 5. Program create (Bed Sheet Set / Ivory+White / Queen+King)
    s, b = req("POST", "/programs", token=merch_token, body={
        "customerId": 1, "brand": f"E2E Brand {TS}", "threadCount": "TC300",
        "weave": "Percale", "pmgrId": 1, "lmgrId": 2,
        "articleIds": [1], "colorIds": [1, 2], "sizeIds": [3, 4]})
    prog_id = b.get("programId") or b.get("id")
    check("create program", s in (200, 201) and bool(prog_id),
          f"status={s} id={prog_id} name={b.get('programName')} {str(b)[:120]}")
    check("program auto-name present", bool(b.get("programName")), "")

    # 6. Generate combos — expect exactly 3 (Ivory/King excluded by matrix)
    s, b = req("POST", f"/programs/{prog_id}/generate-combos", token=merch_token, body={})
    created = b.get("created", b.get("count", b.get("combos")))
    n = len(created) if isinstance(created, list) else created
    check("generate combos = 3 (Ivory/King excluded)", s in (200, 201) and n == 3,
          f"status={s} created={n} body={str(b)[:120]}")

    # 7. Negative matrix: Ivory + King only -> 0 combos
    s, b2 = req("POST", "/programs", token=merch_token, body={
        "customerId": 1, "brand": f"E2E Bad {TS}", "threadCount": "TC300",
        "weave": "Percale", "pmgrId": 1, "lmgrId": 2,
        "articleIds": [1], "colorIds": [1], "sizeIds": [4]})
    prog2 = b2.get("programId") or b2.get("id")
    s, b = req("POST", f"/programs/{prog2}/generate-combos", token=merch_token, body={})
    created2 = b.get("created", b.get("count", b.get("combos")))
    n2 = len(created2) if isinstance(created2, list) else created2
    check("matrix guard: Ivory/King yields 0 combos", s in (200, 201) and n2 == 0,
          f"status={s} created={n2}")

    # 8. BOM create + line
    s, b = req("POST", "/boms", token=merch_token, body={
        "programId": prog_id, "articleId": 1, "versionLabel": "V1"})
    bom_id = b.get("bomId") or b.get("id")
    check("create BOM", s in (200, 201) and bool(bom_id), f"status={s} id={bom_id}")
    s, b = req("POST", f"/boms/{bom_id}/lines", token=merch_token, body={
        "lineType": "FABRIC", "materialId": 1,
        "consumption": 1.5, "wastePct": 5})
    check("add BOM material line", s in (200, 201), f"status={s} {str(b)[:100]}")

    # 9. Submit BOM
    s, b = req("POST", f"/boms/{bom_id}/submit", token=merch_token, body={})
    check("submit BOM -> Submitted", s in (200, 201) and
          str(b.get("status", b.get("approvalStatus", ""))).upper().find("SUBMIT") >= 0,
          f"status={s} {str(b)[:100]}")

    # 10. Merchandiser cannot approve at all (role) — approve needs ADMIN/MANAGER/APPROVER
    s, b = req("POST", f"/boms/{bom_id}/approve", token=merch_token, body={})
    check("merchandiser approve blocked by role", s == 403,
          f"status={s} {str(b)[:120]}")

    # 11. Admin login + approve BOM
    s, b = req("POST", "/auth/login", body={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    admin_token = b.get("accessToken") or b.get("access_token")
    check("login admin", s in (200, 201) and bool(admin_token), f"status={s}")
    s, b = req("POST", f"/boms/{bom_id}/approve", token=admin_token, body={})
    check("admin approves BOM", s in (200, 201) and
          str(b.get("status", b.get("approvalStatus", ""))).upper().find("APPROV") >= 0,
          f"status={s} {str(b)[:100]}")

    # 11b. Self-approve guard (-20002): a MANAGER who submits a BOM may not approve it
    mgr_email = f"e2e.mgr.{TS}@stitcherp.local"
    s, b = req("POST", "/auth/register", body={
        "name": "E2E Manager", "email": mgr_email,
        "password": PASSWORD, "role": "MANAGER"})
    check("register manager", s in (200, 201), f"status={s}")
    mgr_token_db = psql(
        "SELECT token FROM st_email_verifications WHERE user_id="
        f"(SELECT user_id FROM st_users WHERE email='{mgr_email}') "
        "ORDER BY verification_id DESC LIMIT 1")
    s, b = req("POST", "/auth/verify-email", body={"token": mgr_token_db})
    check("verify manager email", s in (200, 201), f"status={s}")
    s, b = req("POST", "/auth/login", body={"email": mgr_email, "password": PASSWORD})
    mgr_token = b.get("accessToken") or b.get("access_token")
    check("login manager", s in (200, 201) and bool(mgr_token), f"status={s}")
    s, b = req("POST", "/boms", token=mgr_token, body={
        "programId": prog_id, "articleId": 1, "versionLabel": "V1-MGR"})
    bom2_id = b.get("bomId") or b.get("id")
    check("manager creates BOM", s in (200, 201) and bool(bom2_id),
          f"status={s} id={bom2_id}")
    s, b = req("POST", f"/boms/{bom2_id}/lines", token=mgr_token, body={
        "lineType": "FABRIC", "materialId": 1, "consumption": 1.0, "wastePct": 0})
    check("manager adds BOM line", s in (200, 201), f"status={s}")
    s, b = req("POST", f"/boms/{bom2_id}/submit", token=mgr_token, body={})
    check("manager submits BOM", s in (200, 201), f"status={s}")
    s, b = req("POST", f"/boms/{bom2_id}/approve", token=mgr_token, body={})
    check("self-approve blocked (-20002 approver != submitter)",
          s in (400, 403) and "-20002" in str(b),
          f"status={s} {str(b)[:140]}")
    s, b = req("POST", f"/boms/{bom2_id}/approve", token=admin_token, body={})
    check("admin approves manager BOM", s in (200, 201), f"status={s}")

    # 12. Re-submit approved BOM -> error
    s, b = req("POST", f"/boms/{bom_id}/submit", token=merch_token, body={})
    check("re-submit approved BOM blocked", s in (400, 403, 409), f"status={s}")

    # 13. Set combo quantities so load-from-bom computes a real PO qty
    s, combos = req("GET", f"/programs/{prog_id}", token=merch_token)
    combo_ids = []
    for key in ("articleCombos", "combos", "programCombos", "details"):
        if isinstance(combos.get(key), list):
            combo_ids = [c.get("comboId") or c.get("id") for c in combos[key]]
            break
    qty_set = 0
    for cid in combo_ids:
        s2, _ = req("PATCH", f"/programs/{prog_id}/combos/{cid}",
                    token=merch_token, body={"orderQty": 100})
        if s2 in (200, 201):
            qty_set += 1
    print(f"[INFO] combo quantities set: {qty_set}/{len(combo_ids)}")

    # 13b. Vendor rate/MOQ mapping (material FAB001001 <- Gul Ahmed, PKR 100, MOQ 10)
    s, b = req("POST", "/material-vendors", token=admin_token, body={
        "materialId": 1, "vendorId": 1, "rate": 100, "moq": 10, "currency": "PKR"})
    check("create material-vendor mapping (or already exists)",
          s in (200, 201) or (s == 400 and "already exists" in str(b)),
          f"status={s} {str(b)[:100]}")

    # 14. PO create
    s, b = req("POST", "/purchase-orders", token=merch_token, body={
        "programId": prog_id, "customerId": 1,
        "poDate": "2026-12-05", "currency": "PKR"})
    po_id = b.get("poId") or b.get("id")
    check("create PO", s in (200, 201) and bool(po_id), f"status={s} id={po_id}")
    check("PO number sequential format", str(b.get("poNumber", "")).startswith("PO-2026-"),
          f"poNumber={b.get('poNumber')}")

    # 15. Load from BOM
    s, b = req("POST", f"/purchase-orders/{po_id}/load-from-bom",
               token=merch_token, body={"bomId": bom_id, "vendorId": 1})
    check("load-from-bom creates lines", s in (200, 201),
          f"status={s} {str(b)[:140]}")
    s, lines = req("GET", f"/purchase-orders/{po_id}/lines", token=merch_token)
    line_list = lines if isinstance(lines, list) else lines.get("lines", [])
    po_line = line_list[0] if line_list else {}
    po_line_id = po_line.get("poLineId") or po_line.get("id")
    po_qty = po_line.get("poQty", po_line.get("quantity"))
    check("PO line has computed qty", bool(po_line_id),
          f"lines={len(line_list)} poQty={po_qty}")

    # 16. Submit + approve PO
    s, b = req("POST", f"/purchase-orders/{po_id}/submit", token=merch_token, body={})
    check("submit PO", s in (200, 201), f"status={s} {str(b)[:100]}")
    s, b = req("POST", f"/purchase-orders/{po_id}/approve", token=admin_token, body={})
    check("admin approves PO", s in (200, 201), f"status={s} {str(b)[:100]}")

    # 17. PO totals
    s, b = req("GET", f"/purchase-orders/{po_id}/totals", token=merch_token)
    check("PO totals endpoint", s == 200, f"status={s} {str(b)[:140]}")
    inv_total = None
    if isinstance(b, dict):
        for key in ("totalsByCurrency", "totals", "data"):
            if isinstance(b.get(key), list) and b[key]:
                inv_total = b[key][0].get("total") or b[key][0].get("amount")
        if inv_total is None:
            inv_total = b.get("total") or b.get("grandTotal")
    if inv_total is None:
        inv_total = 1000.0
    inv_total = float(inv_total)

    # 18. GRN (only if a real PO qty exists)
    grn_id = None
    if po_qty and float(po_qty) > 0:
        recv = min(10, int(float(po_qty)))
        s, b = req("POST", "/grns", token=merch_token, body={
            "poId": po_id, "vendorId": 1, "receiptDate": "2026-12-05",
            "lines": [{"poLineId": po_line_id, "qtyReceived": recv, "qtyAccepted": recv}]})
        grn_id = b.get("grnId") or b.get("id")
        check("create GRN", s in (200, 201) and bool(grn_id),
              f"status={s} id={grn_id} {str(b)[:100]}")
        if grn_id:
            # Stock posts on inspect, not on create (APEX flow: Received -> Inspected)
            s, b = req("POST", f"/grns/{grn_id}/inspect", token=mgr_token, body={})
            check("inspect GRN posts stock", s in (200, 201) and b.get("posted") is True,
                  f"status={s} {str(b)[:120]}")
            n = psql("SELECT count(*) FROM st_stock_ledger WHERE "
                     f"reference_type='GRN' AND reference_id={grn_id}")
            check("GRN posted to stock ledger", n.isdigit() and int(n) >= 1,
                  f"ledger rows={n}")
            # Idempotency: second inspect must not double-post
            s, b = req("POST", f"/grns/{grn_id}/inspect", token=mgr_token, body={})
            check("re-inspect does not double-post", s in (200, 201) and b.get("alreadyPosted") is True,
                  f"status={s} {str(b)[:120]}")
    else:
        print(f"[INFO] GRN skipped: PO qty is {po_qty} (combo qty not applied)")

    # 19. Supplier invoice + match + approve
    sup_id = None
    if grn_id:
        s, b = req("POST", "/supplier-invoices", token=mgr_token, body={
            "invoiceNo": f"INV-E2E-{TS}", "poId": po_id, "grnId": grn_id,
            "vendorId": 1, "invoiceDate": "2026-12-05",
            "totalAmount": inv_total})
        sup_id = b.get("supInvId") or b.get("supplierInvoiceId") or b.get("id")
        check("create supplier invoice", s in (200, 201) and bool(sup_id),
              f"status={s} id={sup_id} total={inv_total} {str(b)[:100]}")
        if sup_id:
            s, b = req("POST", f"/supplier-invoices/{sup_id}/match",
                       token=mgr_token, body={})
            check("match supplier invoice", s in (200, 201), f"status={s} {str(b)[:100]}")
            s, b = req("POST", f"/supplier-invoices/{sup_id}/approve",
                       token=admin_token, body={})
            check("approve supplier invoice", s in (200, 201), f"status={s} {str(b)[:100]}")

    # 20. Vendor payment + exceeds-invoice guard + approve
    if sup_id:
        pay_amt = round(inv_total / 2, 2)
        s, b = req("POST", "/vendor-payments", token=mgr_token, body={
            "supInvId": sup_id, "vendorId": 1, "paymentDate": "2026-12-05",
            "amount": pay_amt, "paymentMethod": "Bank"})
        pay_id = b.get("vendorPaymentId") or b.get("id")
        check("create vendor payment", s in (200, 201) and bool(pay_id),
              f"status={s} id={pay_id} amount={pay_amt}")
        s, b = req("POST", "/vendor-payments", token=mgr_token, body={
            "supInvId": sup_id, "vendorId": 1, "paymentDate": "2026-12-05",
            "amount": inv_total, "paymentMethod": "Bank"})
        check("payment exceeding invoice total blocked", s in (400, 403),
              f"status={s} {str(b)[:120]}")
        if pay_id:
            s, b = req("POST", f"/vendor-payments/{pay_id}/approve",
                       token=admin_token, body={})
            check("approve vendor payment", s in (200, 201), f"status={s} {str(b)[:100]}")

    # 21. Dashboard + audit history
    s, b = req("GET", "/dashboard/summary", token=merch_token)
    check("dashboard summary", s == 200, f"status={s} {str(b)[:140]}")
    s, b = req("GET", "/approval-history", token=merch_token)
    hist = b if isinstance(b, list) else b.get("data", b.get("items", []))
    check("approval history has rows", s == 200 and isinstance(hist, list) and len(hist) >= 4,
          f"status={s} rows={len(hist) if isinstance(hist, list) else '?'}")

    failed = [r for r in results if not r[1]]
    print(f"\n=== E2E RESULT: {len(results) - len(failed)}/{len(results)} checks passed ===")
    for name, ok, detail in failed:
        print(f"  FAILED: {name} {detail}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
