from io import BytesIO

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from PIL import Image, ImageDraw, ImageFont

from providers.models import ProviderProfile, ServiceCategory
from users.models import User


PROVIDERS = {
    "plumbing": [
        ("Ramesh Patil", "ramesh.patil.plumbing@nearbykaaam.local", "9876501101", "Mumbai 421002", 12, "650.00", "Licensed plumber handling leak repair, bathroom fittings, water tank lines, and emergency pipe work across Mumbai homes."),
        ("Imran Shaikh", "imran.shaikh.plumbing@nearbykaaam.local", "9876501102", "Pune 411001", 9, "600.00", "Residential plumbing specialist for concealed pipe issues, kitchen sink repairs, pressure pumps, and clean finishing work."),
        ("Mahesh Yadav", "mahesh.yadav.plumbing@nearbykaaam.local", "9876501103", "Thane 400601", 14, "700.00", "Experienced technician for society maintenance, drainage blocks, bathroom renovation plumbing, and same-day inspections."),
        ("Suresh Nair", "suresh.nair.plumbing@nearbykaaam.local", "9876501104", "Navi Mumbai 400705", 8, "550.00", "Reliable plumber for tap replacement, geyser line setup, water purifier connections, and preventive maintenance."),
    ],
    "electrical": [
        ("Kunal Chaurasiya", "kunal.chaurasiya.electrical@nearbykaaam.local", "9876501201", "Mumbai 421002", 10, "200.00", "Licensed electrician for residential and commercial wiring, circuit panels, fault tracing, and safety-compliant installations."),
        ("Amit Mishra", "amit.mishra.electrical@nearbykaaam.local", "9876501202", "Pune 411014", 11, "750.00", "Electrical contractor handling MCB upgrades, lighting layout, inverter wiring, and urgent power-failure checks."),
        ("Naveen Kumar", "naveen.kumar.electrical@nearbykaaam.local", "9876501203", "Delhi 110092", 13, "800.00", "Certified electrician for appliance points, short-circuit diagnosis, earthing work, and office electrical maintenance."),
        ("Prakash Jadhav", "prakash.jadhav.electrical@nearbykaaam.local", "9876501204", "Nagpur 440010", 7, "500.00", "Fast local electrician for fan fitting, switchboard replacement, LED installation, and wiring repairs."),
    ],
    "cleaning": [
        ("Pooja Sharma", "pooja.sharma.cleaning@nearbykaaam.local", "9876501301", "Mumbai 400064", 6, "450.00", "Deep-cleaning professional for apartments, kitchens, bathrooms, sofa shampooing, and move-in cleaning."),
        ("Meena Iyer", "meena.iyer.cleaning@nearbykaaam.local", "9876501302", "Bengaluru 560076", 8, "500.00", "Home hygiene expert offering premium floor care, glass cleaning, balcony washing, and scheduled housekeeping."),
        ("Rahul Verma", "rahul.verma.cleaning@nearbykaaam.local", "9876501303", "Noida 201301", 5, "400.00", "Cleaning team lead for office cabins, post-renovation dust removal, bathroom descaling, and sanitisation."),
        ("Farida Khan", "farida.khan.cleaning@nearbykaaam.local", "9876501304", "Hyderabad 500081", 9, "550.00", "Trusted cleaner for family homes, upholstery care, kitchen grease removal, and detailed appliance exterior cleaning."),
    ],
    "carpentry": [
        ("Vikas Pawar", "vikas.pawar.carpentry@nearbykaaam.local", "9876501401", "Pune 411038", 15, "900.00", "Skilled carpenter for wardrobes, modular kitchen repairs, door alignment, laminate work, and custom storage units."),
        ("Harish Menon", "harish.menon.carpentry@nearbykaaam.local", "9876501402", "Kochi 682024", 12, "850.00", "Furniture repair specialist handling hinges, drawers, polish touch-ups, wall shelves, and compact home solutions."),
        ("Deepak Singh", "deepak.singh.carpentry@nearbykaaam.local", "9876501403", "Jaipur 302017", 10, "700.00", "Carpenter for bed repairs, wooden partitions, study tables, door locks, and on-site measurements."),
        ("Arun Bhosale", "arun.bhosale.carpentry@nearbykaaam.local", "9876501404", "Nashik 422005", 8, "650.00", "Local carpenter for window frames, cabinet refits, plywood work, and small commercial interior jobs."),
    ],
    "appliance-repair": [
        ("Santosh Gupta", "santosh.gupta.appliance@nearbykaaam.local", "9876501501", "Mumbai 400067", 11, "700.00", "Appliance repair expert for washing machines, refrigerators, microwaves, and AC inspection with transparent estimates."),
        ("Rohit Kulkarni", "rohit.kulkarni.appliance@nearbykaaam.local", "9876501502", "Pune 411057", 9, "650.00", "Technician for fridge cooling problems, water leakage, compressor checks, and regular appliance servicing."),
        ("Mohan Das", "mohan.das.appliance@nearbykaaam.local", "9876501503", "Chennai 600042", 13, "800.00", "Experienced appliance engineer for front-load washers, ovens, dishwashers, and genuine-parts replacement."),
        ("Sameer Ansari", "sameer.ansari.appliance@nearbykaaam.local", "9876501504", "Lucknow 226010", 7, "550.00", "Quick repair support for mixers, geysers, fans, water purifiers, and basic diagnostic visits."),
    ],
    "painting": [
        ("Ajay Rathod", "ajay.rathod.painting@nearbykaaam.local", "9876501601", "Ahmedabad 380015", 14, "600.00", "Interior painter for premium wall finishes, texture paint, waterproof coating, and clean site handover."),
        ("Sanjay Sahu", "sanjay.sahu.painting@nearbykaaam.local", "9876501602", "Bhopal 462016", 10, "500.00", "Painting contractor for rental refresh, putty repair, exterior touch-ups, and color consultation."),
        ("Nitin Deshmukh", "nitin.deshmukh.painting@nearbykaaam.local", "9876501603", "Mumbai 400078", 12, "650.00", "Reliable painter for bedrooms, living rooms, metal grills, doors, and moisture treatment."),
        ("Girish Rao", "girish.rao.painting@nearbykaaam.local", "9876501604", "Bengaluru 560102", 9, "550.00", "Professional painter focused on neat masking, fast turnaround, texture walls, and low-odor paints."),
    ],
    "pest-control": [
        ("Ravi More", "ravi.more.pest@nearbykaaam.local", "9876501701", "Mumbai 400101", 9, "750.00", "Pest-control specialist for cockroach gel treatment, ant control, bedbug inspection, and safe home fumigation."),
        ("Salim Qureshi", "salim.qureshi.pest@nearbykaaam.local", "9876501702", "Pune 411028", 11, "800.00", "Certified pest technician for termite checks, kitchen treatments, society contracts, and child-safe service plans."),
        ("Manoj Tiwari", "manoj.tiwari.pest@nearbykaaam.local", "9876501703", "Delhi 110075", 8, "700.00", "Provider for mosquito, rodent, and termite prevention with follow-up visits and detailed service reports."),
        ("Joseph Fernandes", "joseph.fernandes.pest@nearbykaaam.local", "9876501704", "Goa 403001", 10, "850.00", "Pest expert for villas, restaurants, rental homes, and seasonal preventive pest management."),
    ],
    "beauty-grooming": [
        ("Anjali Verma", "anjali.verma.beauty@nearbykaaam.local", "9876501801", "Mumbai 400053", 8, "700.00", "At-home grooming specialist for facials, waxing, threading, bridal prep, and hygienic beauty services."),
        ("Neha Kapoor", "neha.kapoor.beauty@nearbykaaam.local", "9876501802", "Delhi 110018", 10, "900.00", "Professional beautician for party makeup, hair styling, skincare routines, and premium home salon visits."),
        ("Priya Nair", "priya.nair.beauty@nearbykaaam.local", "9876501803", "Bengaluru 560043", 7, "650.00", "Home salon provider for manicure, pedicure, cleanup, hair spa, and regular grooming packages."),
        ("Shreya Joshi", "shreya.joshi.beauty@nearbykaaam.local", "9876501804", "Pune 411045", 6, "600.00", "Beauty professional focused on safe products, punctual visits, grooming combos, and skin-friendly care."),
    ],
}

