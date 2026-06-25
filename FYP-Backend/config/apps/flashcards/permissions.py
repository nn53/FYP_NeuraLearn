# flashcards/permissions.py
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsStudentRole(BasePermission):
    """Blocks every non-student — including admins — at the view level."""
    message = "Flashcards are a student-only feature."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'student'
        )


class IsOwnerOfDeck(BasePermission):
    """
    Object-level: only the student who owns the deck (or card's deck)
    can read, edit, or delete it.
    """
    message = "You do not have access to this flashcard deck."

    def has_object_permission(self, request, view, obj):
        # obj is a FlashcardDeck
        if hasattr(obj, 'student'):
            return obj.student == request.user
        # obj is a Flashcard → check its deck
        if hasattr(obj, 'deck'):
            return obj.deck.student == request.user
        return False