"""
Sentiment Analysis for civic complaints using rule-based + lexicon approach.
Uses VADER-inspired scoring with civic complaint domain adaptations.
No external API required.
"""

import re
import logging
from typing import Dict, Any, List, Set, Optional

logger = logging.getLogger("grievease.ai.sentiment")

# Optional VADER import as supplementary signal
_VADER_ANALYZER = None
try:
    from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
    _VADER_ANALYZER = SentimentIntensityAnalyzer()
    logger.info("vaderSentiment successfully loaded as supplementary signal.")
except ImportError:
    logger.info("vaderSentiment not installed; proceeding with civic domain rule-based lexicon.")


class SentimentAnalyzer:
    """
    Civic domain-adapted sentiment analyzer employing specialized lexicons,
    urgency triggers, intensifiers, and negation handling.
    """

    # Lexicon with domain sentiment weights [-1.0 to +1.0]
    CIVIC_LEXICON: Dict[str, float] = {
        # Positive civic signals
        "resolved": 0.8,
        "satisfied": 0.75,
        "good service": 0.7,
        "good": 0.5,
        "excellent": 0.85,
        "thank": 0.5,
        "thanks": 0.5,
        "thankful": 0.6,
        "grateful": 0.65,
        "appreciate": 0.6,
        "appreciated": 0.65,
        "fixed": 0.7,
        "prompt": 0.65,
        "helpful": 0.6,
        "clean": 0.55,
        "smooth": 0.5,
        "repaired": 0.7,
        "functioning": 0.6,
        "polite": 0.5,
        "efficient": 0.7,
        "improved": 0.6,
        "restored": 0.75,
        "safe": 0.6,
        "functional": 0.55,
        "quick": 0.5,
        "fast": 0.45,
        "responsive": 0.65,
        "courteous": 0.6,
        "satisfied": 0.7,
        "clear": 0.4,

        # Negative civic signals
        "broken": -0.7,
        "dangerous": -0.85,
        "pathetic": -0.8,
        "urgent": -0.7,
        "immediately": -0.65,
        "disaster": -0.9,
        "worst": -0.85,
        "filthy": -0.8,
        "contaminated": -0.85,
        "overflowing": -0.75,
        "hazardous": -0.85,
        "neglected": -0.75,
        "terrible": -0.8,
        "disgusting": -0.8,
        "awful": -0.75,
        "horrible": -0.8,
        "suffering": -0.8,
        "unbearable": -0.85,
        "leakage": -0.6,
        "leaking": -0.6,
        "collapsed": -0.85,
        "blocked": -0.6,
        "corrupt": -0.9,
        "corruption": -0.9,
        "bribe": -0.85,
        "rude": -0.65,
        "abusive": -0.8,
        "garbage": -0.6,
        "pothole": -0.6,
        "failure": -0.7,
        "unsafe": -0.8,
        "ruined": -0.75,
        "toxic": -0.85,
        "stench": -0.75,
        "stagnant": -0.65,
        "destroyed": -0.85,
        "diseased": -0.8,
        "rotting": -0.75,
        "delay": -0.5,
        "delayed": -0.55,
        "crisis": -0.85,
        "helpless": -0.7,
        "misery": -0.8,
        "foul": -0.7,
        "sick": -0.7,
        "sickness": -0.75,
        "illness": -0.7,
        "pain": -0.65,
        "dark": -0.4,
        "blast": -0.8,
        "sparks": -0.65,
        "unhygienic": -0.7,
        "rodent": -0.6,
        "cockroach": -0.6,
        "unattended": -0.6,
        "unresponsive": -0.7,
        "cheated": -0.8,
        "extortion": -0.85,
        "blackout": -0.75,
        "harassment": -0.9,
        "theft": -0.85,
        "accident": -0.8,
        "stolen": -0.8,
    }

    # High-urgency civic triggers requiring rapid escalation
    URGENCY_WORDS: Set[str] = {
        "emergency",
        "immediately",
        "urgent",
        "urgently",
        "asap",
        "dying",
        "dangerous",
        "critical",
        "accident",
        "life-threatening",
        "hazardous",
        "electrocution",
        "fire",
        "explosion",
        "fatality",
        "fatal",
        "collapse",
        "casualty",
        "asphyxiation",
        "live wire",
        "lethal",
        "gas leak",
        "poisoned",
        "blood",
        "severe injury",
        "sinkhole",
        "ambulance",
        "unconscious",
        "drowning",
    }

    INTENSIFIERS: Dict[str, float] = {
        "very": 1.4,
        "extremely": 1.7,
        "severely": 1.8,
        "critically": 1.9,
        "totally": 1.5,
        "completely": 1.5,
        "deeply": 1.4,
        "highly": 1.4,
        "absolutely": 1.6,
        "massively": 1.6,
        "tremendously": 1.5,
    }

    NEGATIONS: Set[str] = {
        "not",
        "no",
        "never",
        "hardly",
        "barely",
        "scarcely",
        "without",
        "didn't",
        "didnt",
        "cannot",
        "cant",
        "can't",
        "won't",
        "wont",
        "refused",
        "zero",
    }

    def __init__(self) -> None:
        self.vader = _VADER_ANALYZER

    def analyze(self, text: str) -> Dict[str, Any]:
        """
        Analyze sentiment, polarity, intensity, and urgency markers in civic text.

        :param text: Raw complaint text string.
        :return: Dict containing sentiment, score, intensity, urgency_detected, explanation.
        """
        cleaned_text = (text or "").strip().lower()
        if not cleaned_text:
            return {
                "sentiment": "neutral",
                "score": 0.0,
                "intensity": "low",
                "urgency_detected": False,
                "explanation": "Empty or whitespace text provided; neutral baseline assigned.",
            }

        # Check for multi-word and single-word urgency keywords
        detected_urgency_triggers: List[str] = []
        for uword in self.URGENCY_WORDS:
            pattern = r"\b" + re.escape(uword) + r"\b"
            if re.search(pattern, cleaned_text):
                detected_urgency_triggers.append(uword)

        urgency_detected = len(detected_urgency_triggers) > 0

        # Tokenize text into words
        words = re.findall(r"\b[a-z'-]+\b", cleaned_text)
        lexicon_scores: List[float] = []
        detected_sentiment_words: List[str] = []

        for i, word in enumerate(words):
            # Check bigram first (e.g. "good service", "live wire")
            bigram = f"{words[i-1]} {word}" if i > 0 else ""
            matched_val: Optional[float] = None
            matched_term: Optional[str] = None

            if bigram and bigram in self.CIVIC_LEXICON:
                matched_val = self.CIVIC_LEXICON[bigram]
                matched_term = bigram
            elif word in self.CIVIC_LEXICON:
                matched_val = self.CIVIC_LEXICON[word]
                matched_term = word

            if matched_val is not None and matched_term:
                # Check for preceding intensifier or negation within 3 words
                modifier = 1.0
                is_negated = False
                window_start = max(0, i - 3)
                prior_words = words[window_start:i]

                for p_word in prior_words:
                    if p_word in self.INTENSIFIERS:
                        modifier *= self.INTENSIFIERS[p_word]
                    if p_word in self.NEGATIONS:
                        is_negated = True

                adjusted_score = matched_val * modifier
                if is_negated:
                    adjusted_score = -0.8 * adjusted_score

                lexicon_scores.append(adjusted_score)
                detected_sentiment_words.append(matched_term)

        # Compute internal lexicon compound score
        if lexicon_scores:
            mean_score = sum(lexicon_scores) / len(lexicon_scores)
            # Bound and scale compound score smoothly
            compound_score = max(-1.0, min(1.0, mean_score * 1.2))
        else:
            compound_score = 0.0

        # Supplementary VADER blending if library is installed
        if self.vader is not None:
            try:
                vader_res = self.vader.polarity_scores(text)
                vader_compound = float(vader_res.get("compound", 0.0))
                # Weighted blend: 65% domain civic lexicon + 35% generic VADER
                if lexicon_scores:
                    compound_score = 0.65 * compound_score + 0.35 * vader_compound
                else:
                    compound_score = vader_compound
                compound_score = max(-1.0, min(1.0, compound_score))
            except Exception as ex:
                logger.debug("VADER analysis error: %s", ex)

        compound_score = round(compound_score, 3)

        # Determine sentiment category
        # Required logic:
        # If urgency words found -> "urgent"
        # Else if compound score < -0.3 -> "negative"
        # Else if compound score > 0.3 -> "positive"
        # Else -> "neutral"
        if urgency_detected:
            sentiment = "urgent"
        elif compound_score < -0.3:
            sentiment = "negative"
        elif compound_score > 0.3:
            sentiment = "positive"
        else:
            sentiment = "neutral"

        # Determine intensity level
        abs_score = abs(compound_score)
        if urgency_detected or abs_score >= 0.7:
            intensity = "high"
        elif abs_score >= 0.35:
            intensity = "medium"
        else:
            intensity = "low"

        # Construct informative, transparent human explanation
        explanation_parts: List[str] = []
        if urgency_detected:
            triggers_str = ", ".join(f"'{w}'" for w in detected_urgency_triggers[:4])
            explanation_parts.append(
                f"Urgent priority flagged due to high-risk triggers ({triggers_str})."
            )

        if sentiment == "negative":
            explanation_parts.append(
                f"Strong negative sentiment detected (score: {compound_score:.2f}) reflecting acute citizen distress."
            )
        elif sentiment == "positive":
            explanation_parts.append(
                f"Positive sentiment recorded (score: {compound_score:.2f}) indicating resolution or citizen satisfaction."
            )
        elif sentiment == "urgent":
            explanation_parts.append(
                f"Urgent distress level flagged (compound score: {compound_score:.2f})."
            )
        else:
            explanation_parts.append(
                f"Neutral/factual tone recorded (score: {compound_score:.2f}) with standard administrative reporting style."
            )

        if detected_sentiment_words:
            top_words = ", ".join(f"'{w}'" for w in list(dict.fromkeys(detected_sentiment_words))[:5])
            explanation_parts.append(f"Key civic sentiment cues: {top_words}.")

        explanation = " ".join(explanation_parts)

        return {
            "sentiment": sentiment,
            "score": compound_score,
            "intensity": intensity,
            "urgency_detected": urgency_detected,
            "explanation": explanation,
        }
