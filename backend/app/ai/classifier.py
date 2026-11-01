"""
GrievEase Category Classifier
Uses TF-IDF + Logistic Regression trained on synthetic civic complaint data.
DISCLOSURE: Model is trained on synthetic/representative data, not real government records.
Accuracy metrics reflect synthetic test set performance only.
"""

import logging
from typing import Dict, Any, List, Optional
from collections import Counter

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import numpy as np

try:
    from .training_data import TRAINING_DATA, CATEGORIES
except ImportError:
    from training_data import TRAINING_DATA, CATEGORIES

logger = logging.getLogger("grievease.ai.classifier")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(
        logging.Formatter("[%(asctime)s] [%(levelname)s] [%(name)s]: %(message)s")
    )
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)

# Hardcoded administrative mapping between complaint categories and municipal departments.
CATEGORY_TO_DEPARTMENT: Dict[str, str] = {
    "Water Supply": "Department of Water Supply & Sewerage",
    "Electricity": "Electricity Distribution Department / Power Board",
    "Roads and Infrastructure": "Public Works Department (PWD) & Road Infrastructure",
    "Sanitation and Waste Management": "Municipal Solid Waste & Public Sanitation Department",
    "Public Transport": "State / City Public Transport Corporation",
    "Education": "Department of School Education & Literacy",
    "Healthcare": "Department of Health & Family Welfare",
    "Public Safety": "City Police & Public Safety Directorate",
    "Administrative Services": "Public Grievances & Revenue / Administrative Services",
    "Other": "General Municipal Grievance & Citizen Facilitation Cell",
}


class ComplaintClassifier:
    """
    Supervised civic complaint classifier utilizing TF-IDF vectorization
    and multinomial Logistic Regression.

    DISCLOSURE:
    Trained strictly on synthetic representative civic complaints.
    """

    def __init__(self) -> None:
        """
        Initialize the TF-IDF Vectorizer and Logistic Regression classifier.
        """
        self.vectorizer: TfidfVectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            max_features=5000,
            stop_words="english",
            lowercase=True,
            strip_accents="unicode",
        )
        self.model: LogisticRegression = LogisticRegression(
            max_iter=1000,
            C=1.0,
            solver="lbfgs",
            random_state=42,
        )
        self.is_trained: bool = False
        self.training_stats: Dict[str, Any] = {}
        self.categories: List[str] = list(CATEGORIES)

    def train(self, training_data: Optional[List[Dict[str, str]]] = None) -> None:
        """
        Fit vectorizer and classifier on training data texts and labels.
        Stores category distribution counts and vocabulary statistics.

        :param training_data: List of dicts with 'text' and 'category' keys.
        """
        if training_data is None:
            training_data = TRAINING_DATA

        if not training_data:
            raise ValueError("Training data cannot be empty.")

        texts = [item["text"] for item in training_data]
        labels = [item["category"] for item in training_data]

        logger.info("Starting training of ComplaintClassifier on %d samples...", len(texts))

        # Fit TF-IDF features
        x_features = self.vectorizer.fit_transform(texts)

        # Train multinomial logistic regression
        self.model.fit(x_features, labels)

        # Compute training statistics
        category_counts = dict(Counter(labels))
        vocab_size = len(self.vectorizer.vocabulary_)

        self.training_stats = {
            "total_samples": len(texts),
            "vocab_size": vocab_size,
            "category_counts": category_counts,
            "categories": list(self.model.classes_),
        }
        self.categories = list(self.model.classes_)
        self.is_trained = True

        logger.info(
            "ComplaintClassifier successfully trained. Vocab size: %d, Categories: %d, Samples: %d",
            vocab_size,
            len(self.categories),
            len(texts),
        )

    def predict(self, text: str) -> Dict[str, Any]:
        """
        Predict the civic category and probability distribution for an input complaint text.

        :param text: Complaint text string.
        :return: Dict containing category, confidence, probabilities, and all_scores.
        :raises RuntimeError: If predict is called before train.
        """
        if not self.is_trained:
            raise RuntimeError(
                "Model has not been trained yet. Call train() or load_or_train() first."
            )

        cleaned_text = (text or "").strip()

        # Handle edge cases: empty or purely punctuation/whitespace complaints
        if not cleaned_text:
            logger.warning("Empty or whitespace complaint text received. Defaulting to 'Other'.")
            default_probs = {cat: 0.0 for cat in self.categories}
            default_probs["Other"] = 1.0
            return {
                "category": "Other",
                "confidence": 0.0,
                "probabilities": default_probs,
                "all_scores": [
                    {"category": cat, "probability": prob}
                    for cat, prob in default_probs.items()
                ],
            }

        # Vectorize input text
        feature_vector = self.vectorizer.transform([cleaned_text])

        # If text contains only out-of-vocabulary words
        if feature_vector.nnz == 0:
            logger.warning("Complaint contains no recognizable vocabulary. Defaulting to 'Other'.")
            default_probs = {cat: 0.1 for cat in self.categories}
            default_probs["Other"] = 0.1
            return {
                "category": "Other",
                "confidence": 0.1,
                "probabilities": default_probs,
                "all_scores": [
                    {"category": cat, "probability": prob}
                    for cat, prob in sorted(default_probs.items(), key=lambda x: -x[1])
                ],
            }

        # Predict probabilities
        probabilities = self.model.predict_proba(feature_vector)[0]
        class_prob_map = {
            cls: float(prob) for cls, prob in zip(self.model.classes_, probabilities)
        }

        # Identify top predicted class and confidence
        best_category = max(class_prob_map, key=class_prob_map.get)
        confidence = float(class_prob_map[best_category])

        # Sorted list of all class scores descending
        all_scores = [
            {"category": cat, "probability": round(prob, 4)}
            for cat, prob in sorted(class_prob_map.items(), key=lambda x: -x[1])
        ]

        # Rounded probability mapping
        rounded_probabilities = {
            cat: round(prob, 4) for cat, prob in class_prob_map.items()
        }

        return {
            "category": best_category,
            "confidence": round(confidence, 4),
            "probabilities": rounded_probabilities,
            "all_scores": all_scores,
        }

    @staticmethod
    def get_suggested_department(category: str) -> str:
        """
        Return the administrative department associated with the provided category.

        :param category: Civic category name.
        :return: Corresponding municipal department name.
        """
        return CATEGORY_TO_DEPARTMENT.get(
            category, "General Municipal Grievance & Citizen Facilitation Cell"
        )

    @classmethod
    def load_or_train(cls) -> "ComplaintClassifier":
        """
        Instantiate and train a ComplaintClassifier on synthetic civic training data.

        :return: Trained ComplaintClassifier instance.
        """
        logger.info("Initializing and training ComplaintClassifier from synthetic repository...")
        classifier = cls()
        classifier.train(TRAINING_DATA)
        logger.info(
            "ComplaintClassifier ready. Training stats: samples=%d, vocab=%d",
            classifier.training_stats.get("total_samples", 0),
            classifier.training_stats.get("vocab_size", 0),
        )
        return classifier
