from django.db import migrations


def seed(apps, schema_editor):
    status = apps.get_model("radar", "Status")
    for name, classification, color in [
        ("Hoạt động", "WORKING", "#14745B"),
        ("Hỏng", "BROKEN", "#BE4743"),
        ("Chưa xác định", "OTHER", "#697784"),
    ]:
        status.objects.create(name=name, classification=classification, color=color, is_default=classification == "OTHER")


class Migration(migrations.Migration):
    dependencies = [("radar", "0001_initial")]
    operations = [migrations.RunPython(seed, migrations.RunPython.noop)]
