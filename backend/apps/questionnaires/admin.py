from django.contrib import admin
from .models import (
    Questionnaire,
    Question,
    QuestionOption,
    AudioQuestionnaire,
    QuestionnaireResponse,
    QuestionnaireAnswer,
)


class QuestionOptionInline(admin.TabularInline):
    model = QuestionOption
    extra = 1
    fields = ['value', 'label', 'order', 'tag_allowed', 'tag_required']
    ordering = ['order']


class QuestionInline(admin.StackedInline):
    model = Question
    extra = 1
    fields = ['question_id', 'question_text', 'question_type', 'order', 'required']
    ordering = ['order']


@admin.register(Questionnaire)
class QuestionnaireAdmin(admin.ModelAdmin):
    list_display = ['id', 'name', 'version', 'is_active', 'created_at']
    list_filter = ['is_active']
    search_fields = ['name', 'description']
    inlines = [QuestionInline]


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['id', 'questionnaire', 'question_id', 'question_text', 'required', 'order']
    list_filter = ['questionnaire', 'required', 'question_type']
    search_fields = ['question_id', 'question_text']
    inlines = [QuestionOptionInline]


@admin.register(QuestionOption)
class QuestionOptionAdmin(admin.ModelAdmin):
    list_display = ['id', 'question', 'value', 'label', 'order', 'tag_allowed', 'tag_required']
    list_filter = ['tag_allowed', 'tag_required', 'question__questionnaire']
    search_fields = ['value', 'label']


@admin.register(AudioQuestionnaire)
class AudioQuestionnaireAdmin(admin.ModelAdmin):
    list_display = ['id', 'audio', 'questionnaire', 'is_active', 'created_at']
    list_filter = ['is_active', 'questionnaire']
    search_fields = ['audio__title']
    raw_id_fields = ['audio']


class QuestionnaireAnswerInline(admin.TabularInline):
    model = QuestionnaireAnswer
    extra = 0
    readonly_fields = ['question', 'selected_option', 'tag', 'created_at']
    can_delete = False


@admin.register(QuestionnaireResponse)
class QuestionnaireResponseAdmin(admin.ModelAdmin):
    list_display = ['id', 'audio', 'questionnaire', 'user', 'status', 'submitted_at', 'created_at']
    list_filter = ['status', 'questionnaire']
    search_fields = ['user__email', 'user__username', 'audio__title']
    readonly_fields = ['created_at', 'updated_at', 'submitted_at']
    inlines = [QuestionnaireAnswerInline]


@admin.register(QuestionnaireAnswer)
class QuestionnaireAnswerAdmin(admin.ModelAdmin):
    list_display = ['id', 'response', 'question', 'selected_option', 'tag', 'created_at']
    list_filter = ['question__questionnaire']
    search_fields = ['tag']
    readonly_fields = ['created_at', 'updated_at']
