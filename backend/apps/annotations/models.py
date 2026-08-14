from django.db import models
from django.conf import settings


class Annotation(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        SUBMITTED = 'submitted', 'Submitted'
        UNDER_REVIEW = 'under_review', 'Under Review'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    class CorrectAnswer(models.TextChoices):
        A = 'A', 'A'
        B = 'B', 'B'
        C = 'C', 'C'
        D = 'D', 'D'

    class Modality(models.TextChoices):
        SPEECH = 'speech', 'Speech'
        MUSIC = 'music', 'Music'
        SOUND = 'sound', 'Sound'
        MIXED = 'mixed', 'Mixed'

    class Language(models.TextChoices):
        ENGLISH = 'en', 'English'
        HINDI = 'hi', 'Hindi'
        MANDARIN = 'zh', 'Mandarin'
        SPANISH = 'es', 'Spanish'
        FRENCH = 'fr', 'French'
        ARABIC = 'ar', 'Arabic'
        OTHER = 'other', 'Other'

    # Core relationships
    audio = models.ForeignKey(
        'audio.AudioFile', on_delete=models.CASCADE, related_name='annotations'
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, related_name='annotations'
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='reviewed_annotations'
    )
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, blank=True, related_name='assigned_annotations'
    )

    # MCQ Fields
    question = models.TextField()
    choice_a = models.TextField()
    choice_b = models.TextField()
    choice_c = models.TextField()
    choice_d = models.TextField()
    correct_answer = models.CharField(max_length=1, choices=CorrectAnswer.choices)

    # Reasoning & Context
    reasoning_chain = models.TextField(help_text='Chain-of-thought reasoning')
    cue = models.TextField(blank=True, help_text='Audio cue or hint')

    # Classification
    category = models.CharField(max_length=100)
    sub_category = models.CharField(max_length=100, blank=True)
    modality = models.CharField(max_length=20, choices=Modality.choices, default=Modality.SPEECH)
    language = models.CharField(max_length=10, choices=Language.choices, default=Language.ENGLISH)

    # Status
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)

    # Metadata
    version = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'annotations'
        ordering = ['-created_at']

    def __str__(self):
        return f"Annotation #{self.id} - {self.status}"


class AnnotationHistory(models.Model):
    annotation = models.ForeignKey(Annotation, on_delete=models.CASCADE, related_name='history')
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    changes = models.JSONField(default=dict)
    version = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'annotation_history'
        ordering = ['-created_at']
