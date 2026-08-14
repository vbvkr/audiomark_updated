from django.contrib import admin
from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ['id', 'annotation', 'reviewer', 'final_status', 'has_revisions', 'created_at']
    list_filter = ['final_status']
    search_fields = ['comments', 'annotation__question']
    readonly_fields = ['created_at', 'updated_at']
