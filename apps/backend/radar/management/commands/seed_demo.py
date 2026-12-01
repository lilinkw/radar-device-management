from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from radar import services as s
from radar.models import Block, Maintenance, State, Status, Tower


class Command(BaseCommand):
    help = "Tạo dữ liệu mẫu trong cơ sở dữ liệu trống."

    @transaction.atomic
    def handle(self, **options):
        if Tower.objects.exists() or Block.objects.exists() or Maintenance.objects.exists():
            self.stdout.write("Đã có dữ liệu. Bỏ qua tạo mẫu.")
            return
        statuses = [Status.objects.filter(classification=c).order_by("pk").first() for c in ("WORKING", "BROKEN", "OTHER")]
        if not all(statuses):
            self.stdout.write("Thiếu trạng thái ban đầu. Bỏ qua tạo mẫu.")
            return
        towers = []
        for i, name in enumerate(["An Bình", "Minh Hải", "Bình An", "Tân Phú", "Hòa Sơn"], 1):
            tower = s.write_tower(f"Đài mẫu {name}")
            towers.append(tower.pk)
            cabinet = s.create_cabinet(tower.pk, "Tủ A", 4)
            for pos, slot in enumerate(cabinet.slots.all()[:2]):
                s.write_block(f"TB-{i:02}-{pos+1:02}", statuses[(i+pos) % 3].pk, slot_id=slot.pk)
        for i in range(6):
            s.write_block(f"DP-{i+1:03}", statuses[i % 3].pk)
        today = timezone.localtime().replace(hour=8, minute=0, second=0, microsecond=0)
        for i, state in enumerate(State.values):
            start = today + timedelta(days=[2, 0, -4, -7][i])
            s.write_maintenance(["Minh", "An", "Hà", "Linh"][i], start, start+timedelta(days=1, hours=4),
                                state, "Kiểm tra thiết bị định kỳ", "Đã kiểm tra" if state == "DONE" else "",
                                towers[i:i+2])
        self.stdout.write("Đã tạo 5 đài mẫu.")
