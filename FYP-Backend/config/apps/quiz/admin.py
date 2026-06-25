from django.contrib import admin
from .models import Quiz, Question, Option, QuizAttempt, Answer


class OptionInline(admin.TabularInline):
    model = Option
    extra = 4
    fields = ['text', 'is_correct', 'order']


class QuestionInline(admin.StackedInline):
    model = Question
    extra = 0
    fields = ['text', 'question_type', 'marks', 'order', 'explanation']
    show_change_link = True


@admin.register(Quiz)
class QuizAdmin(admin.ModelAdmin):
    list_display = [
        'title', 'created_by', 'status', 'duration_minutes',
        'starts_at', 'ends_at', 'ai_generated', 'created_at'
    ]
    list_filter = ['status', 'ai_generated']
    search_fields = ['title', 'created_by__username']
    inlines = [QuestionInline]
    readonly_fields = ['ai_generated', 'ai_source_topic', 'ai_source_pdf_url']


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['text', 'quiz', 'question_type', 'marks', 'order']
    list_filter = ['question_type', 'quiz']
    inlines = [OptionInline]


@admin.register(QuizAttempt)
class QuizAttemptAdmin(admin.ModelAdmin):
    list_display = [
        'student', 'quiz', 'status', 'score',
        'total_marks', 'percentage', 'started_at', 'submitted_at'
    ]
    list_filter = ['status', 'quiz']
    readonly_fields = ['score', 'total_marks', 'percentage']


@admin.register(Answer)
class AnswerAdmin(admin.ModelAdmin):
    list_display = ['attempt', 'question', 'selected_option', 'is_correct']
    list_filter = ['is_correct']