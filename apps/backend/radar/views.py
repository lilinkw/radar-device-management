from django import forms
from django.contrib import messages
from django.core.exceptions import ValidationError
from django.db import IntegrityError, OperationalError
from django.db.models import Count, Q
from django.forms.models import model_to_dict
from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_GET, require_http_methods
from . import forms as ui, services as svc
from .models import Block, Cabinet, Maintenance, Slot, Status, Tower
from .presentation import block_data, form_fields, page, status_data


@never_cache
@require_http_methods(["GET", "HEAD"])
def web_app(request):
    try:
        index = (settings.WEB_DIST / "index.html").open("rb")
    except FileNotFoundError:
        return HttpResponse("Giao diện chưa được xây dựng. Chạy npm run build.", status=503)
    return FileResponse(index, content_type="text/html; charset=utf-8")


@require_GET
def dashboard(request):
    counts = Block.objects.aggregate(total=Count("pk"), working=Count("pk", filter=Q(status__classification="WORKING")),
                                     broken=Count("pk", filter=Q(status__classification="BROKEN")),
                                     other=Count("pk", filter=Q(status__classification="OTHER")))
    return page(request, "dashboard", towers=Tower.objects.filter(archived_at=None).count(), counts=counts,
                statuses=status_rows())


@require_GET
def inventory(request):
    rows = Block.objects.select_related("slot__cabinet__tower", "status").order_by("id")
    location = request.GET.get("location", "storage")
    if location != "all":
        rows = rows.filter(slot__isnull=location != "installed")
    query = request.GET.get("q", "").strip()
    if query:
        search = Q(name__icontains=query)
        if query.isascii() and query.isdigit() and len(query) <= 18:
            search |= Q(pk=int(query))
        rows = rows.filter(search)
    status = request.GET.get("status", "")
    if status.isascii() and status.isdigit() and len(status) <= 18:
        rows = rows.filter(status_id=int(status))
    items = [dict(block_data(b), location=str(b.slot) if b.slot_id else None,
                  cabinetId=b.slot.cabinet_id if b.slot_id else None) for b in rows]
    return page(request, "inventory", rows=items, location=location, q=query, status=status,
                statuses=list(Status.objects.values("id", "name")))


@require_GET
def towers(request):
    return page(request, "towers", rows=list(Tower.objects.filter(archived_at=None).annotate(
        total=Count("cabinets")).order_by("id").values("id", "name", "total")))


@require_GET
def tower(request, pk):
    row = get_object_or_404(Tower, pk=pk, archived_at=None)
    counts = {key.lower(): Count("slots__block", filter=Q(slots__block__status__classification=key))
              for key in ("WORKING", "BROKEN", "OTHER")}
    rows = row.cabinets.annotate(capacity=Count("slots"), empty=Count("slots", filter=Q(slots__block=None)), **counts)
    return page(request, "tower", name=row.name, rows=list(rows.order_by("display_order").values(
        "id", "name", "display_order", "capacity", "working", "broken", "other", "empty")))


@require_GET
def cabinet(request, pk):
    row = get_object_or_404(Cabinet.objects.select_related("tower"), pk=pk)
    return page(request, "cabinet", name=row.name, towerId=row.tower_id, towerName=row.tower.name,
                rows=[{"id": slot.pk, "position": slot.position,
                       "block": block_data(slot.block) if hasattr(slot, "block") else None}
                      for slot in row.slots.select_related("block__status")],
                spare=Block.objects.filter(slot=None, status__classification="WORKING").exists())


def status_rows():
    return [dict(status_data(s), total=s.total) for s in Status.objects.annotate(total=Count("block")).order_by("id")]


@require_GET
def statuses(request):
    return page(request, "statuses", rows=status_rows())


