from django.db import models
from django.conf import settings


class Review(models.Model):
    class FinalStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'
        REVISION_REQUIRED = 'revision_required', 'Revision Required'

    annotation = models.ForeignKey(
        'annotations.Annotation', on_delete=models.CASCADE, related_name='reviews'
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
        null=True, related_name='reviews'
    )

    # Field-level revision flags
    question_revision = models.BooleanField(default=False)
    choices_revision = models.BooleanField(default=False)
    answer_revision = models.BooleanField(default=False)
    reasoning_revision = models.BooleanField(default=False)
    category_revision = models.BooleanField(default=False)
    modality_revision = models.BooleanField(default=False)
    cue_revision = models.BooleanField(default=False)

    # Comments
    comments = models.TextField(blank=True)

    # Final decision
    final_status = models.CharField(
        max_length=20, choices=FinalStatus.choices, default=FinalStatus.PENDING
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'reviews'
        ordering = ['-created_at']

    def __str__(self):
        return f"Review #{self.id} for Annotation #{self.annotation_id} - {self.final_status}"

    @property
    def has_revisions(self):
        return any([
            self.question_revision, self.choices_revision, self.answer_revision,
            self.reasoning_revision, self.category_revision, self.modality_revision,
            self.cue_revision
        ])
