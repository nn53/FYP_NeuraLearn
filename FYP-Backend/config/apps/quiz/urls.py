from django.urls import path
from . import views

urlpatterns = [
    path('', views.QuizListCreateView.as_view(), name='quiz-list-create'),

    path('generate-ai/', views.AIGenerateQuizView.as_view(), name='quiz-generate-ai'),
    path('my-results/', views.MyResultsView.as_view(), name='my-results'),
    path('results/<int:result_id>/marks/', views.SetAdminMarksView.as_view(), name='set-marks'),

    path('student-generate/', views.StudentAIGenerateView.as_view(), name='quiz-student-generate'),
    path('student-history/', views.StudentQuizHistoryView.as_view(), name='quiz-student-history'),

    path('<int:pk>/', views.QuizDetailView.as_view(), name='quiz-detail'),
    path('<int:pk>/publish/', views.QuizTogglePublishView.as_view(), name='quiz-publish'),
    path('<int:pk>/questions/', views.QuizQuestionsView.as_view(), name='quiz-questions'),
    path('<int:pk>/questions/<int:question_id>/', views.QuestionDetailView.as_view(), name='question-detail'),
    path('<int:pk>/start/', views.StartQuizView.as_view(), name='quiz-start'),
    path('<int:pk>/submit/', views.SubmitQuizView.as_view(), name='quiz-submit'),
    path('<int:pk>/results/', views.QuizResultsView.as_view(), name='quiz-results'),
    path('<int:pk>/attempts/', views.QuizAttemptsView.as_view(), name='quiz-attempts'),
]