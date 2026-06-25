from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Video, VideoRecommendation
from .serializers import VideoSerializer, VideoWriteSerializer, VideoRecommendationSerializer
from .services.recommendation_service import get_ai_recommendations, suggest_youtube_queries
from .services.youtube_service import search_youtube
from .permissions import IsAdmin, IsStudent


# ─────────────────────────────────────────
# ADMIN VIEWS
# ─────────────────────────────────────────

class VideoListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return Video.objects.filter(is_active=True)

    def get_serializer_class(self):
        return VideoWriteSerializer if self.request.method == 'POST' else VideoSerializer

    def create(self, request, *args, **kwargs):
        serializer = VideoWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        video = serializer.save(uploaded_by=request.user)
        return Response(
            VideoSerializer(video, context={'request': request}).data,
            status=status.HTTP_201_CREATED
        )


class VideoDetailView(generics.RetrieveDestroyAPIView):
    permission_classes = [IsAdmin]
    serializer_class = VideoSerializer

    def get_queryset(self):
        return Video.objects.filter(is_active=True)

    def destroy(self, request, *args, **kwargs):
        video = self.get_object()
        video.is_active = False
        video.save()
        return Response({"detail": "Video removed successfully."})


# ─────────────────────────────────────────
# STUDENT VIEWS
# ─────────────────────────────────────────

class StudentVideoListView(APIView):
    """GET /api/video_recommendations/student/"""
    permission_classes = [IsStudent]

    def get(self, request):
        queryset = Video.objects.filter(is_active=True)
        results  = []
        for video in queryset:
            link = video.youtube_url or (
                request.build_absolute_uri(video.video_file.url)
                if video.video_file else ''
            )
            results.append({
                'id':            video.id,
                'title':         video.title,
                'link':          link,
                'related_topic': video.topic,
                'description':   video.description,
                'thumbnail_url': '',
                'channel_name':  '',
                'source':        'admin',
                'reason':        '',
                'created_at':    video.created_at.isoformat(),
            })
        return Response(results)


class MyAIRecommendationsView(APIView):
    """GET /api/video_recommendations/my-ai-recommendations/"""
    permission_classes = [IsStudent]

    def get(self, request):
        recs = VideoRecommendation.objects.filter(
            student=request.user
        ).select_related('video')
        serializer = VideoRecommendationSerializer(
            recs, many=True, context={'request': request}
        )
        return Response(serializer.data)


class SuggestYouTubeQueriesView(APIView):
    """
    POST /api/video_recommendations/suggest-queries/
    Body: { query?: string }
    Returns Gemini-suggested YouTube search queries.
    """
    permission_classes = [IsStudent]

    def post(self, request):
        user_query = request.data.get('query', '').strip()
        queries    = suggest_youtube_queries(request.user, user_query)
        return Response({'queries': queries})


class YouTubeRecommendView(APIView):
    """
    POST /api/video_recommendations/recommend/
    Body: { query: string, max_results?: int }
    Searches YouTube, saves results, returns them.
    """
    permission_classes = [IsStudent]

    def post(self, request):
        query       = request.data.get('query', '').strip()
        max_results = int(request.data.get('max_results', 5))

        if not query:
            return Response(
                {"detail": "query is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        yt_results = search_youtube(query, max_results)

        if not yt_results:
            return Response(
                {"detail": "No YouTube results found. Try a different query."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        saved_recs = []
        for item in yt_results:
            rec, _ = VideoRecommendation.objects.update_or_create(
                student=request.user,
                youtube_video_id=item['youtube_video_id'],
                defaults={
                    'title':         item['title'],
                    'description':   item['description'],
                    'thumbnail_url': item['thumbnail_url'],
                    'channel_name':  item['channel_name'],
                    'reason':        f'Found via search: "{query}"',
                    'source':        'youtube',
                    'video':         None,
                }
            )
            saved_recs.append(rec)

        serializer = VideoRecommendationSerializer(
            saved_recs, many=True, context={'request': request}
        )
        return Response({
            'query':           query,
            'total':           len(saved_recs),
            'recommendations': serializer.data,
        })