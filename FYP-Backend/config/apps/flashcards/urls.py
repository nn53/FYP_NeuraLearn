from django.urls import path
from .views import (
    GenerateFromTopicView,
    GenerateFromPDFView,
    DeckListView,
    DeckDetailView,
    RegenerateDeckView,
    CardDetailView,
)

urlpatterns = [
    # Generation
    path("generate/topic/",            GenerateFromTopicView.as_view(), name="fc-generate-topic"),
    path("generate/pdf/",              GenerateFromPDFView.as_view(),   name="fc-generate-pdf"),

    # Deck CRUD
    path("decks/",                     DeckListView.as_view(),          name="fc-deck-list"),
    path("decks/<int:pk>/",            DeckDetailView.as_view(),        name="fc-deck-detail"),
    path("decks/<int:pk>/regenerate/", RegenerateDeckView.as_view(),    name="fc-deck-regenerate"),

    # Card CRUD
    path("cards/<int:pk>/",            CardDetailView.as_view(),        name="fc-card-detail"),
]