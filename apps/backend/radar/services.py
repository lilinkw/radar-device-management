import unicodedata
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Max
from .models import Block, Cabinet, Maintenance, MaintenanceTower, Slot, Status, Tower


class DomainError(ValidationError):
    pass


def require(test, code, message):
    if not test:
        raise DomainError(message, code=code)


def save(record):
    record.full_clean()
    record.save()
    return record


def get(model, pk, **filters):
    try:
        return model.objects.get(pk=pk, **filters)
    except model.DoesNotExist:
        raise DomainError("Bản ghi không còn tồn tại. Vui lòng tải lại trang.", code="NOT_FOUND") from None


def empty_slot(pk):
    slot = get(Slot, pk, cabinet__tower__archived_at=None)
    require(not Block.objects.filter(slot=slot).exists(), "SLOT_OCCUPIED", "Vị trí đã có khối.")
    return slot


def working(block):
    require(block.status.classification == "WORKING", "NOT_WORKING", "Chỉ có thể lắp hoặc chuyển khối hoạt động.")


def spare(pk):
    block = get(Block, pk)
    require(block.slot_id is None, "NOT_IN_STORAGE", "Khối không còn trong kho.")
    working(block)
    return block


def occupant(slot_id, expected_id):
    block = get(Block, expected_id)
    require(block.slot_id == slot_id, "SOURCE_CHANGED", "Khối tại vị trí này đã thay đổi. Vui lòng tải lại.")
    return block


@transaction.atomic
def write_block(name, status_id, pk=None, slot_id=None):
    block = get(Block, pk) if pk else Block(slot=empty_slot(slot_id) if slot_id else None)
    block.name = unicodedata.normalize("NFC", name.strip())
    block.status = get(Status, status_id)
    return save(block)


@transaction.atomic
def delete_block(pk):
    block = get(Block, pk)
    require(block.slot_id is None, "NOT_IN_STORAGE", "Hãy tháo khối về kho trước khi xóa.")
    block.delete()


def assign(block, slot):
    block.slot = slot
    block.save(update_fields=["slot"])


@transaction.atomic
def install(slot_id, block_id):
    assign(spare(block_id), empty_slot(slot_id))


@transaction.atomic
def remove(slot_id, expected_id):
    assign(occupant(slot_id, expected_id), None)


@transaction.atomic
def replace(slot_id, expected_id, block_id):
    old = occupant(slot_id, expected_id)
    incoming = spare(block_id)
    assign(old, None)
    assign(incoming, get(Slot, slot_id))


@transaction.atomic
def transfer(slot_id, expected_id, destination):
    block = occupant(slot_id, expected_id)
    working(block)
    require(slot_id != destination, "SAME_DESTINATION", "Chọn một vị trí khác.")
    assign(block, empty_slot(destination))


@transaction.atomic
def write_status(name, classification, color, pk=None):
    status = get(Status, pk) if pk else Status()
    require(not status.is_default or classification == "OTHER", "DEFAULT_PROTECTED", "Phân loại mặc định phải là Khác.")
    status.name, status.classification, status.color = name.strip(), classification, color
    return save(status)


@transaction.atomic
def delete_status(pk):
    status = get(Status, pk)
    require(not status.is_default, "DEFAULT_PROTECTED", "Không thể xóa trạng thái mặc định.")
    Block.objects.filter(status=status).update(status=Status.objects.get(is_default=True))
    status.delete()


@transaction.atomic
def write_tower(name, pk=None):
    tower = get(Tower, pk, archived_at=None) if pk else Tower()
    tower.name = name.strip()
    return save(tower)


def next_order(tower):
    return (tower.cabinets.aggregate(last=Max("display_order"))["last"] or 0) + 1


@transaction.atomic
def create_cabinet(tower_id, name, capacity):
    tower = get(Tower, tower_id, archived_at=None)
    cabinet = save(Cabinet(name=name.strip(), tower=tower, display_order=next_order(tower)))
    resize(cabinet.pk, capacity)
    return cabinet


@transaction.atomic
def resize(pk, capacity):
    cabinet = get(Cabinet, pk, tower__archived_at=None)
    require(capacity >= 1, "INVALID_CAPACITY", "Tủ phải có ít nhất một vị trí.")
    count = cabinet.slots.count()
    if capacity > count:
        Slot.objects.bulk_create([Slot(cabinet=cabinet, position=i) for i in range(count+1, capacity+1)])
    elif capacity < count:
        tail = cabinet.slots.filter(position__gt=capacity)
        require(not tail.filter(block__isnull=False).exists(), "CAPACITY_OCCUPIED", "Vị trí cần bỏ vẫn có khối.")
        tail.delete()


@transaction.atomic
def rename_cabinet(pk, name):
    cabinet = get(Cabinet, pk, tower__archived_at=None)
    cabinet.name = name.strip()
    return save(cabinet)


@transaction.atomic
def move_cabinet(pk, destination):
    cabinet = get(Cabinet, pk, tower__archived_at=None)
    tower = get(Tower, destination, archived_at=None)
    require(cabinet.tower_id != destination, "SAME_DESTINATION", "Chọn đài khác.")
    cabinet.tower, cabinet.display_order = tower, next_order(tower)
    return save(cabinet)


@transaction.atomic
def delete_cabinet(pk):
    cabinet = get(Cabinet, pk)
    Block.objects.filter(slot__cabinet=cabinet).update(slot=None)
    cabinet.slots.all().delete()
    cabinet.delete()


@transaction.atomic
def delete_tower(pk):
    tower = get(Tower, pk, archived_at=None)
    require(not tower.maintenance_set.exists(), "TOWER_REFERENCED", "Đài có lịch bảo trì. Không thể xóa.")
    for cabinet in tower.cabinets.all():
        delete_cabinet(cabinet.pk)
    tower.delete()


@transaction.atomic
def write_maintenance(owner_name, start_time, end_time, status, description, result, tower_ids, pk=None):
    ids = set(tower_ids)
    require(ids and Tower.objects.filter(pk__in=ids, archived_at=None).count() == len(ids),
            "TOWER_REQUIRED", "Chọn ít nhất một đài đang sử dụng.")
    require(end_time > start_time, "INVALID_RANGE", "Ngày kết thúc phải sau ngày bắt đầu.")
    event = get(Maintenance, pk) if pk else Maintenance()
    event.owner_name, event.start_time, event.end_time = owner_name.strip(), start_time, end_time
    event.status, event.description, event.result = status, description, result
    save(event)
    MaintenanceTower.objects.filter(maintenance=event).delete()
    MaintenanceTower.objects.bulk_create([MaintenanceTower(maintenance=event, tower_id=i) for i in ids])
    return event


@transaction.atomic
def set_maintenance_status(pk, status, *, result=None):
    event = get(Maintenance, pk)
    event.status = status
    if result is not None:
        event.result = result
    return save(event)
