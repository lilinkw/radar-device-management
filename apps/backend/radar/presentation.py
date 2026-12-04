from django import forms
from django.contrib import messages
from django.middleware.csrf import get_token
from django.http import JsonResponse
from django.utils.cache import add_never_cache_headers


def page(request, screen, *, http_status=200, **props):
    payload = {"screen": screen, "props": props,
               "messages": [str(message) for message in messages.get_messages(request)]}
    if screen == "form":
        payload["csrf"] = get_token(request)
    response = JsonResponse(payload, status=http_status)
    add_never_cache_headers(response)
    return response


def status_data(status):
    return {"id": status.pk, "name": status.name, "color": status.color,
            "classification": status.classification, "label": status.get_classification_display(),
            "isDefault": status.is_default}


def block_data(block):
    return {"id": block.pk, "name": block.name, "status": status_data(block.status)}


def form_fields(form):
    """Expose the same widget values, choices and validation errors used by Django."""
    fields = []
    for bound in form:
        widget = bound.field.widget
        value = widget.format_value(bound.value())
        field = {"name": bound.html_name, "label": bound.label, "required": bound.field.required,
                 "value": value, "errors": list(bound.errors),
                 "maxLength": widget.attrs.get("maxlength"), "min": widget.attrs.get("min")}
        if isinstance(widget, forms.Select) or isinstance(widget, forms.CheckboxSelectMultiple):
            field["type"] = "checkboxes" if widget.allow_multiple_selected else "select"
            field["choices"] = [(str(key), str(label)) for key, label in widget.choices]
            if field["type"] == "select":
                field["value"] = next(iter(value), "")
        elif isinstance(widget, forms.Textarea):
            field["type"] = "textarea"
        else:
            field["type"] = widget.input_type
        fields.append(field)
    return fields


def slot_location(slot):
    return {"id": slot.pk, "position": slot.position, "cabinetId": slot.cabinet_id,
            "cabinetName": slot.cabinet.name, "towerId": slot.cabinet.tower_id,
            "towerName": slot.cabinet.tower.name}



def snapshot_choices(field, queryset):
    records = list(queryset)
    choices = [("", field.empty_label)] if field.empty_label is not None else []
    field.widget.choices = choices + [(record.pk, field.label_from_instance(record)) for record in records]
    return records
