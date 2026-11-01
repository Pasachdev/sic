import os
import sys
import uuid
from datetime import datetime, timedelta

# Ensure application path is accessible
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, create_tables
from app.models.user import User, UserRole
from app.models.department import Department, Category
from app.models.complaint import (
    Complaint,
    ComplaintPriority,
    ComplaintStatus,
    SentimentType,
    AIAnalysis,
    ComplaintStatusHistory,
    ComplaintComment,
    ComplaintAssignment,
    ComplaintTag,
)
from app.models.notification import Notification, NotificationType
from app.models.feedback import Feedback
from app.services.auth_service import get_password_hash


def seed_database():
    """Seed database with realistic initial civic grievance data."""
    print("Creating database tables if not existing...")
    create_tables()

    db = SessionLocal()
    try:
        # Check if already seeded
        admin_check = db.query(User).filter(User.email == "admin@grievease.gov").first()
        if admin_check:
            print("Database already contains seed data. Skipping seed process.")
            return

        print("Seeding Departments...")
        dept_data = [
            {"name": "Water & Sanitation Dept", "code": "WSD", "description": "Responsible for municipal water supply, drainage, and sewerage management.", "sla_hours": 48},
            {"name": "Infrastructure Dept", "code": "INFRA", "description": "Oversees roads, bridges, pavements, and traffic infrastructure.", "sla_hours": 72},
            {"name": "Public Services Dept", "code": "PSD", "description": "Handles street lighting, solid waste management, and public parks.", "sla_hours": 48},
            {"name": "Health & Safety Dept", "code": "HSD", "description": "Regulates food hygiene, vector control, noise abatement, and health risks.", "sla_hours": 24},
            {"name": "Administrative Dept", "code": "ADMIN", "description": "General civic governance, licensing, and citizen assistance.", "sla_hours": 96},
            {"name": "Education Dept", "code": "EDU", "description": "Public schools and education services.", "sla_hours": 72},
            {"name": "Healthcare Dept", "code": "HEALTH", "description": "Public health services and healthcare facilities.", "sla_hours": 24},
            {"name": "Public Safety Dept", "code": "SAFETY", "description": "Public safety and municipal emergency concerns.", "sla_hours": 24},
            {"name": "Public Transport Dept", "code": "TRANSIT", "description": "Public transit services and infrastructure.", "sla_hours": 48},
        ]
        depts = {}
        for d in dept_data:
            dept = Department(
                name=d["name"],
                code=d["code"],
                description=d["description"],
                sla_hours=d["sla_hours"],
                is_active=True,
            )
            db.add(dept)
            db.flush()
            depts[d["code"]] = dept

        print("Seeding Categories...")
        cat_data = [
            {"name": "Water Supply", "dept": "WSD", "desc": "Water availability, quality, pipelines, and drainage"},
            {"name": "Electricity", "dept": "PSD", "desc": "Power supply, outages, and electrical hazards"},
            {"name": "Roads and Infrastructure", "dept": "INFRA", "desc": "Roads, bridges, footpaths, and traffic infrastructure"},
            {"name": "Sanitation and Waste Management", "dept": "PSD", "desc": "Waste collection, sanitation, and drainage cleanliness"},
            {"name": "Public Transport", "dept": "TRANSIT", "desc": "Buses, transit routes, and public transport access"},
            {"name": "Education", "dept": "EDU", "desc": "Public schools and education services"},
            {"name": "Healthcare", "dept": "HEALTH", "desc": "Public clinics, hospitals, and health services"},
            {"name": "Public Safety", "dept": "SAFETY", "desc": "Public hazards and safety concerns"},
            {"name": "Administrative Services", "dept": "ADMIN", "desc": "Permits, certificates, and public administration"},
            {"name": "Other", "dept": "ADMIN", "desc": "Civic complaints not covered by another category"},
        ]
        cats = {}
        for c in cat_data:
            cat = Category(
                name=c["name"],
                description=c["desc"],
                department_id=depts[c["dept"]].id,
                is_active=True,
            )
            db.add(cat)
            db.flush()
            cats[c["name"]] = cat

        print("Seeding Users...")
        # 1 Admin
        admin = User(
            email="admin@grievease.gov",
            full_name="Municipal Administrator",
            phone="+91-9876543210",
            password_hash=get_password_hash("Admin@123"),
            role=UserRole.admin,
            department_id=depts["ADMIN"].id,
            is_active=True,
        )
        db.add(admin)
        db.flush()

        # 3 Officers
        officers = []
        officer_configs = [
            ("officer1@grievease.gov", "Rajesh Kumar", "+91-9876543211", "WSD"),
            ("officer2@grievease.gov", "Priya Sharma", "+91-9876543212", "INFRA"),
            ("officer3@grievease.gov", "Amit Patel", "+91-9876543213", "PSD"),
            ("officer4@grievease.gov", "Meera Nair", "+91-9876543214", "TRANSIT"),
            ("officer5@grievease.gov", "Arjun Rao", "+91-9876543215", "EDU"),
            ("officer6@grievease.gov", "Nisha Thomas", "+91-9876543216", "HEALTH"),
            ("officer7@grievease.gov", "Kabir Singh", "+91-9876543217", "SAFETY"),
            ("officer8@grievease.gov", "Sana Khan", "+91-9876543218", "ADMIN"),
            ("officer9@grievease.gov", "Dev Patel", "+91-9876543219", "HSD"),
        ]
        for email, name, phone, dept_code in officer_configs:
            off = User(
                email=email,
                full_name=name,
                phone=phone,
                password_hash=get_password_hash("Officer@123"),
                role=UserRole.officer,
                department_id=depts[dept_code].id,
                is_active=True,
            )
            db.add(off)
            db.flush()
            officers.append(off)

        # Assign head officers
        depts["WSD"].head_officer_id = officers[0].id
        depts["INFRA"].head_officer_id = officers[1].id
        depts["PSD"].head_officer_id = officers[2].id
        depts["TRANSIT"].head_officer_id = officers[3].id
        depts["EDU"].head_officer_id = officers[4].id
        depts["HEALTH"].head_officer_id = officers[5].id
        depts["SAFETY"].head_officer_id = officers[6].id
        depts["ADMIN"].head_officer_id = officers[7].id
        depts["HSD"].head_officer_id = officers[8].id

        # 5 Citizens
        citizens = []
        for i in range(1, 6):
            cit = User(
                email=f"citizen{i}@example.com",
                full_name=f"Citizen {i}",
                phone=f"+91-981112223{i}",
                password_hash=get_password_hash("Citizen@123"),
                role=UserRole.citizen,
                is_active=True,
            )
            db.add(cit)
            db.flush()
            citizens.append(cit)

        print("Seeding 20 realistic complaints across various statuses...")
        category_aliases = {
            "Water Leakage": "Water Supply", "Sewage Overflow": "Sanitation and Waste Management",
            "Potholes & Road Damage": "Roads and Infrastructure", "Traffic Signals": "Roads and Infrastructure",
            "Street Lights": "Electricity", "Garbage & Waste": "Sanitation and Waste Management",
            "Public Park Maintenance": "Sanitation and Waste Management", "Stray Animals": "Public Safety",
            "Food Safety & Hygiene": "Healthcare", "Noise Pollution": "Public Safety",
        }
        now = datetime.utcnow()
        complaints_specs = [
            {
                "num": "GRV-20261025-0001",
                "citizen": citizens[0],
                "title": "Severe main water pipeline burst flooding 5th Cross Road",
                "desc": "Drinking water supply line cracked under road, flooding several driveways and wasting thousands of liters of clean water.",
                "loc": "5th Cross Road, Indiranagar, Ward 12",
                "cat": "Water Leakage",
                "dept": "WSD",
                "officer": officers[0],
                "prio": ComplaintPriority.critical,
                "status": ComplaintStatus.resolved,
                "days_ago": 6,
                "resolved_days_ago": 4,
                "notes": "Emergency repair crew replaced cracked ductile iron pipe section. Pressure restored.",
                "has_feedback": True,
                "feedback_rating": 5,
                "feedback_comment": "Very swift action! The water stopped flooding within hours.",
            },
            {
                "num": "GRV-20261026-0002",
                "citizen": citizens[1],
                "title": "Deep dangerous pothole near St. Mary's School gate",
                "desc": "A two-foot deep pothole has emerged right where school buses stop, posing severe accident risk to children.",
                "loc": "Opposite St. Mary School, Ring Road",
                "cat": "Potholes & Road Damage",
                "dept": "INFRA",
                "officer": officers[1],
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.resolved,
                "days_ago": 5,
                "resolved_days_ago": 3,
                "notes": "Filled with bitumen cold-mix and rolled evenly.",
                "has_feedback": True,
                "feedback_rating": 4,
                "feedback_comment": "Repaired well, hope it lasts through the upcoming rains.",
            },
            {
                "num": "GRV-20261026-0003",
                "citizen": citizens[2],
                "title": "Overflowing public waste bin causing toxic stench",
                "desc": "The municipal dumpster has not been cleared for 6 days. Stray cattle and dogs are scattering waste across the road.",
                "loc": "Sector 4 Market Square",
                "cat": "Garbage & Waste",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.resolved,
                "days_ago": 5,
                "resolved_days_ago": 2,
                "notes": "Compactor truck dispatched. Dumpster cleared and disinfected with lime powder.",
                "has_feedback": True,
                "feedback_rating": 2,
                "feedback_comment": "Took multiple calls before they finally cleared it.",
            },
            {
                "num": "GRV-20261027-0004",
                "citizen": citizens[3],
                "title": "Open manhole spewing foul sewage into residential street",
                "desc": "Choked drainage line caused raw sewage backflow. Pungent odor and health hazard for residents.",
                "loc": "Lane 3, B-Block, Defence Colony",
                "cat": "Sewage Overflow",
                "dept": "WSD",
                "officer": officers[0],
                "prio": ComplaintPriority.critical,
                "status": ComplaintStatus.in_progress,
                "days_ago": 4,
                "resolved_days_ago": None,
                "notes": "Jetting suction truck deployed on site to clear deep blockage.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261027-0005",
                "citizen": citizens[4],
                "title": "Street light pole sparking and unlit for entire avenue",
                "desc": "Loose exposed wire near base of pole sparks during drizzle. Street is pitch black at night.",
                "loc": "Mahatma Gandhi Marg, near City Hospital",
                "cat": "Street Lights",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.critical,
                "status": ComplaintStatus.assigned,
                "days_ago": 4,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261028-0006",
                "citizen": citizens[0],
                "title": "Faulty traffic light stuck on blinking amber at busy crossing",
                "desc": "Intersection signals are malfunctioning creating massive bottlenecks during morning rush hour.",
                "loc": "Clock Tower Roundabout",
                "cat": "Traffic Signals",
                "dept": "INFRA",
                "officer": officers[1],
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.under_review,
                "days_ago": 3,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261028-0007",
                "citizen": citizens[1],
                "title": "Pack of aggressive stray dogs chasing two-wheelers",
                "desc": "Around 8 stray dogs bark and chase commuters after 8 PM, caused two minor skid accidents this week.",
                "loc": "Green Glen Layout, Main Avenue",
                "cat": "Stray Animals",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.in_progress,
                "days_ago": 3,
                "resolved_days_ago": None,
                "notes": "Animal Birth Control (ABC) unit notified for inspection and vaccination.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261028-0008",
                "citizen": citizens[2],
                "title": "Loud music played through commercial amplifiers till 2 AM",
                "desc": "Rooftop pub constantly violates noise decibel limits beyond permitted hours disrupting sleep.",
                "loc": "100 Feet Road, 4th Block",
                "cat": "Noise Pollution",
                "dept": "HSD",
                "officer": None,
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.escalated,
                "days_ago": 3,
                "resolved_days_ago": None,
                "notes": "Escalated to district magistrate and local police division for joint enforcement.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261029-0009",
                "citizen": citizens[3],
                "title": "Restaurant dumping cooking grease directly into storm water drain",
                "desc": "Commercial kitchen on Ground Floor pours hot oil and solid food waste into rainwater gutter, blocking the flow.",
                "loc": "Shivaji Nagar Food Street",
                "cat": "Food Safety & Hygiene",
                "dept": "HSD",
                "officer": None,
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.ai_analysed,
                "days_ago": 2,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261029-0010",
                "citizen": citizens[4],
                "title": "Playground swing chains broken and rusty slides in public park",
                "desc": "Children's play area equipment has deteriorated with sharp metal edges exposed.",
                "loc": "Sunrise Children Park, Sector 7",
                "cat": "Public Park Maintenance",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.low,
                "status": ComplaintStatus.awaiting_citizen_response,
                "days_ago": 2,
                "resolved_days_ago": None,
                "notes": "Inspection completed. Awaiting citizen confirmation on exact swing set location inside the park.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261029-0011",
                "citizen": citizens[0],
                "title": "Muddy yellow water running from municipal tap connections",
                "desc": "For past two days, tap water is turbid with dirt particles, unsafe for drinking or washing.",
                "loc": "HSR Layout Sector 2, 14th Main",
                "cat": "Water Leakage",
                "dept": "WSD",
                "officer": officers[0],
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.reopened,
                "days_ago": 2,
                "resolved_days_ago": None,
                "notes": "Citizen reopened complaint as muddy water re-occurred after preliminary valve flushing.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261030-0012",
                "citizen": citizens[1],
                "title": "Spurious private parking fees collected on public thoroughfare",
                "desc": "Unauthorized individuals setting up barricades and extorting money for parking on municipal road.",
                "loc": "Brigade Road junction",
                "cat": None,
                "dept": "ADMIN",
                "officer": None,
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.rejected,
                "days_ago": 1,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261030-0013",
                "citizen": citizens[2],
                "title": "Collapsed footpath slab leaving deep subterranean chamber open",
                "desc": "Pedestrian granite slab gave way into utility trench. Highly unsafe for senior citizens.",
                "loc": "Koramangala 80 Feet Road",
                "cat": "Potholes & Road Damage",
                "dept": "INFRA",
                "officer": officers[1],
                "prio": ComplaintPriority.critical,
                "status": ComplaintStatus.assigned,
                "days_ago": 1,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261030-0014",
                "citizen": citizens[3],
                "title": "Dead animal carcass lying near municipal bus shelter",
                "desc": "Carcass attracting flies and causing acute hygiene nuisance next to bus stop.",
                "loc": "Hebbal Flyover Bus Stop",
                "cat": "Garbage & Waste",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.critical,
                "status": ComplaintStatus.in_progress,
                "days_ago": 1,
                "resolved_days_ago": None,
                "notes": "Emergency carcass clearance vehicle dispatched.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261030-0015",
                "citizen": citizens[4],
                "title": "Unlit dark stretch on service road leading to apartment cluster",
                "desc": "Five consecutive street lights are unserviceable, resulting in fear of muggings.",
                "loc": "Outer Ring Road Service Road, Bellandur",
                "cat": "Street Lights",
                "dept": "PSD",
                "officer": officers[2],
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.closed,
                "days_ago": 4,
                "resolved_days_ago": 2,
                "notes": "Replaced blown LED lamps and reset timer switch in junction box.",
                "has_feedback": False,
            },
            {
                "num": "GRV-20261031-0016",
                "citizen": citizens[0],
                "title": "Fallen tree branch hanging precariously above electrical cables",
                "desc": "Heavy winds fractured large oak branch that is resting on overhead cables.",
                "loc": "12th Main, HAL 2nd Stage",
                "cat": "Public Park Maintenance",
                "dept": "PSD",
                "officer": None,
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.submitted,
                "days_ago": 0,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261031-0017",
                "citizen": citizens[1],
                "title": "Persistent low water pressure in 3rd cross residential block",
                "desc": "Water supply barely reaches underground sumps. Pressure drop started 3 days ago.",
                "loc": "Jayanagar 4th Block",
                "cat": "Water Leakage",
                "dept": "WSD",
                "officer": None,
                "prio": ComplaintPriority.low,
                "status": ComplaintStatus.ai_analysed,
                "days_ago": 0,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261031-0018",
                "citizen": citizens[2],
                "title": "Illegal road-cutting by private telecom operator left unpaved",
                "desc": "Telecom contractor excavated across road for optical fiber and left trench filled with loose mud.",
                "loc": "Sarjapur Road, near Kaikondrahalli",
                "cat": "Potholes & Road Damage",
                "dept": "INFRA",
                "officer": officers[1],
                "prio": ComplaintPriority.medium,
                "status": ComplaintStatus.assigned,
                "days_ago": 0,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261031-0019",
                "citizen": citizens[3],
                "title": "Severe stagnant puddle breeding dense mosquito swarms",
                "desc": "Unfinished drainage trench accumulates dirty runoff water. Residents suffering dengue risk.",
                "loc": "Malleshwaram 7th Cross",
                "cat": "Sewage Overflow",
                "dept": "WSD",
                "officer": None,
                "prio": ComplaintPriority.high,
                "status": ComplaintStatus.submitted,
                "days_ago": 0,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
            {
                "num": "GRV-20261031-0020",
                "citizen": citizens[4],
                "title": "Broken pedestrian pelican crossing button and countdown timer",
                "desc": "Pedestrian signal does not turn red for vehicular traffic when button is pressed.",
                "loc": "Kasturba Road pedestrian crossing",
                "cat": "Traffic Signals",
                "dept": "INFRA",
                "officer": None,
                "prio": ComplaintPriority.low,
                "status": ComplaintStatus.ai_analysed,
                "days_ago": 0,
                "resolved_days_ago": None,
                "notes": None,
                "has_feedback": False,
            },
        ]

        for spec in complaints_specs:
            created_at = now - timedelta(days=spec["days_ago"], hours=2, minutes=15)
            resolved_at = (
                now - timedelta(days=spec["resolved_days_ago"], hours=1)
                if spec["resolved_days_ago"] is not None
                else None
            )

            category_name = category_aliases.get(spec["cat"], spec["cat"])
            cat_id = cats[category_name].id if category_name and category_name in cats else None
            dept_id = depts[spec["dept"]].id if spec["dept"] and spec["dept"] in depts else None
            officer_id = spec["officer"].id if spec["officer"] else None

            is_escalated = spec["status"] == ComplaintStatus.escalated
            escalation_reason = (
                "SLA breached and recurring citizen dispute over nighttime noise violations."
                if is_escalated
                else None
            )
            rejection_reason = (
                "Issue falls under traffic police traffic enforcement authority, not municipal corporation."
                if spec["status"] == ComplaintStatus.rejected
                else None
            )

            complaint = Complaint(
                complaint_number=spec["num"],
                citizen_id=spec["citizen"].id,
                title=spec["title"],
                description=spec["desc"],
                location=spec["loc"],
                category_id=cat_id,
                ai_category_id=cat_id,
                priority=spec["prio"],
                ai_priority=spec["prio"],
                status=spec["status"],
                department_id=dept_id,
                assigned_officer_id=officer_id,
                resolution_notes=spec["notes"],
                resolved_at=resolved_at,
                is_escalated=is_escalated,
                escalation_reason=escalation_reason,
                rejection_reason=rejection_reason,
                created_at=created_at,
                updated_at=resolved_at or created_at,
            )
            db.add(complaint)
            db.flush()

            # Status History
            db.add(
                ComplaintStatusHistory(
                    complaint_id=complaint.id,
                    from_status=None,
                    to_status=ComplaintStatus.submitted,
                    changed_by_id=spec["citizen"].id,
                    note="Grievance initially submitted",
                    created_at=created_at,
                )
            )

            if spec["status"] != ComplaintStatus.submitted:
                db.add(
                    ComplaintStatusHistory(
                        complaint_id=complaint.id,
                        from_status=ComplaintStatus.submitted,
                        to_status=spec["status"],
                        changed_by_id=officer_id or admin.id,
                        note=spec["notes"] or f"Transitioned to {spec['status'].value}",
                        created_at=created_at + timedelta(hours=1),
                    )
                )

            # AI Analysis record for analyzed complaints
            ai_sentiment = (
                SentimentType.urgent
                if spec["prio"] == ComplaintPriority.critical
                else (SentimentType.negative if spec["prio"] == ComplaintPriority.high else SentimentType.neutral)
            )
            ai = AIAnalysis(
                complaint_id=complaint.id,
                suggested_category=spec["cat"] or "General",
                suggested_department=depts[spec["dept"]].name if spec["dept"] else "General",
                suggested_priority=spec["prio"],
                sentiment=ai_sentiment,
                summary=spec["title"][:100],
                confidence_score=0.94,
                model_version="1.2.0",
                created_at=created_at + timedelta(minutes=2),
            )
            ai.keywords = [w.strip() for w in spec["title"].split()[:5]]
            ai.reasoning = {"nlp_model": "GrievEase AI v1.2", "confidence": 0.94}
            db.add(ai)

            # Tags
            db.add(ComplaintTag(complaint_id=complaint.id, tag="civic-grievance"))
            if spec["cat"]:
                db.add(ComplaintTag(complaint_id=complaint.id, tag=spec["cat"].lower().replace(" ", "-")))

            # Assignment record if assigned
            if officer_id and dept_id:
                db.add(
                    ComplaintAssignment(
                        complaint_id=complaint.id,
                        officer_id=officer_id,
                        assigned_by_id=admin.id,
                        department_id=dept_id,
                        note="Assigned by municipal administration",
                        created_at=created_at + timedelta(hours=1),
                    )
                )

            # Comments
            if officer_id:
                db.add(
                    ComplaintComment(
                        complaint_id=complaint.id,
                        author_id=officer_id,
                        content="Assigned inspection team dispatched to verify site conditions.",
                        is_internal=True,
                        created_at=created_at + timedelta(hours=2),
                    )
                )
                db.add(
                    ComplaintComment(
                        complaint_id=complaint.id,
                        author_id=officer_id,
                        content="We have received your grievance and remediation works are in queue.",
                        is_internal=False,
                        created_at=created_at + timedelta(hours=3),
                    )
                )

            # Feedback if flagged
            if spec.get("has_feedback"):
                db.add(
                    Feedback(
                        complaint_id=complaint.id,
                        citizen_id=spec["citizen"].id,
                        rating=spec["feedback_rating"],
                        comment=spec["feedback_comment"],
                        created_at=resolved_at + timedelta(hours=2) if resolved_at else created_at,
                    )
                )

        print("Seeding sample notifications...")
        sample_notifs = [
            (citizens[0].id, "Grievance Resolved", "Your complaint GRV-20261025-0001 has been marked resolved.", NotificationType.success),
            (citizens[1].id, "Complaint In Progress", "Field team has commenced repair for GRV-20261026-0002.", NotificationType.info),
            (officers[0].id, "Urgent Assignment", "Critical sewage complaint assigned in your jurisdiction.", NotificationType.alert),
            (officers[1].id, "SLA Warning", "Complaint GRV-20261027-0004 approaching 48 hour SLA window.", NotificationType.warning),
            (admin.id, "Escalation Alert", "Complaint GRV-20261028-0008 escalated for administrative intervention.", NotificationType.alert),
        ]
        sample_notifs.extend(
            (
                user.id,
                "Undo Test Notification",
                "Mark this notification as read, then select Undo in the confirmation to test notification undo.",
                NotificationType.info,
            )
            for user in [admin, *officers, *citizens]
        )
        for u_id, title, msg, n_type in sample_notifs:
            db.add(
                Notification(
                    user_id=u_id,
                    title=title,
                    message=msg,
                    type=n_type,
                    is_read=False,
                    created_at=now - timedelta(hours=4),
                )
            )

        db.commit()
        print("Database successfully seeded with realistic GrievEase test environment!")

    except Exception as exc:
        db.rollback()
        print(f"Error seeding database: {exc}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
