from django.contrib import admin
from .models import AudioFile


@admin.register(AudioFile)
class AudioFileAdmin(admin.ModelAdmin):
    list_display = ['title', 'uploaded_by', 'file_format', 'duration', 'file_size', 'created_at']
    list_filter = ['file_format', 'is_processed']
    search_fields = ['title', 'description']
    readonly_fields = ['duration', 'file_size', 'file_format', 'sample_rate', 'created_at', 'updated_at']
