"""
GrievEase AI Analysis Pipeline
Orchestrates classifier, sentiment analyzer, keyword extractor, priority engine, and summarizer.
DISCLOSURE: Uses TF-IDF + Logistic Regression trained on synthetic civic complaint data.
Not trained on real government complaint records. Accuracy metrics are synthetic-set estimates.
"""

import logging
import re
from typing import Dict, Any, Optional

try:
    from .classifier import ComplaintClassifier, CATEGORY_TO_DEPARTMENT
    from .sentiment import SentimentAnalyzer
    from .keyword_extractor import KeywordExtractor
    from .priority_engine import PriorityEngine
    from .summarizer import ComplaintSummarizer
except ImportError:
    from classifier import ComplaintClassifier, CATEGORY_TO_DEPARTMENT
    from sentiment import SentimentAnalyzer
    from keyword_extractor import KeywordExtractor
    from priority_engine import PriorityEngine
    from summarizer import ComplaintSummarizer

logger = logging.getLogger("grievease.ai.pipeline")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(
        logging.Formatter("[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s")
    )
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)

# Module-level singletons initialized on import / first call
_classifier: Optional[ComplaintClassifier] = None
_sentiment_analyzer = SentimentAnalyzer()
_keyword_extractor = KeywordExtractor()
_priority_engine = PriorityEngine()
_summarizer = ComplaintSummarizer()


def _get_classifier() -> ComplaintClassifier:
    """
    Lazy-load or train singleton instance of the ComplaintClassifier.
    """
    global _classifier
    if _classifier is None:
        logger.info("Initializing GrievEase ComplaintClassifier singleton...")
        _classifier = ComplaintClassifier.load_or_train()
    return _classifier


def analyze_complaint(title: str, description: str) -> Dict[str, Any]:
    """
    Execute full end-to-end AI analysis for a submitted civic complaint.

    1. Combine title & description into unified text.
    2. Run category classifier (TF-IDF + Logistic Regression).
    3. Run sentiment & urgency analyzer (Lexicon + VADER).
    4. Extract key domain keywords.
    5. Extract structured entities (locations, dates/times, phone, currency).
    6. Run priority recommendation engine.
    7. Generate extractive summary.
    8. Retrieve target municipal department.
    9. Compute blended confidence score.
    10. Compile comprehensive reasoning and audit disclosure.

    :param title: Citizen complaint headline/title.
    :param description: Detailed citizen complaint narrative.
    :return: Standardized analysis payload dict.
    """
    title_str = (title or "").strip()
    desc_str = (description or "").strip()

    # Step 1: Combine text narrative
    if title_str and desc_str:
        full_text = f"{title_str}. {desc_str}"
    elif desc_str:
        full_text = desc_str
    elif title_str:
        full_text = title_str
    else:
        full_text = ""

    # Step 2: Run classifier
    classifier = _get_classifier()
    clf_res = classifier.predict(full_text)
    model_category = clf_res["category"]
    confidence = clf_res["confidence"]
    probabilities = clf_res["probabilities"]

    # Transparent civic vocabulary rules complement the statistical model.
    # Require multiple distinct matches before they can change a prediction.
    rule_terms = {
        "Water Supply": ("water", "pipeline", "tap", "tanker", "sewage", "drain", "leak"),
        "Electricity": ("electricity", "power outage", "blackout", "transformer", "live wire", "voltage"),
        "Roads and Infrastructure": ("road", "pothole", "bridge", "footpath", "traffic signal", "pavement"),
        "Sanitation and Waste Management": ("garbage", "waste", "sanitation", "rubbish", "dumping", "waste bin"),
        "Public Transport": ("bus", "public transport", "metro", "transit", "bus stop", "route"),
        "Education": ("school", "classroom", "teacher", "student", "textbook", "education"),
        "Healthcare": ("hospital", "clinic", "healthcare", "medical", "medicine", "ambulance"),
        "Public Safety": ("police", "fire", "hazard", "unsafe", "assault", "emergency"),
        "Administrative Services": ("certificate", "permit", "license", "pension", "property tax", "application"),
    }
    normalized = full_text.lower()
    rule_scores = {label: [term for term in terms if re.search(r"\b" + re.escape(term) + r"\b", normalized)] for label, terms in rule_terms.items()}
    rule_category = max(rule_scores, key=lambda label: len(rule_scores[label]))
    rule_hits = rule_scores[rule_category]
    category = model_category
    if len(rule_hits) >= 2 and (rule_category == model_category or confidence < 0.72):
        category = rule_category
    elif confidence < 0.25:
        category = "Other"

    # Step 3: Run sentiment analyzer
    sentiment_result = _sentiment_analyzer.analyze(full_text)

    # Step 4: Extract keywords
    keywords = _keyword_extractor.extract(full_text, top_n=8)

    # Step 5: Extract entities
    entities = _keyword_extractor.extract_entities(full_text)

    # Step 6: Run priority engine
    priority_result = _priority_engine.recommend(
        text=full_text,
        category=category,
        sentiment_result=sentiment_result,
    )
    priority = priority_result["priority"]

    # Step 7: Generate extractive summary
    summary = _summarizer.summarize(title=title_str, description=desc_str, max_sentences=2)

    # Step 8: Get suggested department from classifier mapping
    department = classifier.get_suggested_department(category)

    # Step 9: Determine overall blended confidence
    priority_conf = priority_result.get("confidence", 0.8)
    overall_confidence = round(0.65 * confidence + 0.35 * priority_conf, 2)

    # Step 10: Build transparent reasoning dictionary
    reasoning = {
        "category_reasoning": (
            f"Suggested '{category}'. TF-IDF + Logistic Regression selected '{model_category}' "
            f"at {confidence:.0%} confidence; civic vocabulary rules matched {', '.join(rule_hits) if rule_hits else 'no strong category terms'}."
        ),
        "priority_reasoning": priority_result["reasoning"],
        "sentiment_reasoning": sentiment_result["explanation"],
        "classification_note": (
            "SYNTHETIC DATA DISCLOSURE: This classifier was trained on representative "
            "synthetic civic complaint data. Results should be verified by a human officer."
        ),
        "confidence_disclosure": (
            "Classifier confidence is a score from the synthetic-data model, not measured field accuracy. "
            "Priority confidence reflects the rule engine's heuristic strength."
        ),
        "triggered_rules": priority_result["triggered_rules"],
        "category_rule_matches": rule_hits,
        "top_category_probabilities": {
            k: f"{v:.1%}"
            for k, v in sorted(probabilities.items(), key=lambda x: -x[1])[:3]
        },
    }

    # Step 11: Return consolidated payload
    return {
        "category": category,
        "suggested_department": department,
        "priority": priority,
        "suggested_priority": priority,
        "sentiment": sentiment_result["sentiment"],
        "sentiment_score": sentiment_result["score"],
        "keywords": keywords[:8],
        "entities": entities,
        "summary": summary,
        "confidence_score": overall_confidence,
        "reasoning": reasoning,
        "model_version": "grievease-ai-v1.0-synthetic",
        "fallback_used": bool(confidence < 0.25),
    }
