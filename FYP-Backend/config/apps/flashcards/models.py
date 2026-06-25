from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class FlashcardDeck(models.Model):
    """
    A generated set of flashcards for one topic.
    source:
      'topic'  → generated purely from student's text input
      'pdf'    → generated from a PDF already indexed in Pinecone
      'hybrid' → topic text enriched with Pinecone context
    """

    SOURCE_CHOICES = [
        ("topic",  "Topic only"),
        ("pdf",    "PDF (vector DB)"),
        ("hybrid", "Topic + PDF context"),
    ]

    student       = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="flashcard_decks"
    )
    title         = models.CharField(max_length=255)
    topic         = models.CharField(max_length=255)
    source        = models.CharField(max_length=10, choices=SOURCE_CHOICES, default="topic")
    pdf_material  = models.ForeignKey(           # set when source != 'topic'
        "materials.Material",
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name="flashcard_decks",
    )
    card_count    = models.PositiveSmallIntegerField(default=10)
    created_at    = models.DateTimeField(auto_now_add=True)
    created_by    = models.CharField(max_length=255, blank=True)
    updated_at    = models.DateTimeField(auto_now=True)
    updated_by    = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering  = ["-created_at"]

    def __str__(self):
        return f"[{self.source}] {self.title} ({self.student.username})"


class Flashcard(models.Model):
    """One Q/A card belonging to a deck."""

    deck      = models.ForeignKey(
        FlashcardDeck, on_delete=models.CASCADE, related_name="cards"
    )
    question  = models.TextField()
    answer    = models.TextField()
    order     = models.PositiveSmallIntegerField(default=0)

    # Student can mark card as learned
    is_learned = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.CharField(max_length=255, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["order"]

    def __str__(self):
        return f"Card #{self.order} — {self.question[:60]}"