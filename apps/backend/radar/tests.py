import sqlite3
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from threading import Barrier
from unittest import skipUnless
from datetime import timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
from django.core.exceptions import ValidationError
from django.core.management import call_command
from django.db import IntegrityError, connection, connections, transaction
from django.test import Client, TestCase, TransactionTestCase
from django.utils import timezone
from . import services as s
from .models import Block, Cabinet, Maintenance, MaintenanceTower, Slot, State, Status, Tower


class InventoryTests(TestCase):
    def setUp(self):
        self.working = Status.objects.get(classification="WORKING")
        self.broken = Status.objects.get(classification="BROKEN")
        self.default = Status.objects.get(is_default=True)
        self.tower = s.write_tower("Đài A")
        self.cab = s.create_cabinet(self.tower.pk, "Tủ A", 4)
        self.slots = list(self.cab.slots.values_list("pk", flat=True))

    def block(self, name, status=None, slot=None):
        return s.write_block(name, (status or self.working).pk, slot_id=slot)

    def counts(self, expected):
        counts = [Block.objects.filter(slot__isnull=stored, status=status).count()
                  for stored in (True, False) for status in (self.working, self.broken)]
        self.assertEqual(counts, expected)
        self.assertEqual(Block.objects.count(), 8)

    def test_eight_blocks(self):
        blocks = [self.block(f"Khối {i}") for i in range(8)]
        self.counts([8, 0, 0, 0])
        for slot, block in zip(self.slots, blocks):
            s.install(slot, block.pk)
        self.counts([4, 0, 4, 0])
        s.write_block(blocks[0].name, self.broken.pk, blocks[0].pk)
        self.counts([4, 0, 3, 1])
        s.replace(self.slots[0], blocks[0].pk, blocks[4].pk)
        self.counts([3, 1, 4, 0])
        s.remove(self.slots[0], blocks[4].pk)
        self.counts([4, 1, 3, 0])
        s.delete_cabinet(self.cab.pk)
        self.counts([7, 1, 0, 0])
        s.write_block(blocks[0].name, self.working.pk, blocks[0].pk)
        self.counts([8, 0, 0, 0])

    def test_eligibility_stale_actions_and_resize(self):
        first, second, _, last = self.slots
        old = self.block("A", self.broken, last)
        spare = self.block("B")
        for method, args in [(s.transfer, (last, old.pk, first)), (s.resize, (self.cab.pk, 3)),
                             (s.install, (last, spare.pk)), (s.remove, (last, spare.pk)),
                             (s.delete_block, (old.pk,))]:
            with self.assertRaises(ValidationError):
                method(*args)
        s.remove(last, old.pk)
        with self.assertRaises(ValidationError):
            s.install(first, old.pk)
        s.resize(self.cab.pk, 2)
        s.resize(self.cab.pk, 5)
        self.assertEqual(list(self.cab.slots.values_list("pk", flat=True)[:2]), [first, second])
        s.install(first, spare.pk)
        other = self.block("C")
        s.replace(first, spare.pk, other.pk)
        with self.assertRaises(ValidationError):
            s.replace(first, spare.pk, other.pk)
        s.transfer(first, other.pk, second)
        tower = s.write_tower("B")
        s.write_block(other.name, self.broken.pk, other.pk)
        s.move_cabinet(self.cab.pk, tower.pk)
        self.assertEqual(Block.objects.get(pk=other.pk).slot.cabinet.tower, tower)
        s.delete_tower(tower.pk)
        self.assertFalse(Block.objects.exclude(slot=None).exists())

    def test_rollback(self):
        old = self.block("A", self.broken, self.slots[0])
        spare = self.block("B")
        original = s.assign

        def fail_second(block, slot):
            if slot is not None:
                raise RuntimeError
            original(block, slot)
        with patch.object(s, "assign", fail_second), self.assertRaises(RuntimeError):
            s.replace(self.slots[0], old.pk, spare.pk)
        with patch.object(Cabinet, "delete", side_effect=RuntimeError), self.assertRaises(RuntimeError):
            s.delete_tower(self.tower.pk)
        self.assertEqual(list(Block.objects.order_by("pk").values_list("slot_id", "status_id")),
                         [(self.slots[0], self.broken.pk), (None, self.working.pk)])
        self.assertEqual(self.cab.slots.count(), 4)

    def test_status_and_normalization(self):
        status = s.write_status("Mới", "OTHER", "#112233")
        block = self.block("  e\u0301  ", status, self.slots[0])
        with self.assertRaises(ValidationError):
            self.block("é")
        s.write_status("Mới", "WORKING", "#223344", status.pk)
        s.transfer(self.slots[0], block.pk, self.slots[1])
        s.delete_status(status.pk)
        block.refresh_from_db()
        self.assertEqual((block.status, block.slot_id), (self.default, self.slots[1]))
        with self.assertRaises(ValidationError):
            s.delete_status(self.default.pk)
        with self.assertRaises(ValidationError):
            s.write_status("N", "BROKEN", "#222222", self.default.pk)

    def test_database_constraints(self):
        block = self.block("A", slot=self.slots[0])
        with connection.cursor() as cursor:
            self.assertEqual(cursor.execute("PRAGMA foreign_keys").fetchone(), (1,))
        for model, fields in [
            (Block, dict(name=block.name, status=self.working)),
            (Block, dict(name="B", status=self.working, slot_id=self.slots[0])),
            (Slot, dict(cabinet=self.cab, position=1)),
            (Status, dict(name="X", is_default=True, classification="OTHER")),
            (Status, dict(name="X", classification="INVALID")),
        ]:
            with self.assertRaises(IntegrityError), transaction.atomic():
                model.objects.create(**fields)

    def test_maintenance_constraints(self):
        now = timezone.now()
        event = s.write_maintenance("Minh", now, now + timedelta(hours=1), "DONE", "", "", [self.tower.pk])
        for fields in ({"end_time": now}, {"status": "INVALID"}):
            with self.assertRaises(IntegrityError), transaction.atomic():
                Maintenance.objects.filter(pk=event.pk).update(**fields)
        with self.assertRaises(IntegrityError), transaction.atomic():
            MaintenanceTower.objects.create(maintenance=event, tower=self.tower)
        with self.assertRaises(IntegrityError), transaction.atomic():
            MaintenanceTower.objects.create(maintenance=event, tower_id=self.tower.pk + 10000)
            connection.check_constraints()

    def test_all_maintenance_states_protect_linked_tower(self):
        block = self.block("A", slot=self.slots[0])
        now = timezone.now()
        event = s.write_maintenance("Minh", now, now + timedelta(hours=1), State.SCHEDULED, "", "", [self.tower.pk])
        for state in State.values:
            with self.subTest(state=state):
                s.set_maintenance_status(event.pk, state)
                with self.assertRaisesMessage(ValidationError, "Đài có lịch bảo trì"):
                    s.delete_tower(self.tower.pk)
                block.refresh_from_db()
                self.assertEqual(block.slot_id, self.slots[0])
                self.assertEqual(self.cab.slots.count(), 4)
                self.assertEqual(list(event.towers.values_list("pk", flat=True)), [self.tower.pk])

    def test_filters_csrf_and_method(self):
        installed = self.block("Đã lắp", slot=self.slots[0])
        stored = self.block("Dự phòng")
        def listed(**filters):
            response = self.client.get("/api/blocks/", filters)
            return [b["id"] for b in response.json()["props"]["rows"]]

        self.assertEqual(listed(), [stored.pk])
        self.assertEqual(listed(location="installed", q=installed.pk), [installed.pk])
        self.assertEqual(listed(location="all", status=self.broken.pk), [])
        url = f"/api/blocks/{stored.pk}/delete/"
        self.assertEqual(self.client.get(url).status_code, 200)
        self.assertEqual(Client(enforce_csrf_checks=True).post(url).status_code, 403)
        self.assertTrue(Block.objects.filter(pk=stored.pk).exists())

    def test_maintenance(self):
        start = timezone.now() - timedelta(days=2)
        end = start + timedelta(days=1)
        tower = s.write_tower("B")
        ids = [self.tower.pk, tower.pk]
        for towers, stop in [([], end), (ids, start)]:
            with self.assertRaises(ValidationError):
                s.write_maintenance("Minh", start, stop, "DONE", "", "", towers)
        event = s.write_maintenance("Minh", start, end, "DONE", "", "", ids)
        s.write_maintenance("Minh", start, end, "CANCELLED", "", "", ids, event.pk)
        for lo, hi, count in [(start, end, 1), (end, end+timedelta(days=1), 0)]:
            data = self.client.get("/api/maintenance/events/", {"start": lo.isoformat(), "end": hi.isoformat()}).json()
            self.assertEqual(len(data), count)
        self.assertEqual(self.client.get(f"/api/maintenance/{event.pk}/").json()["props"]["status"], "Đã hủy")
        with self.assertRaises(ValidationError):
            s.delete_tower(self.tower.pk)
        self.assertEqual(self.cab.slots.count(), 4)

    def test_read_page_data(self):
        block = self.block("Đã lắp", slot=self.slots[0])
        self.block("Dự phòng")
        for url in ["/", "/blocks/", "/towers/", "/statuses/", "/maintenance/", "/maintenance/new/",
                    f"/cabinets/{self.cab.pk}/", f"/slots/{self.slots[0]}/replace/",
                    f"/blocks/{block.pk}/edit/", f"/towers/{self.tower.pk}/"]:
            self.assertEqual(self.client.get("/api" + url).status_code, 200)


