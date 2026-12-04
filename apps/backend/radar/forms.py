from django import forms
from .models import Block, Classification, Slot, State, Status, Tower


class Named(forms.Form):
    name = forms.CharField(label="Tên", max_length=150)


class BlockForm(Named):
    status = forms.ModelChoiceField(label="Trạng thái", queryset=Status.objects.all())


class StatusForm(Named):
    name = forms.CharField(label="Tên trạng thái", max_length=100)
    classification = forms.ChoiceField(label="Phân loại", choices=Classification.choices)
    color = forms.RegexField(label="Màu hiển thị", regex=r"^#[a-fA-F0-9]{6}$", initial="#14745B",
                            widget=forms.TextInput(attrs={"type": "color"}))


class Capacity(forms.Form):
    capacity = forms.IntegerField(label="Số vị trí", min_value=1)


class CabinetForm(Named, Capacity):
    pass


class MoveCabinet(forms.Form):
    tower = forms.ModelChoiceField(label="Đài tiếp nhận", queryset=Tower.objects.filter(archived_at=None))

    def __init__(self, *args, source_tower_id, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["tower"].queryset = self.fields["tower"].queryset.exclude(pk=source_tower_id)


class Spare(forms.Form):
    block = forms.ModelChoiceField(label="Khối hoạt động trong kho",
                                   queryset=Block.objects.filter(slot=None, status__classification="WORKING"))


class Occupied(forms.Form):
    expected = forms.IntegerField(widget=forms.HiddenInput)


class Replacement(Occupied, Spare):
    pass


class Transfer(Occupied):
    destination = forms.ModelChoiceField(label="Vị trí trống", queryset=Slot.objects.filter(
        block=None, cabinet__tower__archived_at=None).select_related("cabinet__tower"))

    def __init__(self, *args, source_slot_id, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["destination"].queryset = self.fields["destination"].queryset.exclude(pk=source_slot_id)


class EventForm(forms.Form):
    towers = forms.ModelMultipleChoiceField(label="Đài radar", queryset=Tower.objects.filter(archived_at=None),
                                           widget=forms.CheckboxSelectMultiple)
    owner_name = forms.CharField(label="Người phụ trách", max_length=150)
    start_time = forms.DateTimeField(label="Bắt đầu", widget=forms.DateTimeInput(format="%Y-%m-%dT%H:%M",
                                                                                attrs={"type": "datetime-local"}))
    end_time = forms.DateTimeField(label="Kết thúc", widget=forms.DateTimeInput(format="%Y-%m-%dT%H:%M",
                                                                               attrs={"type": "datetime-local"}))
    status = forms.ChoiceField(label="Trạng thái", choices=State.choices)
    description = forms.CharField(label="Nội dung", required=False, widget=forms.Textarea(attrs={"rows": 3}))
    result = forms.CharField(label="Kết quả", required=False, widget=forms.Textarea(attrs={"rows": 3}))


class EventCompletion(forms.Form):
    result = forms.CharField(label="Kết quả bảo trì", required=False)


class EventStatus(forms.Form):
    status = forms.ChoiceField(label="Trạng thái", choices=State.choices)
