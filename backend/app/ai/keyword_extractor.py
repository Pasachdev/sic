"""
Keyword extraction using TF-IDF scoring and domain-specific civic keyword detection.
"""

import re
import math
from collections import Counter
from typing import List, Dict, Set, Any


class KeywordExtractor:
    """
    Extracts salient civic terms and structured entities (locations, dates/times,
    phone numbers, monetary amounts) from complaint narratives.
    """

    # Domain civic phrases to prioritize as compound multi-word tokens
    CIVIC_PHRASES: List[str] = [
        "water supply",
        "power outage",
        "street light",
        "streetlights",
        "traffic signal",
        "drinking water",
        "open drain",
        "sewage overflow",
        "garbage truck",
        "speed breaker",
        "live wire",
        "distribution transformer",
        "pipeline burst",
        "water meter",
        "water leakage",
        "medical waste",
        "primary school",
        "mid-day meal",
        "district hospital",
        "emergency ward",
        "caste certificate",
        "birth certificate",
        "death certificate",
        "property tax",
        "rash driving",
        "footbridge",
        "pothole",
        "sinkhole",
        "stray dogs",
        "voltage fluctuation",
    ]

    # Domain keyword dictionary: infrastructure terms, civic services, location markers
    CIVIC_KEYWORD_SET: Set[str] = {
        # Infrastructure terms
        "pothole", "potholes", "transformer", "pipeline", "drain", "drains", "sewer",
        "sewerage", "streetlight", "streetlights", "footpath", "sidewalk", "cable",
        "wire", "wires", "meter", "manhole", "bridge", "flyover", "median", "sinkhole",
        "curb", "trench", "excavation", "blackout", "borewell", "tanker", "tank",
        # Services & civic entities
        "garbage", "sanitation", "electricity", "water", "transit", "bus", "buses",
        "hospital", "dispensary", "clinic", "ambulance", "doctor", "nurse", "patient",
        "school", "teacher", "student", "classroom", "textbooks", "vaccine", "vaccination",
        "pension", "certificate", "license", "officer", "clerk", "bribe", "corruption",
        "ration", "patrol", "police", "fir", "theft", "harassment", "accident", "effluent",
        # Location keywords
        "ward", "sector", "block", "street", "road", "colony", "nagar", "vihar",
        "enclave", "chowk", "mohalla", "junction", "roundabout", "highway", "pocket",
    }

    # Standard English stopwords to filter out
    STOP_WORDS: Set[str] = {
        "a", "about", "above", "after", "again", "against", "all", "am", "an", "and",
        "any", "are", "aren't", "as", "at", "be", "because", "been", "before", "being",
        "below", "between", "both", "but", "by", "can", "can't", "cannot", "could",
        "couldn't", "did", "didn't", "do", "does", "doesn't", "doing", "don't", "down",
        "during", "each", "few", "for", "from", "further", "had", "hadn't", "has",
        "hasn't", "have", "haven't", "having", "he", "he'd", "he'll", "he's", "her",
        "here", "here's", "hers", "herself", "him", "himself", "his", "how", "how's",
        "i", "i'd", "i'll", "i'm", "i've", "if", "in", "into", "is", "isn't", "it",
        "it's", "its", "itself", "let's", "me", "more", "most", "mustn't", "my",
        "myself", "no", "nor", "not", "of", "off", "on", "once", "only", "or", "other",
        "ought", "our", "ours", "ourselves", "out", "over", "own", "same", "shan't",
        "she", "she'd", "she'll", "she's", "should", "shouldn't", "so", "some", "such",
        "than", "that", "that's", "the", "their", "theirs", "them", "themselves", "then",
        "there", "there's", "these", "they", "they'd", "they'll", "they're", "they've",
        "this", "those", "through", "to", "too", "under", "until", "up", "very", "was",
        "wasn't", "we", "we'd", "we'll", "we're", "we've", "were", "weren't", "what",
        "what's", "when", "when's", "where", "where's", "which", "while", "who", "who's",
        "whom", "why", "why's", "with", "won't", "would", "wouldn't", "you", "you'd",
        "you'll", "you're", "you've", "your", "yours", "yourself", "yourselves", "please",
        "kindly", "sir", "madam", "dear", "need", "urgent", "urgently", "make", "get",
    }

    def extract(self, text: str, top_n: int = 8) -> List[str]:
        """
        Extract top salient keywords using single-document TF-IDF approximation
        and civic domain keyword boost.

        :param text: Complaint text string.
        :param top_n: Maximum number of keywords to return.
        :return: Deduplicated list of top keyword strings.
        """
        cleaned_text = (text or "").lower()
        if not cleaned_text.strip():
            return []

        # 1. Identify matched domain phrases first
        detected_phrases: List[str] = []
        for phrase in self.CIVIC_PHRASES:
            pattern = r"\b" + re.escape(phrase) + r"\b"
            if re.search(pattern, cleaned_text):
                detected_phrases.append(phrase)

        # 2. Tokenize words (alphabetic only, length >= 3)
        words = re.findall(r"\b[a-z]{3,}\b", cleaned_text)
        filtered_words = [w for w in words if w not in self.STOP_WORDS]

        if not filtered_words and not detected_phrases:
            return []

        total_words = max(len(filtered_words), 1)
        term_freqs = Counter(filtered_words)

        scores: Dict[str, float] = {}

        # 3. Score unigrams
        for word, count in term_freqs.items():
            tf = count / total_words
            # Estimated IDF based on character diversity and civic domain presence
            df_estimate = 1.0
            if word in self.CIVIC_KEYWORD_SET:
                df_estimate = 0.2  # Highly specific civic term -> high IDF
            elif len(word) >= 8:
                df_estimate = 0.5
            else:
                df_estimate = 1.0

            idf = math.log(10.0 / df_estimate)
            civic_boost = 2.5 if word in self.CIVIC_KEYWORD_SET else 1.0
            scores[word] = tf * idf * civic_boost

        # 4. Score detected multi-word phrases
        for phrase in detected_phrases:
            phrase_count = len(re.findall(re.escape(phrase), cleaned_text))
            tf = (phrase_count * 2) / total_words
            idf = math.log(10.0 / 0.15)  # Compound civic phrases are highly informative
            scores[phrase] = tf * idf * 3.0

        # 5. Sort keywords by descending relevance score
        sorted_items = sorted(scores.items(), key=lambda x: -x[1])

        # 6. Deduplicate (avoid returning both "pothole" and "potholes", or phrase substrings)
        selected_keywords: List[str] = []
        for kw, _ in sorted_items:
            # If a phrase contains this single word already in list or vice versa
            already_covered = False
            for existing in selected_keywords:
                if kw == existing or (kw in existing and len(kw) < len(existing)):
                    already_covered = True
                    break
            if not already_covered:
                selected_keywords.append(kw)
            if len(selected_keywords) >= top_n:
                break

        return selected_keywords

    def extract_entities(self, text: str) -> Dict[str, List[str]]:
        """
        Extract structured civic entities (locations, dates/times, phone numbers,
        and monetary amounts) using domain regular expressions.

        :param text: Raw complaint narrative string.
        :return: Dict mapping entity categories to extracted lists of strings.
        """
        raw_text = text or ""

        # --- Locations ---
        # Ward, Sector, Block, Pocket, Street, Road, Nagar, Colony, Vihar, Enclave, Chowk, Marg
        location_patterns = [
            r"\bWard\s+(?:No\.?\s*)?\d+[A-Za-z]?\b",
            r"\bSector\s+(?:No\.?\s*)?\d+[A-Za-z]?\b",
            r"\bBlock\s+[A-Za-z0-9-]+\b",
            r"\bPocket\s+[A-Za-z0-9-]+\b",
            r"\bPhase\s+[A-Za-z0-9-]+\b",
            r"\bZone\s+[A-Za-z0-9-]+\b",
            r"\b[A-Z][a-zA-Z0-9'-]+(?:\s+[A-Z][a-zA-Z0-9'-]+)*\s+(?:Nagar|Colony|Vihar|Enclave|Road|Marg|Chowk|Puram|Ganj|Lines|Bypass|Flyover|Park|Bazaar|Lane|Highway|Apartments?)\b",
            r"\b(?:NH|SH)-\d+[A-Za-z]?\b",
        ]
        locations: List[str] = []
        for pattern in location_patterns:
            matches = re.findall(pattern, raw_text, flags=re.IGNORECASE)
            for m in matches:
                m_clean = m.strip()
                if m_clean and m_clean not in locations:
                    locations.append(m_clean)

        # --- Dates & Times ---
        date_time_patterns = [
            r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b",
            r"\b\d{4}-\d{2}-\d{2}\b",
            r"\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM|am|pm)?\b",
            r"\b(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b",
            r"\b(?:yesterday|today|last night|last week|past \d+ (?:days|hours|weeks)|since \w+)\b",
            r"\b\d+\s+(?:hours?|days?|weeks?|months?)\s+ago\b",
        ]
        dates_times: List[str] = []
        for pattern in date_time_patterns:
            matches = re.findall(pattern, raw_text, flags=re.IGNORECASE)
            for m in matches:
                m_clean = m.strip()
                if m_clean and m_clean not in dates_times:
                    dates_times.append(m_clean)

        # --- Phone Numbers ---
        # 10-digit Indian numbers, +91/international prefixes, standard delimited formats
        phone_patterns = [
            r"\b(?:\+?91[-.\s]?)?[6-9]\d{9}\b",
            r"\b(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b",
            r"\b\d{3,4}[-.\s]\d{6,7}\b",
        ]
        phone_numbers: List[str] = []
        for pattern in phone_patterns:
            matches = re.findall(pattern, raw_text)
            for m in matches:
                m_clean = m.strip()
                if m_clean and m_clean not in phone_numbers:
                    phone_numbers.append(m_clean)

        # --- Amounts / Currency ---
        # Rs. 5,000 / ₹1200 / $50 / 45,000 rupees / INR 2000
        amount_patterns = [
            r"(?:Rs\.?|INR|₹|\$)\s*[\d,]+(?:\.\d{1,2})?",
            r"\b\d[\d,]*(?:\.\d{1,2})?\s*(?:rupees|dollars|lakhs?|crores?)\b",
        ]
        amounts: List[str] = []
        for pattern in amount_patterns:
            matches = re.findall(pattern, raw_text, flags=re.IGNORECASE)
            for m in matches:
                m_clean = m.strip()
                if m_clean and m_clean not in amounts:
                    amounts.append(m_clean)

        return {
            "locations": locations,
            "dates_times": dates_times,
            "phone_numbers": phone_numbers,
            "amounts": amounts,
        }
