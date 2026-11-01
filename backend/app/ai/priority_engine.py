"""
Priority Recommendation Engine — transparent rule-based system.
IMPORTANT: This engine RECOMMENDS priority. It never makes final decisions.
All recommendations can be overridden by authorized humans with recorded reason.
"""

import re
from typing import Dict, Any, List, Tuple


class PriorityEngine:
    """
    Transparent rule-based priority engine that analyzes civic issue triggers,
    domain categories, and citizen sentiment scores to recommend response urgency.

    DISCLOSURE:
    This engine RECOMMENDS priority for administrative routing.
    Authorized government officers or administrators always retain authority to override.
    """

    # CRITICAL: Imminent threat to life, health, or critical infrastructure
    CRITICAL_TRIGGERS: List[Tuple[str, str]] = [
        ("life-threatening", "Life-threatening hazard reported"),
        ("fatal", "Fatal danger or casualty risk"),
        ("death", "Death or mortality risk reported"),
        ("fire", "Active fire or severe combustion danger"),
        ("electrocution", "Direct electrocution hazard identified"),
        ("gas leak", "Toxic or combustible gas leak reported"),
        ("flooding homes", "Inundation of residential dwellings"),
        ("building collapse", "Structural building or wall collapse"),
        ("sewage in drinking water", "Contamination of fresh drinking water with sewage"),
        ("explosion", "Transformer explosion or blast incident"),
        ("live wire", "Exposed live high-voltage electrical conductor"),
        ("asphyxiation", "Asphyxiation or poisonous gas accumulation"),
        ("food poisoning", "Mid-day meal toxic food poisoning outbreak"),
        ("sinkhole", "Major road sinkhole posing collapse hazard"),
    ]

    # HIGH: Severe disruption of basic civic utilities, safety threats, or medical urgency
    HIGH_TRIGGERS: List[Tuple[str, str]] = [
        ("power outage", "Complete electrical blackout or power outage"),
        ("no water supply", "Total absence of drinking water supply"),
        ("road accident", "Road accident or vehicular collision"),
        ("sewage overflow", "Open sewage overflow onto streets or residences"),
        ("hospital no medicine", "Critical hospital shortage of emergency drugs"),
        ("school building crack", "Severe structural cracks in active school facility"),
        ("harassment", "Public street harassment or stalking reported"),
        ("theft", "Armed theft, burglary, or criminal activity"),
        ("broken traffic signal", "Non-functional traffic signal at major junction"),
        ("contaminated water", "Contaminated tap water with illness outbreak"),
        ("blackout", "Protracted community-wide power blackout"),
        ("ambulance delay", "Emergency ambulance delayed during trauma"),
        ("oxygen cylinders empty", "Critical oxygen cylinder shortage"),
        ("stray dogs biting", "Aggressive stray animal bite attacks"),
    ]

    # MEDIUM: Routine infrastructure defects, service delays, or cleanliness complaints
    MEDIUM_TRIGGERS: List[Tuple[str, str]] = [
        ("pothole", "Pothole or surface road damage"),
        ("garbage not collected", "Accumulation of uncollected municipal garbage"),
        ("streetlight broken", "Defective or non-functional streetlight"),
        ("bus overcrowded", "Overcrowded public transit service"),
        ("teacher absent", "Absenteeism of teaching staff in school"),
        ("application pending", "Administrative application delayed in processing"),
        ("certificate delay", "Delayed delivery of official civic certificates"),
        ("dirty hospital", "Cleanliness issues in general hospital ward"),
        ("low water pressure", "Low tap water pressure on upper floors"),
        ("bus late", "Chronic public bus delay on scheduled route"),
        ("billing issues", "Disputed municipal utility meter billing"),
        ("foul stench", "Offensive odor from waste or open drain"),
    ]

    # LOW: General suggestions, aesthetic feedback, or inquiries
    LOW_TRIGGERS: List[Tuple[str, str]] = [
        ("suggestion", "Civic improvement suggestion"),
        ("tree planting", "Environmental beautification request"),
        ("feedback", "User interface or portal feedback"),
        ("inquiry", "General inquiry regarding civic procedures"),
        ("timings", "Information request on facility opening hours"),
        ("appreciation", "Citizen appreciation note"),
    ]

    RECOMMENDATION_NOTE: str = (
        "AI recommendation only — final priority set by authorized officer/administrator"
    )

    def recommend(
        self, text: str, category: str, sentiment_result: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Evaluate civic complaint narrative, predicted category, and sentiment analysis
        to calculate priority recommendation with transparent human-readable reasoning.

        :param text: Full complaint narrative (title + description).
        :param category: Classified civic category string.
        :param sentiment_result: Dict output from SentimentAnalyzer.
        :return: Dict containing priority, score, triggered_rules, reasoning, confidence, note.
        """
        text_lower = (text or "").lower()
        triggered_rules: List[str] = []
        base_score = 0.0

        # Phase 1: Check CRITICAL triggers
        critical_matches: List[str] = []
        for trigger, desc in self.CRITICAL_TRIGGERS:
            pattern = r"\b" + re.escape(trigger) + r"\b"
            if re.search(pattern, text_lower):
                critical_matches.append(desc)
                triggered_rules.append(f"CRITICAL TRIGGER: {desc} (matched '{trigger}')")

        # Phase 2: Check HIGH triggers
        high_matches: List[str] = []
        for trigger, desc in self.HIGH_TRIGGERS:
            pattern = r"\b" + re.escape(trigger) + r"\b"
            if re.search(pattern, text_lower):
                high_matches.append(desc)
                triggered_rules.append(f"HIGH TRIGGER: {desc} (matched '{trigger}')")

        # Phase 3: Check MEDIUM triggers
        medium_matches: List[str] = []
        for trigger, desc in self.MEDIUM_TRIGGERS:
            pattern = r"\b" + re.escape(trigger) + r"\b"
            if re.search(pattern, text_lower):
                medium_matches.append(desc)
                triggered_rules.append(f"MEDIUM TRIGGER: {desc} (matched '{trigger}')")

        # Phase 4: Check LOW triggers
        low_matches: List[str] = []
        for trigger, desc in self.LOW_TRIGGERS:
            pattern = r"\b" + re.escape(trigger) + r"\b"
            if re.search(pattern, text_lower):
                low_matches.append(desc)
                triggered_rules.append(f"LOW TRIGGER: {desc} (matched '{trigger}')")

        # Sentiment urgency booster
        sentiment_label = sentiment_result.get("sentiment", "neutral")
        sentiment_score = sentiment_result.get("score", 0.0)
        urgency_flag = sentiment_result.get("urgency_detected", False)

        if urgency_flag and not critical_matches:
            triggered_rules.append(
                "SENTIMENT BOOST: High urgency markers detected in narrative phrasing"
            )

        # Phase 5: Determine Priority Level & Scoring
        priority: str
        confidence: float

        if critical_matches:
            priority = "critical"
            base_score = 90.0 + min(len(critical_matches) * 3.0, 10.0)
            confidence = 0.95
        elif high_matches or (urgency_flag and category in {"Healthcare", "Public Safety", "Electricity", "Water Supply"}):
            priority = "high"
            base_score = 70.0 + min(len(high_matches) * 4.0, 15.0)
            if urgency_flag:
                base_score += 5.0
            confidence = 0.88
        elif medium_matches or urgency_flag or (sentiment_score < -0.4 and category not in {"Other"}):
            priority = "medium"
            base_score = 45.0 + min(len(medium_matches) * 5.0, 15.0)
            if sentiment_score < -0.5:
                base_score += 5.0
            confidence = 0.82
        elif low_matches or category == "Other":
            priority = "low"
            base_score = 20.0 + min(len(low_matches) * 5.0, 10.0)
            confidence = 0.85
        else:
            # Default fallback tier based on category severity
            if category in {"Public Safety", "Healthcare"}:
                priority = "medium"
                base_score = 50.0
                confidence = 0.70
                triggered_rules.append("CATEGORY BASELINE: Healthcare/Safety default tier")
            else:
                priority = "low"
                base_score = 30.0
                confidence = 0.72
                triggered_rules.append("CATEGORY BASELINE: General routine grievance tier")

        # Explicit impact and persistence signals improve triage transparency.
        impact_match = re.search(
            r"\b(\d{1,6})\s+(?:people|residents|households|families|students|patients|homes)\b",
            text_lower,
        )
        affected_count = int(impact_match.group(1)) if impact_match else 0
        if affected_count >= 100:
            triggered_rules.append(f"IMPACT RULE: Approximately {affected_count} people/households affected")
            if priority in ("low", "medium"):
                priority = "high"
                confidence = max(confidence, 0.78)

        duration_match = re.search(
            r"\b(?:for\s+)?(?:the past\s+|over\s+|more than\s+)?(\d+)\s*(hours?|days?|weeks?|months?)\b",
            text_lower,
        )
        duration_hours = 0
        if duration_match:
            amount = int(duration_match.group(1))
            unit = duration_match.group(2)
            duration_hours = amount * (1 if unit.startswith("hour") else 24 if unit.startswith("day") else 168 if unit.startswith("week") else 720)
        if duration_hours >= 72:
            triggered_rules.append(f"DURATION RULE: Service issue reported for approximately {duration_hours // 24} days")
            if priority == "low":
                priority = "medium"
                confidence = max(confidence, 0.74)
        if duration_hours >= 14 * 24 and priority != "critical":
            priority = "high"
            confidence = max(confidence, 0.78)

        # Cap score between 0.0 and 100.0
        final_score = round(max(0.0, min(100.0, base_score)), 1)

        # Phase 6: Synthesize Human-Readable Transparent Reasoning
        reasoning_lines: List[str] = []
        reasoning_lines.append(
            f"Recommended priority is '{priority.upper()}' (numerical severity score: {final_score}/100)."
        )

        if critical_matches:
            reasoning_lines.append(
                f"Critical life-safety indicators detected: {'; '.join(critical_matches[:2])}."
            )
        elif high_matches:
            reasoning_lines.append(
                f"High civic disruption indicators detected: {'; '.join(high_matches[:2])}."
            )
        elif medium_matches:
            reasoning_lines.append(
                f"Standard service defect indicators detected: {'; '.join(medium_matches[:2])}."
            )
        else:
            reasoning_lines.append(
                f"No acute emergency keywords detected; complaint classified under standard '{category}' handling."
            )

        if urgency_flag:
            reasoning_lines.append(
                "Citizen language exhibits high urgency expressions, prompting an elevated priority recommendation."
            )

        reasoning_lines.append(
            "Note: This is an automated decision-support recommendation and may be adjusted by the assigned zonal officer."
        )

        reasoning = " ".join(reasoning_lines)

        return {
            "priority": priority,
            "score": final_score,
            "triggered_rules": triggered_rules,
            "reasoning": reasoning,
            "confidence": round(confidence, 2),
            "note": self.RECOMMENDATION_NOTE,
        }
