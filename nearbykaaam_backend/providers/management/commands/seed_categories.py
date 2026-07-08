import base64

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand

from providers.models import ServiceCategory


CATEGORIES = [
    ("Plumbing", "plumbing"),
    ("Electrical", "electrical"),
    ("Cleaning", "cleaning"),
    ("Carpentry", "carpentry"),
    ("Appliance Repair", "appliance-repair"),
    ("Painting", "painting"),
    ("Pest Control", "pest-control"),
    ("Beauty & Grooming", "beauty-grooming"),
]

PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB"
    "/gL+XgAAAABJRU5ErkJggg=="
)


class Command(BaseCommand):
    help = "Seed default Nearbykaaam service categories with local icon files."

    def handle(self, *args, **options):
        created = 0
        updated = 0

        for name, slug in CATEGORIES:
            category, was_created = ServiceCategory.objects.get_or_create(
                slug=slug,
                defaults={"name": name},
            )

            if category.name != name:
                category.name = name
                updated += 1

            if not category.icon:
                category.icon.save(
                    f"{slug}.png",
                    ContentFile(PNG_1X1),
                    save=False,
                )
                updated += 1

            category.save()
            if was_created:
                created += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded categories. Created: {created}. Updated: {updated}."
            )
        )
