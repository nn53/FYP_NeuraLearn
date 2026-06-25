from rest_framework import status
from rest_framework.views import APIView
from rest_framework.generics import ListAPIView, RetrieveAPIView, DestroyAPIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser

from .models import PastPaper
from .serializers import PastPaperSerializer, PastPaperUploadSerializer
from .cloudinary_utils import upload_pastpaper, delete_pastpaper


class IsAdmin(IsAuthenticated):
    """Allow only admin users."""
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.role == "admin"


# ─── Admin: Upload ────────────────────────────────────────────────────────────

class PastPaperUploadView(APIView):
    """
    POST /api/pastpapers/upload/
    Admin only — multipart/form-data with title, subject, semester, year, department, file
    """
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request):
        serializer = PastPaperUploadSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        file = data.pop("file")

        try:
            cloud = upload_pastpaper(file)
        except Exception as exc:
            return Response(
                {"detail": f"Cloudinary upload failed: {str(exc)}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        paper = PastPaper.objects.create(
            **data,
            file_url=cloud["url"],
            cloudinary_id=cloud["public_id"],
            uploaded_by=request.user,
        )

        return Response(PastPaperSerializer(paper).data, status=status.HTTP_201_CREATED)


# ─── Admin: Delete ────────────────────────────────────────────────────────────

class PastPaperDeleteView(DestroyAPIView):
    """
    DELETE /api/pastpapers/<int:pk>/delete/
    Admin only — removes from DB and Cloudinary
    """
    permission_classes = [IsAdmin]
    queryset = PastPaper.objects.all()

    def perform_destroy(self, instance):
        delete_pastpaper(instance.cloudinary_id)
        instance.delete()


# ─── Admin: List (manage view with all fields) ────────────────────────────────

class AdminPastPaperListView(ListAPIView):
    """
    GET /api/pastpapers/admin/
    Returns all past papers with cloudinary_id etc. for admin management.
    """
    permission_classes = [IsAdmin]
    serializer_class = PastPaperSerializer

    def get_queryset(self):
        qs = PastPaper.objects.all()
        semester = self.request.query_params.get("semester")
        department = self.request.query_params.get("department")
        year = self.request.query_params.get("year")
        subject = self.request.query_params.get("subject")

        if semester:
            qs = qs.filter(semester=semester)
        if department:
            qs = qs.filter(department__icontains=department)
        if year:
            qs = qs.filter(year=year)
        if subject:
            qs = qs.filter(subject__icontains=subject)
        return qs


# ─── Student: List (public, authenticated) ────────────────────────────────────

class StudentPastPaperListView(ListAPIView):
    """
    GET /api/pastpapers/
    Any authenticated user — supports ?semester=&department=&year=&subject= filters
    """
    permission_classes = [IsAuthenticated]
    serializer_class = PastPaperSerializer

    def get_serializer(self, *args, **kwargs):
        # Hide cloudinary_id from students
        serializer = super().get_serializer(*args, **kwargs)
        if self.request.user.role != "admin":
            serializer.fields.pop("cloudinary_id", None)
        return serializer

    def get_queryset(self):
        qs = PastPaper.objects.all()
        semester    = self.request.query_params.get("semester")
        department  = self.request.query_params.get("department")
        year        = self.request.query_params.get("year")
        subject     = self.request.query_params.get("subject")

        if semester:
            qs = qs.filter(semester=semester)
        if department:
            qs = qs.filter(department__icontains=department)
        if year:
            qs = qs.filter(year=year)
        if subject:
            qs = qs.filter(subject__icontains=subject)
        return qs


# ─── Student / Admin: Detail ──────────────────────────────────────────────────

class PastPaperDetailView(RetrieveAPIView):
    """GET /api/pastpapers/<int:pk>/"""
    permission_classes = [IsAuthenticated]
    queryset = PastPaper.objects.all()
    serializer_class = PastPaperSerializer