COLORS = ["#0f766e", "#2563eb", "#b45309", "#7c3aed", "#be123c", "#047857", "#c2410c", "#4338ca"]


def make_photo(name, color):
    image = Image.new("RGB", (320, 320), color)
    draw = ImageDraw.Draw(image)
    initials = "".join(part[0] for part in name.split()[:2]).upper()
    try:
      font = ImageFont.truetype("arial.ttf", 96)
    except OSError:
      font = ImageFont.load_default()
    box = draw.textbbox((0, 0), initials, font=font)
    draw.text(((320 - (box[2] - box[0])) / 2, (320 - (box[3] - box[1])) / 2 - 8), initials, fill="white", font=font)
    output = BytesIO()
    image.save(output, format="PNG")
    return ContentFile(output.getvalue())


class Command(BaseCommand):
    help = "Seed Indian sample providers for every service category."

    def handle(self, *args, **options):
        created = 0
        updated = 0

        for color_index, (slug, providers) in enumerate(PROVIDERS.items()):
            category = ServiceCategory.objects.get(slug=slug)
            for name, email, phone, area, experience, rate, bio in providers:
                user, user_created = User.objects.get_or_create(
                    email=email,
                    defaults={
                        "full_name": name,
                        "role": User.Role.PROVIDER,
                        "phone_number": phone,
                        "is_verified": True,
                    },
                )
                if user_created:
                    user.set_password("Provider@12345")
                    user.save(update_fields=["password"])
                    created += 1
                else:
                    user.full_name = name
                    user.role = User.Role.PROVIDER
                    user.phone_number = phone
                    user.is_verified = True
                    user.save(update_fields=["full_name", "role", "phone_number", "is_verified"])
                    updated += 1

                profile, _ = ProviderProfile.objects.get_or_create(user=user)
                profile.experience_years = experience
                profile.hourly_rate = rate
                profile.service_area = area
                profile.bio = bio
                profile.avg_rating = "4.70"
                profile.is_verified_pro = True
                if not profile.profile_photo:
                    color = COLORS[color_index % len(COLORS)]
                    profile.profile_photo.save(f"{email.split('@')[0]}.png", make_photo(name, color), save=False)
                profile.save()
                profile.categories.set([category])

        self.stdout.write(self.style.SUCCESS(f"Seeded providers. Created: {created}. Updated: {updated}."))
