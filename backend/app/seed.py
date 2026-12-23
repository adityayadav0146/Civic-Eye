from datetime import datetime
from .models import Issue, Authority

AUTHORITIES = [
    dict(city="Noida", name="Noida Authority", website="https://noidaauthorityonline.in/en", source="https://www.greentribunal.gov.in/sites/default/files/news_updates/Memo%20of%20Parties%20in%20OA%20No%2052%20of%202026%20News%20Item%20Titled%20Noida%20CEO%20Removed%20CM%20orders%20SIT%20probe%20into%20techie%E2%80%99s%20Drowning%20appearing%20in%20The%20Times%20of%20India%20dated%2020-01-2026.pdf", email="noida@noidaauthorityonline.com", contact_type="Authority contact", phone="", address="Administrative Complex, Sector 6, Noida", verified="2026-12-23"),
    dict(city="Ghaziabad", name="Ghaziabad Municipal Corporation", website="https://ghaziabadnagarnigam.in/", source="https://ghaziabadnagarnigam.in/contact-us.aspx", email="gzb.nagar.nigam@gmail.com", contact_type="General enquiries", phone="1800-1803-012 / 1533", address="Navyug Market, Opposite Old Bus Stand, Ghaziabad, Uttar Pradesh - 201001", verified="2026-12-23"),
    dict(city="Delhi", name="Municipal Corporation of Delhi", website="https://mcdonline.nic.in/", source="https://mcdonline.nic.in/portal/contactUs", email="mcd-ithelpdesk@mcd.nic.in", contact_type="IT helpdesk", phone="155305", address="Dr. S.P.M. Civic Centre, Minto Road, New Delhi - 110002", verified="2026-12-23"),
    dict(city="Gurugram", name="Municipal Corporation of Gurugram", website="https://mcg.gov.in/", source="https://mcg.gov.in/contact/office-contacts", email="cmc@mcg.gov.in", contact_type="Commissioner office", phone="1800-180-1817", address="Plot C-1, Info City, Sector 34, Gurugram", verified="2026-12-23"),
    dict(city="Greater Noida", name="Greater Noida Authority", website="https://www.investgnida.in/", source="https://www.investgnida.in/Contact_Us.aspx", email="gmurbanservices@gnida.in", contact_type="Urban services office", phone="0120-2326137", address="169 Chitvan Estate, Sector Gamma-II, Greater Noida", verified="2026-12-23"),
]
SAMPLES = [
    ("CE-1005", "Water Pipeline Leakage", "Water Leakage", "Noida", "Sector 62", "A water pipeline appears to be leaking near a public road, causing water accumulation.", "High", "In Progress", "Water Supply Department", 28.627, 77.364, "2026-12-22"),
    ("CE-1004", "Garbage Accumulation", "Garbage", "Ghaziabad", "Indirapuram", "Garbage has accumulated near a residential society entrance, creating an unhygienic environment.", "Medium", "Reported", "Sanitation Department", 28.641, 77.371, "2026-12-21"),
    ("CE-1003", "Road Damage / Potholes", "Road Damage", "Gurugram", "Sector 21", "Multiple potholes have developed on a public road, potentially affecting commuters.", "High", "Acknowledged", "Engineering / Roads Department", 28.509, 77.089, "2026-12-20"),
    ("CE-1002", "Drainage Overflow", "Drainage", "Delhi", "Lajpat Nagar", "A drainage channel appears to be overflowing near a public pedestrian area.", "Critical", "In Progress", "Drainage / Sewerage Department", 28.567, 77.243, "2026-12-19"),
    ("CE-1001", "Broken Streetlight", "Streetlight", "Greater Noida", "Sector Alpha", "A streetlight is reportedly not functioning, reducing visibility in the area during nighttime.", "Medium", "Resolved", "Electrical / Streetlight Department", 28.469, 77.507, "2026-12-16"),
]

def seed(db):
    if not db.query(Authority).first():
        portals = {"Noida":"https://noidaauthorityonline.in/en",
            "Ghaziabad":"https://ghaziabadnagarnigam.in/helpline.aspx",
            "Delhi":"https://mcdonline.nic.in/portal/feedback",
            "Gurugram":"https://mcg.gov.in/",
            "Greater Noida":"https://investgnida.in/myGNIDAServices/CitizenServices/Citizen_Services.aspx"}
        db.add_all(Authority(**a, portal=portals[a["city"]]) for a in AUTHORITIES)
    if not db.query(Issue).first():
        names = {a["city"]: a["name"] for a in AUTHORITIES}
        for ident, title, category, city, locality, desc, severity, status, dept, lat, lon, date in SAMPLES:
            timeline = [{"status": "Reported", "date": date, "note": "Fictional demonstration report"}]
            if status != "Reported":
                timeline.append({"status": status, "date": date, "note": "Demonstration status"})
            db.add(Issue(id=ident, title=title, category=category, city=city, locality=locality,
                description=desc, severity=severity, status=status, authority=names[city],
                department=dept, latitude=lat, longitude=lon, reported=datetime.fromisoformat(date),
                demo=True, timeline=timeline))
    db.commit()
