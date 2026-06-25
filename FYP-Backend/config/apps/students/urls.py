from django.urls import path
from .views import (
    StudentCreateView,
    StudentListView,
    StudentDetailView,
    MyStudentProfileView,   # ✅ this must exist in views.py
)

urlpatterns = [
    path('',        StudentListView.as_view(),      name='student-list'),
    path('create/', StudentCreateView.as_view(),    name='student-create'),
    path('me/',     MyStudentProfileView.as_view(), name='student-me'),  # ← add this
    path('<int:pk>/', StudentDetailView.as_view(),  name='student-detail'),
]