def editor(request, title, form_type, submit, back, initial=None, note=""):
    form = form_type(request.POST if request.method == "POST" else None, initial=initial)
    if request.method == "POST" and form.is_valid():
        try:
            result = submit(form.cleaned_data)
            messages.success(request, "Đã lưu thay đổi.")
            return JsonResponse({"redirectTo": result or back})
        except ValidationError as exc:
            if getattr(exc, "code", None) == "NOT_FOUND":
                raise Http404 from exc
            for message in exc.messages:
                form.add_error(None, message)
        except IntegrityError:
            form.add_error(None, "Dữ liệu bị trùng hoặc đã thay đổi. Vui lòng tải lại trang.")
        except OperationalError as exc:
            if "locked" not in str(exc).lower():
                raise
            form.add_error(None, "Cơ sở dữ liệu đang bận. Vui lòng thử lại.")
    return page(request, "form", http_status=422 if request.method == "POST" else 200,
                fields=form_fields(form), errors=list(form.non_field_errors()), title=title, back=back, note=note)


@require_http_methods(["GET", "POST"])
def block_edit(request, pk=None):
    row = get_object_or_404(Block, pk=pk) if pk else None
    back = f"/cabinets/{row.slot.cabinet_id}/" if row and row.slot_id else "/blocks/"

    def submit(data):
        svc.write_block(data["name"], data["status"].pk, pk)
    return editor(request, "Sửa khối" if pk else "Thêm khối vào kho", ui.BlockForm, submit, back,
                  model_to_dict(row) if row else None)


@require_http_methods(["GET", "POST"])
def status_edit(request, pk=None):
    row = get_object_or_404(Status, pk=pk) if pk else None

    def submit(data):
        svc.write_status(pk=pk, **data)
    return editor(request, "Sửa trạng thái" if pk else "Thêm trạng thái", ui.StatusForm, submit,
                  "/statuses/", model_to_dict(row) if row else None)


@require_http_methods(["GET", "POST"])
def tower_edit(request, pk=None):
    row = get_object_or_404(Tower, pk=pk) if pk else None

    def submit(data):
        saved = svc.write_tower(data["name"], pk)
        return f"/towers/{saved.pk}/"
    return editor(request, "Đổi tên đài" if pk else "Thêm đài radar", ui.Named, submit, "/towers/",
                  model_to_dict(row) if row else None)


@require_http_methods(["GET", "POST"])
def cabinet_new(request, pk):
    row = get_object_or_404(Tower, pk=pk, archived_at=None)

    def submit(data):
        cabinet = svc.create_cabinet(pk, **data)
        return f"/cabinets/{cabinet.pk}/"
    return editor(request, f"Thêm tủ · {row}", ui.CabinetForm, submit, f"/towers/{pk}/")


@require_http_methods(["GET", "POST"])
def cabinet_edit(request, pk, action):
    row = get_object_or_404(Cabinet, pk=pk)
    choices = {
        "edit": ("Đổi tên tủ", ui.Named, lambda d: svc.rename_cabinet(pk, d["name"])),
        "resize": ("Đổi số vị trí", ui.Capacity, lambda d: svc.resize(pk, d["capacity"])),
        "transfer": ("Chuyển tủ sang đài", ui.MoveCabinet, lambda d: svc.move_cabinet(pk, d["tower"].pk)),
    }
    title, form, command = choices[action]

    def submit(data):
        command(data)
    return editor(request, f"{title} · {row}", form, submit, f"/cabinets/{pk}/",
                  {"name": row.name, "capacity": row.slots.count()})


@require_http_methods(["GET", "POST"])
def deletion(request, pk, kind):
    model, label, command, back = {
        "blocks": (Block, "khối", svc.delete_block, "/blocks/"),
        "statuses": (Status, "trạng thái", svc.delete_status, "/statuses/"),
        "towers": (Tower, "đài radar", svc.delete_tower, "/towers/"),
        "cabinets": (Cabinet, "tủ", svc.delete_cabinet, "/towers/"),
    }[kind]
    row = get_object_or_404(model, pk=pk)
    note = "Các khối đang lắp sẽ trở về kho và giữ nguyên trạng thái."
    if kind == "statuses":
        note = f"{row.block_set.count()} khối sẽ chuyển sang trạng thái {Status.objects.get(is_default=True)}."
    elif kind == "blocks":
        note = "Khối này sẽ bị xóa vĩnh viễn khỏi kho."
    elif kind == "cabinets":
        back = f"/towers/{row.tower_id}/"
    return editor(request, f"Xóa {label} · {row}", forms.Form, lambda d: command(pk), back, note=note)