class SeedTests(TestCase):
    def test_demo_is_idempotent(self):
        call_command("seed_demo")
        call_command("seed_demo")
        self.assertEqual((Tower.objects.count(), Block.objects.count(), Maintenance.objects.count()), (5, 16, 4))


class OperatorWorkflowTests(TestCase):
    def post(self, path, **fields):
        response = self.client.post("/api" + path, fields)
        self.assertEqual(response.status_code, 200, response.content[:2000])
        return response.json()["redirectTo"]

    def test_demo_through_forms(self):
        working = Status.objects.get(classification="WORKING")
        broken = Status.objects.get(classification="BROKEN")
        towers = [self.post("/towers/new/", name=name) for name in ("Đài A", "Đài B")]
        cabinet = self.post(towers[0] + "cabinets/new/", name="Tủ A", capacity=2)
        first, second = Slot.objects.order_by("position")
        self.post("/blocks/new/", name="Dự phòng", status=working.pk)
        self.post(f"/slots/{first.pk}/create-block/", name="Thiết bị", status=broken.pk)
        old = Block.objects.get(name="Thiết bị")
        incoming = Block.objects.get(name="Dự phòng")
        replace = f"/slots/{first.pk}/replace/"
        self.post(replace, expected=old.pk, block=incoming.pk)
        self.assertEqual(self.client.post("/api" + replace, {"expected": old.pk, "block": incoming.pk}).status_code, 422)
        self.post(f"/slots/{first.pk}/transfer/", expected=incoming.pk, destination=second.pk)
        slots = self.client.get("/api" + cabinet).json()["props"]["rows"]
        self.assertEqual(slots[1]["block"]["id"], incoming.pk)
        event = self.post("/maintenance/new/", towers=list(Tower.objects.values_list("pk", flat=True)),
                          owner_name="Minh", start_time="2026-11-30T08:00", end_time="2026-12-01T09:00",
                          status="SCHEDULED")
        self.post(event + "status/", status="DONE")
        self.assertEqual(self.client.get("/api" + event).json()["props"]["status"], "Hoàn thành")
        self.assertEqual(Block.objects.count(), 2)
        self.assertEqual(Block.objects.get(pk=incoming.pk).slot, second)
        self.assertEqual(Block.objects.get(pk=old.pk).slot, None)


