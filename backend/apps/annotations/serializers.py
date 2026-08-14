from rest_framework import serializers
from .models import Annotation, AnnotationHistory
from apps.audio.serializers import AudioFileSerializer


class AnnotationHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.CharField(source='changed_by.get_full_name', read_only=True)

    class Meta:
        model = AnnotationHistory
        fields = ['id', 'changed_by_name', 'changes', 'version', 'created_at']


class AnnotationListSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.get_full_name', read_only=True)
    audio_title = serializers.CharField(source='audio.title', read_only=True)

    class Meta:
        model = Annotation
        fields = [
            'id', 'audio', 'audio_title', 'question', 'correct_answer',
            'category', 'sub_category', 'modality', 'language', 'status',
            'created_by', 'created_by_name', 'reviewed_by', 'reviewed_by_name',
            'version', 'created_at', 'updated_at'
        ]


class AnnotationDetailSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.get_full_name', read_only=True)
    reviewed_by_name = serializers.CharField(source='reviewed_by.get_full_name', read_only=True)
    audio_detail = AudioFileSerializer(source='audio', read_only=True)
    history = AnnotationHistorySerializer(many=True, read_only=True)
    review = serializers.SerializerMethodField()

    class Meta:
        model = Annotation
        fields = [
            'id', 'audio', 'audio_detail', 'question', 'choice_a', 'choice_b',
            'choice_c', 'choice_d', 'correct_answer', 'reasoning_chain', 'cue',
            'category', 'sub_category', 'modality', 'language', 'status',
            'created_by', 'created_by_name', 'reviewed_by', 'reviewed_by_name',
            'assigned_to', 'version', 'created_at', 'updated_at', 'history', 'review'
        ]
        read_only_fields = ['id', 'created_by', 'reviewed_by', 'version', 'created_at', 'updated_at']

    def get_review(self, obj):
        from apps.reviews.serializers import ReviewSerializer
        review = obj.reviews.last()
        if review:
            return ReviewSerializer(review).data
        return None


class AnnotationCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Annotation
        fields = [
            'audio', 'question', 'choice_a', 'choice_b', 'choice_c', 'choice_d',
            'correct_answer', 'reasoning_chain', 'cue', 'category', 'sub_category',
            'modality', 'language', 'status'
        ]

    def validate_status(self, value):
        allowed = [Annotation.Status.DRAFT, Annotation.Status.SUBMITTED]
        if value not in allowed:
            raise serializers.ValidationError('Status must be draft or submitted.')
        return value

    def create(self, validated_data):
        annotation = Annotation.objects.create(**validated_data)
        AnnotationHistory.objects.create(
            annotation=annotation,
            changed_by=self.context['request'].user,
            changes={'action': 'created', 'status': annotation.status},
            version=annotation.version
        )
        return annotation


class AnnotationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Annotation
        fields = [
            'question', 'choice_a', 'choice_b', 'choice_c', 'choice_d',
            'correct_answer', 'reasoning_chain', 'cue', 'category', 'sub_category',
            'modality', 'language', 'status'
        ]

    def validate_status(self, value):
        instance = self.instance
        user = self.context['request'].user
        allowed_transitions = {
            'draft': ['draft', 'submitted'],
            'submitted': ['draft'] if user.role in ['admin'] else ['submitted'],
            'under_review': ['approved', 'rejected'] if user.role in ['reviewer', 'admin'] else [],
            'approved': [],
            'rejected': ['draft'],
        }
        current_status = instance.status if instance else 'draft'
        if value not in allowed_transitions.get(current_status, [value]):
            raise serializers.ValidationError(f'Cannot transition from {current_status} to {value}.')
        return value

    def update(self, instance, validated_data):
        old_data = {field: getattr(instance, field) for field in validated_data}
        instance = super().update(instance, validated_data)
        instance.version += 1
        instance.save()
        AnnotationHistory.objects.create(
            annotation=instance,
            changed_by=self.context['request'].user,
            changes={'before': {k: str(v) for k, v in old_data.items()},
                     'after': {k: str(v) for k, v in validated_data.items()}},
            version=instance.version
        )
        return instance
