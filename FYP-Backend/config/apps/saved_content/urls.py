from django.urls import path
from .views import (
    SavedContentListCreateView,
    SavedContentDetailView,
    UnsaveByContentView,
)

urlpatterns = [
    path('', SavedContentListCreateView.as_view(), name='saved-content-list'),
    path('<int:pk>/', SavedContentDetailView.as_view(), name='saved-content-detail'),
    path('unsave/', UnsaveByContentView.as_view(), name='unsave-by-content'),
]