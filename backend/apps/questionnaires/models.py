from django.db import models
from django.conf import settings


class Questionnaire(models.Model):
    """
    A reusable questionnaire template that can be linked to one or more audio files.
    """
    name = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    version = models.PositiveIntegerField(default=1)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'questionnaires'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} (v{self.version})"


class Question(models.Model):
    """
    A single question belonging to a questionnaire.
    """
    QUESTION_TYPE_MCQ = 'mcq'
    QUESTION_TYPE_CHOICES = [
        (QUESTION_TYPE_MCQ, 'Multiple Choice'),
    ]

    questionnaire = models.ForeignKey(
        Questionnaire,
        on_delete=models.CASCADE,
        related_name='questions'
    )
    question_id = models.CharField(
        max_length=100,
        help_text='Unique identifier within the questionnaire, e.g. ques_1'
    )
    question_text = models.TextField()
    question_type = models.CharField(
        max_length=20,
        choices=QUESTION_TYPE_CHOICES,
        default=QUESTION_TYPE_MCQ
    )
    order = models.PositiveIntegerField(default=1)
    required = models.BooleanField(default=True)

    class Meta:
        db_table = 'questionnaire_questions'
        ordering = ['order']
        unique_together = [['questionnaire', 'question_id']]

    def __str__(self):
        return f"[{self.questionnaire.name}] Q{self.order}: {self.question_text[:60]}"


class QuestionOption(models.Model):
    """
    A single selectable option for an MCQ question.
    Supports optional/required tag input when selected.
    """
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='options'
    )
    value = models.CharField(max_length=100, help_text='Internal value, e.g. "other"')
    label = models.CharField(max_length=200, help_text='Display label, e.g. "Other"')
    order = models.PositiveIntegerField(default=1)
    tag_allowed = models.BooleanField(
        default=False,
        help_text='Whether a free-text tag input is shown when this option is selected'
    )
    tag_required = models.BooleanField(
        default=False,
        help_text='Whether the tag is mandatory when this option is selected'
    )

    class Meta:
        db_table = 'questionnaire_options'
        ordering = ['order']
        unique_together = [['question', 'value']]

    def __str__(self):
        return f"{self.question.question_id} → {self.label}"


class AudioQuestionnaire(models.Model):
    """
    Associates an existing audio file with a questionnaire.
    An audio file can have at most one active questionnaire.
    """
    audio = models.ForeignKey(
        'audio.AudioFile',
        on_delete=models.CASCADE,
        related_name='questionnaire_links'
    )
    questionnaire = models.ForeignKey(
        Questionnaire,
        on_delete=models.CASCADE,
        related_name='audio_links'
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'audio_questionnaires'
        unique_together = [['audio', 'questionnaire']]

    def __str__(self):
        return f"Audio:{self.audio_id} ↔ {self.questionnaire.name}"


class QuestionnaireResponse(models.Model):
    """
    Stores a user's response session for a specific audio + questionnaire pair.
    Unique per (audio, questionnaire, user) to prevent duplicate submissions.
    """
    STATUS_DRAFT = 'draft'
    STATUS_SUBMITTED = 'submitted'
    STATUS_CHOICES = [
        (STATUS_DRAFT, 'Draft'),
        (STATUS_SUBMITTED, 'Submitted'),
    ]

    audio = models.ForeignKey(
        'audio.AudioFile',
        on_delete=models.CASCADE,
        related_name='questionnaire_responses'
    )
    questionnaire = models.ForeignKey(
        Questionnaire,
        on_delete=models.CASCADE,
        related_name='responses'
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='questionnaire_responses'
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default=STATUS_DRAFT
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    submitted_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'questionnaire_responses'
        ordering = ['-created_at']
        unique_together = [['audio', 'questionnaire', 'user']]

    def __str__(self):
        return f"Response #{self.id} — {self.user} — {self.status}"


class QuestionnaireAnswer(models.Model):
    """
    Stores a user's answer to a single question within a response session.
    """
    response = models.ForeignKey(
        QuestionnaireResponse,
        on_delete=models.CASCADE,
        related_name='answers'
    )
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='answers'
    )
    selected_option = models.ForeignKey(
        QuestionOption,
        on_delete=models.CASCADE,
        related_name='answers'
    )
    tag = models.TextField(
        blank=True,
        help_text='Free-text tag if the selected option allows/requires it'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'questionnaire_answers'
        unique_together = [['response', 'question']]

    def __str__(self):
        return f"Answer: {self.question.question_id} → {self.selected_option.value}"
