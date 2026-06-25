from rest_framework import generics
from .models import AdminProfile
from .serializers import AdminSerializer
from .permissions import IsAdminUserRole


class AdminCreateView(generics.CreateAPIView):
    queryset           = AdminProfile.objects.all()
    serializer_class   = AdminSerializer
    permission_classes = [IsAdminUserRole]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AdminListView(generics.ListAPIView):
    queryset           = AdminProfile.objects.all()
    serializer_class   = AdminSerializer
    permission_classes = [IsAdminUserRole]


class AdminDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = AdminProfile.objects.all()
    serializer_class   = AdminSerializer
    permission_classes = [IsAdminUserRole]

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)