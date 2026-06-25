from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404

from .models import SavedContent
from .serializers import SavedContentSerializer


class SavedContentListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/saved-content/        → List all saved items for the logged-in student
    POST /api/saved-content/        → Save a new summary or video
    """
    serializer_class = SavedContentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        """
        Students only see their own saved items.
        Admins can optionally pass ?user_id= to inspect a student's list.
        """
        user = self.request.user
        queryset = SavedContent.objects.filter(user=user)

        # Optional filter by content_type: ?type=summary or ?type=video
        content_type = self.request.query_params.get('type')
        if content_type in ('summary', 'video'):
            queryset = queryset.filter(content_type=content_type)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        serializer.save(
            user=user,
            saved_by=user.username,
            created_by=user.username,
            updated_by=user.username,
        )


class SavedContentDetailView(generics.RetrieveDestroyAPIView):
    """
    GET    /api/saved-content/<pk>/  → Retrieve one saved item
    DELETE /api/saved-content/<pk>/  → Unsave / remove it
    """
    serializer_class = SavedContentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SavedContent.objects.filter(user=self.request.user)

    def get_object(self):
        obj = get_object_or_404(SavedContent, pk=self.kwargs['pk'])
        # Ensure the requesting user owns this saved item
        if obj.user != self.request.user:
            raise PermissionDenied("You do not have permission to access this item.")
        return obj


class UnsaveByContentView(generics.GenericAPIView):
    """
    DELETE /api/saved-content/unsave/
    Body:  { "content_type": "summary", "content_id": 3 }

    Convenience endpoint so the frontend can unsave
    by content identity rather than by save record pk.
    """
    permission_classes = [IsAuthenticated]

    def delete(self, request, *args, **kwargs):
        content_type = request.data.get('content_type')
        content_id = request.data.get('content_id')

        if not content_type or not content_id:
            return Response(
                {"detail": "Both content_type and content_id are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        deleted_count, _ = SavedContent.objects.filter(
            user=request.user,
            content_type=content_type,
            content_id=content_id
        ).delete()

        if deleted_count == 0:
            return Response(
                {"detail": "No matching saved item found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            {"detail": "Item unsaved successfully."},
            status=status.HTTP_204_NO_CONTENT
        )