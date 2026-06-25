from rest_framework import generics, permissions, status
from .models import Student
from .serializers import StudentSerializer, StudentWriteSerializer
from rest_framework.views import APIView
from rest_framework.response import Response

class MyStudentProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        try:
            profile = Student.objects.get(user=request.user)
            return Response(StudentSerializer(profile).data)
        except Student.DoesNotExist:
            return Response(
                {"detail": "Student profile not found."},
                status=status.HTTP_404_NOT_FOUND
            )

    def patch(self, request):
        try:
            profile = Student.objects.get(user=request.user)
        except Student.DoesNotExist:
            return Response(
                {"detail": "Student profile not found."},
                status=status.HTTP_404_NOT_FOUND
            )
        serializer = StudentSerializer(
            profile, data=request.data, partial=True
        )
        if serializer.is_valid():
            serializer.save(updated_by=request.user)
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class StudentCreateView(generics.CreateAPIView):
    queryset           = Student.objects.all()
    serializer_class   = StudentWriteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(
            created_by=self.request.user,
            updated_by=self.request.user,
        )


class StudentListView(generics.ListAPIView):
    queryset           = Student.objects.select_related('user', 'created_by', 'updated_by')
    serializer_class   = StudentSerializer
    permission_classes = [permissions.IsAuthenticated]


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset           = Student.objects.select_related('user', 'created_by', 'updated_by')
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return StudentWriteSerializer
        return StudentSerializer

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)