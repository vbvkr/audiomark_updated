from rest_framework import serializers
from .models import Review
from apps.annotations.models import Annotation


class ReviewSerializer(serializers.ModelSerializer):
    reviewer_name = serializers.CharField(source='reviewer.get_full_name', read_only=True)
    annotation_question = serializers.CharField(source='annotation.question', read_only=True)
    has_revisions = serializers.BooleanField(read_only=True)

    class Meta:
        model = Review
        fields = [
            'id', 'annotation', 'annotation_question', 'reviewer', 'reviewer_name',
            'question_revision', 'choices_revision', 'answer_revision',
            'reasoning_revision', 'category_revision', 'modality_revision',
            'cue_revision', 'comments', 'final_status', 'has_revisions',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'reviewer', 'created_at', 'updated_at']


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = [
            'annotation', 'question_revision', 'choices_revision', 'answer_revision',
            'reasoning_revision', 'category_revision', 'modality_revision',
            'cue_revision', 'comments', 'final_status'
        ]

    def validate_annotation(self, value):
        if value.status not in ['submitted', 'under_review']:
            raise serializers.ValidationError('Annotation must be submitted or under review.')
        return value

    def validate_final_status(self, value):
        if value not in ['approved', 'rejected', 'revision_required']:
            raise serializers.ValidationError('Invalid final status.')
        return value

    def create(self, validated_data):
        review = Review.objects.create(**validated_data)
        annotation = review.annotation

        # Update annotation status based on review decision
        if review.final_status == 'approved':
            annotation.status = 'approved'
        elif review.final_status == 'rejected':
            annotation.status = 'rejected'
        elif review.final_status == 'revision_required':
            annotation.status = 'draft'  # Send back to annotator

        annotation.reviewed_by = review.reviewer
        annotation.save()
        return review
