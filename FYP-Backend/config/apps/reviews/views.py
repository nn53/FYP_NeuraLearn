from django.db.models import Avg, Count, Q
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Review
from .serializers import (
    StudentReviewSerializer,
    AdminReviewSerializer,
    AdminReviewActionSerializer,
)
from .permissions import IsStudent, IsAdmin


# ═══════════════════════════════════════════════════════════════════════════
# STUDENT views
# ═══════════════════════════════════════════════════════════════════════════

class StudentReviewListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/reviews/my/       → Student's own reviews
    POST /api/reviews/my/       → Submit a new review

    POST body:
    {
        "rating":   4,
        "category": "platform",
        "feedback": "Really helpful for studying!"
    }
    """
    serializer_class   = StudentReviewSerializer
    permission_classes = [IsAuthenticated, IsStudent]

    def get_queryset(self):
        return Review.objects.filter(student=self.request.user)

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(
            student    = user,
            created_by = user.username,
            updated_by = user.username,
        )


class StudentReviewDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/reviews/my/<pk>/    → Read own review
    PUT    /api/reviews/my/<pk>/    → Full update
    PATCH  /api/reviews/my/<pk>/    → Partial update
    DELETE /api/reviews/my/<pk>/    → Delete own review
    """
    serializer_class   = StudentReviewSerializer
    permission_classes = [IsAuthenticated, IsStudent]

    def get_queryset(self):
        return Review.objects.filter(student=self.request.user)

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user.username)


# ═══════════════════════════════════════════════════════════════════════════
# ADMIN views — student identity NEVER exposed
# ═══════════════════════════════════════════════════════════════════════════

class AdminReviewListView(generics.ListAPIView):
    """
    GET /api/reviews/admin/
    Returns all reviews with anonymous student IDs.

    Filters:
        ?approved=true|false
        ?flagged=true|false
        ?rating=4
        ?category=platform
    """
    serializer_class   = AdminReviewSerializer
    permission_classes = [IsAuthenticated, IsAdmin]

    def get_queryset(self):
        qs = Review.objects.all()

        approved = self.request.query_params.get('approved')
        flagged  = self.request.query_params.get('flagged')
        rating   = self.request.query_params.get('rating')
        category = self.request.query_params.get('category')

        if approved is not None:
            qs = qs.filter(is_approved=approved.lower() == 'true')
        if flagged is not None:
            qs = qs.filter(is_flagged=flagged.lower() == 'true')
        if rating:
            qs = qs.filter(rating=rating)
        if category:
            qs = qs.filter(category=category)

        return qs


class AdminReviewDetailView(generics.RetrieveAPIView):
    """
    GET /api/reviews/admin/<pk>/
    Retrieve single review — anonymous, read-only.
    """
    serializer_class   = AdminReviewSerializer
    permission_classes = [IsAuthenticated, IsAdmin]
    queryset           = Review.objects.all()


class AdminReviewActionView(APIView):
    """
    PATCH /api/reviews/admin/<pk>/action/
    Approve or flag a review.

    Body: { "is_approved": true }
       or { "is_flagged": true }
       or both.
    """
    permission_classes = [IsAuthenticated, IsAdmin]

    def patch(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        serializer = AdminReviewActionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        if 'is_approved' in data:
            review.is_approved = data['is_approved']
        if 'is_flagged' in data:
            review.is_flagged  = data['is_flagged']

        review.updated_by = request.user.username
        review.save(update_fields=['is_approved', 'is_flagged', 'updated_at', 'updated_by'])

        return Response(
            AdminReviewSerializer(review).data,
            status=status.HTTP_200_OK
        )


class AdminReviewDeleteView(APIView):
    """
    DELETE /api/reviews/admin/<pk>/delete/
    Hard-delete a review (e.g. spam/abusive content).
    """
    permission_classes = [IsAuthenticated, IsAdmin]

    def delete(self, request, pk):
        review = get_object_or_404(Review, pk=pk)
        review.delete()
        return Response(
            {'detail': 'Review deleted.'},
            status=status.HTTP_204_NO_CONTENT
        )


class AdminReviewStatsView(APIView):
    """
    GET /api/reviews/admin/stats/
    Aggregated statistics — no individual student data.

    Response:
    {
        "total":            42,
        "approved":         30,
        "flagged":          2,
        "pending":          12,
        "avg_rating":       4.2,
        "rating_breakdown": { "1": 1, "2": 2, "3": 5, "4": 18, "5": 16 },
        "category_breakdown": { "platform": 20, "content": 12, ... }
    }
    """
    permission_classes = [IsAuthenticated, IsAdmin]

    def get(self, request):
        all_reviews = Review.objects.all()

        total    = all_reviews.count()
        approved = all_reviews.filter(is_approved=True).count()
        flagged  = all_reviews.filter(is_flagged=True).count()
        avg      = all_reviews.aggregate(a=Avg('rating'))['a'] or 0.0

        # Rating breakdown 1–5
        rating_breakdown = {}
        for i in range(1, 6):
            rating_breakdown[str(i)] = all_reviews.filter(rating=i).count()

        # Category breakdown
        category_breakdown = dict(
            all_reviews
            .values_list('category')
            .annotate(c=Count('id'))
        )

        return Response({
            'total':              total,
            'approved':           approved,
            'flagged':            flagged,
            'pending':            total - approved,
            'avg_rating':         round(avg, 2),
            'rating_breakdown':   rating_breakdown,
            'category_breakdown': category_breakdown,
        })