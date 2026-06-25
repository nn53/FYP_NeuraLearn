from django.urls import path
from .views import (
    SummaryListView,
    SummaryDetailView,
    RenameSummaryView,
    GenerateFromFileView,
    GenerateFromTopicView,
    RegenerateSummaryView,
    QueryVectorsView,
)

urlpatterns = [
    # List & detail
    path("",              SummaryListView.as_view(),   name="summary-list"),
    path("<int:pk>/",     SummaryDetailView.as_view(), name="summary-detail"),

    # Rename
    path("<int:pk>/rename/",      RenameSummaryView.as_view(),    name="summary-rename"),

    # Regenerate
    path("<int:pk>/regenerate/",  RegenerateSummaryView.as_view(), name="summary-regenerate"),

    # Generate
    path("generate/file/",        GenerateFromFileView.as_view(),  name="summary-generate-file"),
    path("generate/topic/",       GenerateFromTopicView.as_view(), name="summary-generate-topic"),

    # Vector query
    path("query/",                QueryVectorsView.as_view(),      name="summary-query"),
]