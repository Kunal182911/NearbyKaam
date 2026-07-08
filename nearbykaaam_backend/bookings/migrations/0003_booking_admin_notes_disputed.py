from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("bookings", "0002_video_inspection"),
    ]

    operations = [
        migrations.AddField(
            model_name="booking",
            name="admin_notes",
            field=models.TextField(blank=True),
        ),
        migrations.AlterField(
            model_name="booking",
            name="status",
            field=models.CharField(
                choices=[
                    ("requested", "Requested"),
                    ("inspection_requested", "Inspection Requested"),
                    ("ongoing_inspection", "Ongoing Inspection"),
                    ("quoted", "Quoted"),
                    ("confirmed", "Confirmed"),
                    ("in_progress", "In Progress"),
                    ("completed", "Completed"),
                    ("cancelled", "Cancelled"),
                    ("disputed", "Disputed"),
                ],
                default="requested",
                max_length=32,
            ),
        ),
    ]
