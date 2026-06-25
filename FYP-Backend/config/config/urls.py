"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from .views import api_root

urlpatterns = [
    path('', api_root, name='api-root'),
    path('admin/', admin.site.urls),
    path('api/', include('apps.accounts.urls')),
    path('api/students/', include('apps.students.urls')),
    path('api/admins/', include('apps.admins.urls')),
    path('api/chat/', include('apps.chat.urls')),
    path("api/materials/", include("apps.materials.urls")),
    path('api/quiz/', include('apps.quiz.urls')),
    path('api/flashcards/', include('apps.flashcards.urls')),
    path('api/summaries/', include('apps.summaries.urls')),
    path('api/notification/', include('apps.notification.urls')),
    path('api/saved-content/', include('apps.saved_content.urls')),
    path('api/video_recommendations/', include('apps.video_recommendations.urls')),
    path('api/analytics/', include('apps.analytics.urls')),
    path('api/chatbot/', include('apps.chatbot.urls')),
    path('api/reviews/', include('apps.reviews.urls')),
    path('api/pastpapers/', include('apps.pastpapers.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
