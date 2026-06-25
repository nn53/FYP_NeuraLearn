from django.urls import path
from .views import (
    VideoListCreateView,
    VideoDetailView,
    StudentVideoListView,
    MyAIRecommendationsView,
    SuggestYouTubeQueriesView,
    YouTubeRecommendView,
)

urlpatterns = [
    path('',                        VideoListCreateView.as_view(),      name='video-list-create'),
    path('<int:pk>/',               VideoDetailView.as_view(),          name='video-detail'),
    path('student/',                StudentVideoListView.as_view(),     name='video-student-list'),
    path('my-ai-recommendations/',  MyAIRecommendationsView.as_view(),  name='video-ai-history'),
    path('suggest-queries/',        SuggestYouTubeQueriesView.as_view(),name='video-suggest-queries'),
    path('recommend/',              YouTubeRecommendView.as_view(),     name='video-recommend'),
]