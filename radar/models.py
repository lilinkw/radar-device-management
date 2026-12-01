from django.core.validators import RegexValidator
from django.db import models
from django.db.models import Q, F


class Classification(models.TextChoices):
    WORKING = "WORKING", "Hoạt động"
    BROKEN = "BROKEN", "Hỏng"
    OTHER = "OTHER", "Khác"


class State(models.TextChoices):
    SCHEDULED = "SCHEDULED", "Đã lên lịch"
    IN_PROGRESS = "IN_PROGRESS", "Đang thực hiện"
    DONE = "DONE", "Hoàn thành"
    CANCELLED = "CANCELLED", "Đã hủy"


class Tower(models.Model):
    name = models.CharField(max_length=150)
    archived_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "radar_towers"


class Cabinet(models.Model):
    tower = models.ForeignKey(Tower, models.PROTECT, related_name="cabinets", db_column="radar_tower_id")
    name = models.CharField(max_length=150)
    display_order = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.tower} / {self.name}"

    class Meta:
        db_table = "cabinets"
        ordering = ["tower_id", "display_order"]
        constraints = [
            models.UniqueConstraint(fields=["tower", "display_order"], name="cabinet_order"),
            models.CheckConstraint(condition=Q(display_order__gte=1), name="positive_order"),
        ]


class Slot(models.Model):
    cabinet = models.ForeignKey(Cabinet, models.PROTECT, related_name="slots")
    position = models.PositiveIntegerField()

    def __str__(self):
        return f"{self.cabinet} / Vị trí {self.position}"

    class Meta:
        db_table = "cabinet_slots"
        ordering = ["cabinet", "position"]
        constraints = [
            models.UniqueConstraint(fields=["cabinet", "position"], name="cabinet_position"),
            models.CheckConstraint(condition=Q(position__gte=1), name="positive_position"),
        ]


class Status(models.Model):
    name = models.CharField(max_length=100, unique=True)
    classification = models.CharField(max_length=7, choices=Classification)
    color = models.CharField(max_length=7, validators=[RegexValidator(r"^#[0-9a-fA-F]{6}$", "Màu không hợp lệ.")])
    is_default = models.BooleanField(default=False)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "block_statuses"
        constraints = [
            models.UniqueConstraint(fields=["is_default"], condition=Q(is_default=True), name="one_default"),
            models.CheckConstraint(condition=Q(is_default=False) | Q(classification="OTHER"), name="default_other"),
            models.CheckConstraint(condition=Q(classification__in=Classification.values), name="valid_class"),
        ]


class Block(models.Model):
    name = models.CharField(max_length=150, unique=True)
    status = models.ForeignKey(Status, models.PROTECT)
    slot = models.OneToOneField(Slot, models.PROTECT, null=True, blank=True)

    def __str__(self):
        return self.name

    class Meta:
        db_table = "blocks"


class Maintenance(models.Model):
    towers = models.ManyToManyField(Tower, through="MaintenanceTower")
    owner_name = models.CharField(max_length=150)
    start_time = models.DateTimeField(db_index=True)
    end_time = models.DateTimeField(db_index=True)
    status = models.CharField(max_length=12, choices=State)
    description = models.TextField(blank=True)
    result = models.TextField(blank=True)

    class Meta:
        db_table = "maintenances"
        constraints = [
            models.CheckConstraint(condition=Q(end_time__gt=F("start_time")), name="valid_range"),
            models.CheckConstraint(condition=Q(status__in=State.values), name="valid_state"),
        ]


class MaintenanceTower(models.Model):
    maintenance = models.ForeignKey(Maintenance, models.PROTECT)
    tower = models.ForeignKey(Tower, models.PROTECT, db_column="radar_tower_id")

    class Meta:
        db_table = "maintenance_towers"
        constraints = [models.UniqueConstraint(fields=["maintenance", "tower"], name="one_association")]