class WebIntegrationTests(TestCase):
    def test_deep_link_serves_build_without_masking_api_or_static_errors(self):
        with TemporaryDirectory() as temp, self.settings(WEB_DIST=Path(temp)):
            Path(temp, "index.html").write_text('<div id="root"></div>', encoding="utf-8")
            response = self.client.get("/towers/1/cabinets/new/")
            self.assertEqual(response["Content-Type"], "text/html; charset=utf-8")
            self.assertEqual(b"".join(response.streaming_content), b'<div id="root"></div>')
            for path in ("/api/towers/1/cabinets/new/", "/api/unknown/", "/static/web/missing.js"):
                self.assertEqual(self.client.get(path).status_code, 404)

    def test_form_api_issues_csrf_token_and_returns_validation_errors(self):
        client = Client(enforce_csrf_checks=True)
        path = "/api/blocks/new/"
        token = client.get(path).json()["csrf"]
        response = client.post(path, {"csrfmiddlewaretoken": token, "name": "Thử"}, HTTP_ORIGIN="http://testserver")
        self.assertEqual(response.status_code, 422)
        fields = {field["name"]: field for field in response.json()["props"]["fields"]}
        self.assertEqual(fields["name"]["value"], "Thử")
        self.assertTrue(fields["status"]["errors"])

        working = Status.objects.get(classification="WORKING")
        valid = {"name": "Thử", "status": working.pk, "csrfmiddlewaretoken": token}
        self.assertEqual(client.post(path, dict(valid, csrfmiddlewaretoken="wrong")).status_code, 403)
        self.assertEqual(client.post(path, valid, HTTP_ORIGIN="http://other.test").status_code, 403)
        self.assertEqual(client.put(path, HTTP_X_CSRFTOKEN=token).status_code, 405)
        self.assertFalse(Block.objects.filter(name="Thử").exists())
        saved = client.post(path, valid, HTTP_ORIGIN="http://testserver")
        self.assertEqual((saved.status_code, saved.json()["redirectTo"]), (200, "/blocks/"))

    def test_slot_context_matches_choices_and_stale_post_preserves_expected(self):
        tower = s.write_tower("Đài trùng tên")
        other_tower = s.write_tower(tower.name)
        cabinet = s.create_cabinet(tower.pk, "Tủ A", 2)
        other_cabinet = s.create_cabinet(other_tower.pk, cabinet.name, 2)
        source, _ = cabinet.slots.all()
        working = Status.objects.get(classification="WORKING")
        old = s.write_block("A", working.pk, slot_id=source.pk)
        spare = s.write_block("B", working.pk)
        prefix = f"/api/slots/{source.pk}/"

        def get_form(action):
            return self.client.get(prefix + action + "/").json()["props"]

        replace = get_form("replace")
        self.assertEqual(replace["context"]["slot"]["block"]["id"], old.pk)
        self.assertEqual([str(block["id"]) for block in replace["context"]["spares"]],
                         [key for field in replace["fields"] if field["name"] == "block"
                          for key, _ in field["choices"] if key])
        transfer = get_form("transfer")
        destinations = transfer["context"]["destinations"]
        self.assertEqual({d["towerId"] for d in destinations}, {tower.pk, other_tower.pk})
        self.assertEqual({d["cabinetId"] for d in destinations}, {cabinet.pk, other_cabinet.pk})
        self.assertNotIn(source.pk, {d["id"] for d in destinations})
        s.replace(source.pk, old.pk, spare.pk)
        response = self.client.post(prefix + "replace/", {"expected": old.pk, "block": spare.pk})
        self.assertEqual(response.status_code, 422)
        form = response.json()["props"]
        self.assertEqual(next(f for f in form["fields"] if f["name"] == "expected")["value"], str(old.pk))
        self.assertTrue(form["context"]["refreshRequired"])

    def test_delete_impact_and_duplicate_name_errors(self):
        tower = s.write_tower("Đài A")
        cabinet = s.create_cabinet(tower.pk, "Tủ A", 2)
        working = Status.objects.get(classification="WORKING")
        s.write_block("é", working.pk, slot_id=cabinet.slots.first().pk)
        duplicate = self.client.post("/api/blocks/new/", {"name": " e\u0301 ", "status": working.pk})
        self.assertEqual(duplicate.status_code, 422)
        self.assertTrue(next(f for f in duplicate.json()["props"]["fields"] if f["name"] == "name")["errors"])

        path = f"/api/towers/{tower.pk}/delete/"
        impact = self.client.get(path).json()["props"]["context"]["impact"]
        self.assertEqual(impact, {"cabinets": 1, "slots": 2, "blocks": 1})
        now = timezone.now()
        s.write_maintenance("Minh", now, now + timedelta(hours=1), "DONE", "", "", [tower.pk])
        blocked = self.client.post(path)
        self.assertEqual(blocked.status_code, 422)
        self.assertTrue(blocked.json()["props"]["context"]["blocked"])
        self.assertEqual(cabinet.slots.count(), 2)

    def test_complete_and_cancel_modes_keep_existing_event_and_inventory(self):
        ids = [s.write_tower(name).pk for name in ("Đài A", "Đài B")]
        working = Status.objects.get(classification="WORKING")
        block = s.write_block("Khối A", working.pk)
        fields = {"owner_name": "Minh", "towers": ids, "start_time": "2026-12-15T08:30",
                  "end_time": "2026-12-17T00:00", "status": "SCHEDULED"}
        created = self.client.post("/api/maintenance/new/", fields)
        path = "/api" + created.json()["redirectTo"]
        form = self.client.get(path + "edit/?mode=complete").json()["props"]
        self.assertEqual(form["context"]["lockedState"], "DONE")
        self.assertEqual(self.client.post(path + "edit/", dict(fields, owner_name="Minh An")).status_code, 200)
        response = self.client.post(path + "edit/?mode=complete", dict(fields, status="DONE", result="Đã kiểm tra"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.client.get(path).json()["props"]["statusKey"], "DONE")
        response = self.client.post(path + "status/?mode=cancel")
        self.assertEqual(response.status_code, 200)
        props = self.client.get(path).json()["props"]
        self.assertEqual((props["statusKey"], props["result"]), ("CANCELLED", "Đã kiểm tra"))
        self.assertCountEqual(props["towers"], ["Đài A", "Đài B"])
        self.assertEqual(props["owner"], "Minh An")
        self.assertEqual(Maintenance.objects.count(), 1)
        self.assertEqual(list(Block.objects.values_list("pk", "slot_id", "status_id")), [(block.pk, None, working.pk)])


@skipUnless(connection.settings_dict["TEST"]["NAME"], "Run with RADAR_TEST_SQLITE pointing to a disposable file.")
class FileBackedContentionTests(TransactionTestCase):
    def test_competing_installs_and_busy_form(self):
        tower = s.write_tower("Đài kiểm thử")
        cabinet = s.create_cabinet(tower.pk, "Tủ kiểm thử", 2)
        first, second = cabinet.slots.all()
        working = Status.objects.get(classification="WORKING")
        ids = [s.write_block(name, working.pk).pk for name in ("Dự phòng A", "Dự phòng B")]
        barrier = Barrier(2)

        def install(block_id):
            try:
                barrier.wait(timeout=5)
                response = Client().post(f"/api/slots/{first.pk}/install/", {"block": block_id})
                return block_id, response.status_code
            finally:
                connections.close_all()

        with ThreadPoolExecutor(max_workers=2) as workers:
            results = dict(workers.map(install, ids))
        self.assertCountEqual(results.values(), [200, 422])
        winner, = [block_id for block_id in ids if results[block_id] == 200]
        loser, = [block_id for block_id in ids if results[block_id] == 422]
        self.assertEqual(set(Block.objects.values_list("id", "slot_id", "status_id")),
                         {(winner, first.pk, working.pk), (loser, None, working.pk)})

        with connection.cursor() as cursor:
            timeout, = cursor.execute("PRAGMA busy_timeout").fetchone()
            cursor.execute("PRAGMA busy_timeout = 25")
        try:
            with closing(sqlite3.connect(connection.settings_dict["NAME"])) as lock:
                lock.execute("BEGIN IMMEDIATE")
                response = self.client.post(f"/api/slots/{second.pk}/install/", {"block": loser})
                self.assertEqual(response.status_code, 422)
                form = response.json()["props"]
                self.assertIn("Cơ sở dữ liệu đang bận", form["errors"][0])
                self.assertTrue(form["context"]["refreshRequired"])
        finally:
            with connection.cursor() as cursor:
                cursor.execute(f"PRAGMA busy_timeout = {timeout}")
        self.assertIsNone(Block.objects.get(pk=loser).slot_id)