@require_http_methods(["GET", "POST"])
def slot_action(request, pk, action):
    slot = get_object_or_404(Slot.objects.select_related("cabinet__tower", "block"), pk=pk)
    block = getattr(slot, "block", None)
    options = {
        "create-block": ("Ghi nhận khối mới", ui.BlockForm, lambda d: svc.write_block(d["name"], d["status"].pk, slot_id=pk)),
        "install": ("Lắp khối từ kho", ui.Spare, lambda d: svc.install(pk, d["block"].pk)),
        "remove": ("Tháo khối về kho", ui.Occupied, lambda d: svc.remove(pk, d["expected"])),
        "replace": ("Thay khối", ui.Replacement, lambda d: svc.replace(pk, d["expected"], d["block"].pk)),
        "transfer": ("Chuyển khối", ui.Transfer, lambda d: svc.transfer(pk, d["expected"], d["destination"].pk)),
    }
    title, form, command = options[action]
    note = ""
    if action == "remove":
        note = "Sau khi tháo khối, tủ có thể không hoạt động đúng."
    if action == "replace":
        note = "Khối hiện tại sẽ trở về kho, giữ nguyên trạng thái."

    def submit(data):
        command(data)
    return editor(request, f"{title} · {slot}" + (f" · {block}" if block else ""), form, submit,
                  f"/cabinets/{slot.cabinet_id}/", {"expected": block.pk if block else None}, note)


@require_GET
def maintenance(request):
    return page(request, "maintenance")


@require_GET
def event(request, pk):
    row = get_object_or_404(Maintenance, pk=pk)
    return page(request, "event", owner=row.owner_name, status=row.get_status_display(),
                start=timezone.localtime(row.start_time).strftime("%d/%m/%Y %H:%M"),
                end=timezone.localtime(row.end_time).strftime("%d/%m/%Y %H:%M"),
                towers=list(row.towers.values_list("name", flat=True)), description=row.description, result=row.result)


@require_http_methods(["GET", "POST"])
def event_edit(request, pk=None):
    row = get_object_or_404(Maintenance, pk=pk) if pk else None

    def submit(data):
        ids = [t.pk for t in data.pop("towers")]
        saved = svc.write_maintenance(pk=pk, tower_ids=ids, **data)
        return f"/maintenance/{saved.pk}/"
    return editor(request, "Cập nhật bảo trì" if pk else "Lên lịch bảo trì", ui.EventForm, submit,
                  "/maintenance/", model_to_dict(row) if row else None)


@require_GET
def feed(request):
    try:
        start, end = (parse_datetime(request.GET.get(k, "")) for k in ("start", "end"))
        if not start or not end or not timezone.is_aware(start) or not timezone.is_aware(end) or start >= end:
            raise ValueError
    except ValueError:
        return JsonResponse({"error": "Khoảng thời gian không hợp lệ."}, status=400)
    colors = {"DONE": "#14745B", "CANCELLED": "#687787", "IN_PROGRESS": "#995F12", "SCHEDULED": "#345CA3"}
    events = Maintenance.objects.filter(start_time__lt=end, end_time__gt=start).prefetch_related("towers")
    return JsonResponse([{"id": e.pk, "title": f"{e.owner_name} · " + ", ".join(str(t) for t in e.towers.all()),
                          "start": e.start_time.isoformat(), "end": e.end_time.isoformat(), "allDay": False,
                          "color": colors[e.status], "url": f"/maintenance/{e.pk}/"} for e in events], safe=False)


@require_http_methods(["GET", "POST"])
def event_status(request, pk):
    row = get_object_or_404(Maintenance, pk=pk)

    def submit(data):
        svc.set_maintenance_status(pk, data["status"])
    return editor(request, f"Đổi trạng thái bảo trì · {row.owner_name}", ui.EventStatus, submit,
                  f"/maintenance/{pk}/", {"status": row.status})
