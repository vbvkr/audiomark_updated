from django.contrib import admin
from .models import Annotation, AnnotationHistory


@admin.register(Annotation)
class AnnotationAdmin(admin.ModelAdmin):
    list_display = ['id', 'audio', 'question_preview', 'status', 'created_by', 'created_at']
    list_filter = ['status', 'modality', 'language', 'category']
    search_fields = ['question', 'category', 'reasoning_chain']
    readonly_fields = ['created_at', 'updated_at', 'version']
    raw_id_fields = ['audio', 'created_by', 'reviewed_by', 'assigned_to']

    def question_preview(self, obj):
        return obj.question[:60] + '…' if len(obj.question) > 60 else obj.question
    question_preview.short_description = 'Question'


@admin.register(AnnotationHistory)
class AnnotationHistoryAdmin(admin.ModelAdmin):
    list_display = ['annotation', 'changed_by', 'version', 'created_at']
    readonly_fields = ['created_at']
