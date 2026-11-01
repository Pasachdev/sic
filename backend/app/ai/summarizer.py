"""
Complaint summarization using extractive approach.
No external APIs required.
"""

import re
from typing import List, Set


class ComplaintSummarizer:
    """
    Extractive complaint summarizer scoring candidate sentences by
    keyword density, title alignment, narrative position, and length penalties.
    """

    STOP_WORDS: Set[str] = {
        "a", "an", "the", "and", "or", "but", "if", "in", "on", "at", "to", "for",
        "of", "with", "by", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "do", "does", "did", "this", "that", "these", "those",
        "i", "you", "he", "she", "it", "we", "they", "my", "your", "his", "her",
        "its", "our", "their", "from", "as", "into", "about", "please", "sir", "madam",
    }

    def summarize(self, title: str, description: str, max_sentences: int = 2) -> str:
        """
        Generate an extractive summary of the civic complaint narrative.

        :param title: Complaint title string.
        :param description: Detailed complaint description text.
        :param max_sentences: Maximum number of top sentences to include.
        :return: Summarized string capped at 200 characters with ellipsis if truncated.
        """
        clean_desc = (description or "").strip()
        clean_title = (title or "").strip()

        # If description is short (< 100 chars), return it as-is (capped at 200 chars)
        if len(clean_desc) < 100:
            result = clean_desc if clean_desc else clean_title
            return self._cap_length(result, 200)

        # Extract title keywords for overlap scoring
        title_words = set(re.findall(r"\b[a-zA-Z]{3,}\b", clean_title.lower())) - self.STOP_WORDS

        # Split description into candidate sentences
        raw_sentences = re.split(r"(?<=[.!?])\s+|\n+", clean_desc)
        sentences = [s.strip() for s in raw_sentences if s.strip()]

        if not sentences:
            return self._cap_length(clean_desc or clean_title, 200)

        if len(sentences) <= max_sentences:
            combined = " ".join(sentences)
            return self._cap_length(combined, 200)

        # Score sentences
        sentence_scores: List[float] = []
        for idx, sentence in enumerate(sentences):
            words = re.findall(r"\b[a-zA-Z]{3,}\b", sentence.lower())
            content_words = [w for w in words if w not in self.STOP_WORDS]
            word_count = len(words)

            if word_count == 0:
                sentence_scores.append(0.0)
                continue

            # 1. Keyword density
            density = len(content_words) / max(word_count, 1)

            # 2. Position weight (first sentence gets 1.5x boost, second gets 1.2x)
            if idx == 0:
                pos_weight = 1.5
            elif idx == 1:
                pos_weight = 1.2
            else:
                pos_weight = 1.0

            # 3. Title overlap bonus
            overlap_count = sum(1 for w in content_words if w in title_words)
            overlap_bonus = 1.0 + (overlap_count * 0.4)

            # 4. Length penalty (penalize overly short < 5 words or overly long > 50 words)
            if word_count < 5:
                length_penalty = 0.5
            elif word_count > 50:
                length_penalty = 0.7
            else:
                length_penalty = 1.0

            score = density * pos_weight * overlap_bonus * length_penalty
            sentence_scores.append(score)

        # Select top N sentences based on highest scores
        indexed_scores = list(enumerate(sentence_scores))
        indexed_scores.sort(key=lambda x: -x[1])
        top_indices = sorted([idx for idx, _ in indexed_scores[:max_sentences]])

        # Re-assemble in original narrative order
        selected = [sentences[i] for i in top_indices]
        summary_text = " ".join(selected)

        # Cap output at 200 chars with ellipsis
        return self._cap_length(summary_text, 200)

    def generate_short_summary(self, title: str, description: str) -> str:
        """
        Generate a concise single-sentence summary for list views and cards.

        :param title: Complaint title.
        :param description: Complaint narrative.
        :return: 1-sentence summary string (under 120 characters).
        """
        # Run single sentence extraction
        short_summary = self.summarize(title, description, max_sentences=1)
        # Ensure single sentence punctuation
        if short_summary and not short_summary.endswith((".", "!", "?", "...")):
            short_summary += "."
        return self._cap_length(short_summary, 120)

    @staticmethod
    def _cap_length(text: str, max_chars: int) -> str:
        """Cap string to max_chars, appending ellipsis if truncated."""
        cleaned = (text or "").strip()
        if len(cleaned) <= max_chars:
            return cleaned
        # Truncate at word boundary near limit
        truncated = cleaned[: max_chars - 3].rstrip()
        last_space = truncated.rfind(" ")
        if last_space > max_chars // 2:
            truncated = truncated[:last_space].rstrip(" ,;:-")
        return f"{truncated}..."
