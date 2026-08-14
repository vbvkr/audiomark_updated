from django.db import models
from django.conf import settings


def audio_upload_path(instance, filename):
    return f'audio/{instance.uploaded_by.id}/{filename}'


class AudioFile(models.Model):
    title = models.CharField(max_length=300)
    audio_file = models.FileField(upload_to=audio_upload_path)
    description = models.TextField(blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='uploaded_audio'
    )
    duration = models.FloatField(null=True, blank=True, help_text='Duration in seconds')
    file_size = models.BigIntegerField(null=True, blank=True, help_text='File size in bytes')
    file_format = models.CharField(max_length=10, blank=True)
    sample_rate = models.IntegerField(null=True, blank=True)
    is_processed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'audio_files'
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    @property
    def file_url(self):
        if self.audio_file:
            return self.audio_file.url
        return None

    @property
    def annotation_count(self):
        return self.annotations.count()
