from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion
import uuid


class Migration(migrations.Migration):
    dependencies = [
        ("bookings", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="booking",
            name="live_estimate",
            field=models.JSONField(blank=True, null=True),
        ),
        migrations.CreateModel(
            name="VideoInspection",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("room_id", models.UUIDField(default=uuid.uuid4, unique=True)),
                ("status", models.CharField(choices=[("requested", "Requested"), ("ongoing", "Ongoing"), ("completed", "Completed"), ("skipped", "Skipped")], default="requested", max_length=20)),
                ("started_at", models.DateTimeField(blank=True, null=True)),
                ("ended_at", models.DateTimeField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("booking", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="video_inspection", to="bookings.booking")),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
    ]
