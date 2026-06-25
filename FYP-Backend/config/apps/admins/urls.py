from django.urls import path
from .views import AdminCreateView, AdminListView, AdminDetailView

urlpatterns = [
    # 🛠 ADMIN APIs
    path('', AdminListView.as_view(), name='admin-list'),
    path('create/', AdminCreateView.as_view(), name='admin-create'),
    path('<int:pk>/', AdminDetailView.as_view(), name='admin-detail'),
]