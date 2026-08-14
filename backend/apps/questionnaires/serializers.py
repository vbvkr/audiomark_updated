from rest_framework import serializers
from apps.audio.serializers import AudioFileSerializer
from .models import (
    Questionnaire,
    Question,
    QuestionOption,
    AudioQuestionnaire,
    QuestionnaireResponse,
    QuestionnaireAnswer,
)


# ---------------------------------------------------------------------------
# Option serializer
# ---------------------------------------------------------------------------

class QuestionOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuestionOption
        fields = ['id', 'value', 'label', 'order', 'tag_allowed', 'tag_required']


# ---------------------------------------------------------------------------
# Question serializer
# ---------------------------------------------------------------------------

class QuestionSerializer(serializers.ModelSerializer):
    options = QuestionOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = [
            'id', 'question_id', 'question_text', 'question_type',
            'order', 'required', 'options'
        ]


# ---------------------------------------------------------------------------
# Full questionnaire detail (audio + questionnaire + questions)
# Used for the GET /audio/{id}/ endpoint
# ---------------------------------------------------------------------------

class AudioQuestionnaireDetailSerializer(serializers.Serializer):
    """
    Read-only serializer that assembles audio info + questionnaire + questions
    into a single response payload.
    """
    audio = serializers.SerializerMethodField()
    questionnaire = serializers.SerializerMethodField()
    questions = serializers.SerializerMethodField()

    def get_audio(self, obj):
        # obj is an AudioQuestionnaire instance
        request = self.context.get('request')
        audio = obj.audio
        return {
            'id': audio.id,
            'title': audio.title,
            'file_url': request.build_absolute_uri(audio.audio_file.url) if audio.audio_file and request else audio.file_url,
            'description': audio.description,
            'duration': audio.duration,
            'file_format': audio.file_format,
        }

    def get_questionnaire(self, obj):
        q = obj.questionnaire
        return {
            'id': q.id,
            'name': q.name,
            'description': q.description,
            'version': q.version,
        }

    def get_questions(self, obj):
        questions = obj.questionnaire.questions.prefetch_related('options').order_by('order')
        return QuestionSerializer(questions, many=True).data


# ---------------------------------------------------------------------------
# Audio list item (lightweight, for selector dropdown)
# ---------------------------------------------------------------------------

class AudioListItemSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    title = serializers.CharField()
    file_url = serializers.SerializerMethodField()
    duration = serializers.FloatField()
    file_format = serializers.CharField()
    has_questionnaire = serializers.SerializerMethodField()

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.audio_file and request:
            return request.build_absolute_uri(obj.audio_file.url)
        return obj.file_url

    def get_has_questionnaire(self, obj):
        return obj.questionnaire_links.filter(is_active=True).exists()


# ---------------------------------------------------------------------------
# Answer submission serializer
# Used for validating each answer in the POST /submit/ body
# ---------------------------------------------------------------------------

class AnswerSubmitSerializer(serializers.Serializer):
    question_id = serializers.CharField()
    selected_option = serializers.CharField()
    tag = serializers.CharField(allow_blank=True, allow_null=True, required=False, default='')

    def to_internal_value(self, data):
        result = super().to_internal_value(data)
        if result.get('tag') is None:
            result['tag'] = ''
        return result


class QuestionnaireSubmitSerializer(serializers.Serializer):
    answers = AnswerSubmitSerializer(many=True)

    def validate_answers(self, answers):
        if not answers:
            raise serializers.ValidationError('At least one answer must be provided.')
        return answers


# ---------------------------------------------------------------------------
# Response / Answer read serializers (for listing saved responses)
# ---------------------------------------------------------------------------

class QuestionnaireAnswerReadSerializer(serializers.ModelSerializer):
    question_id = serializers.CharField(source='question.question_id', read_only=True)
    question_text = serializers.CharField(source='question.question_text', read_only=True)
    selected_option_value = serializers.CharField(source='selected_option.value', read_only=True)
    selected_option_label = serializers.CharField(source='selected_option.label', read_only=True)

    class Meta:
        model = QuestionnaireAnswer
        fields = [
            'id', 'question_id', 'question_text',
            'selected_option_value', 'selected_option_label',
            'tag', 'created_at', 'updated_at'
        ]


class QuestionnaireResponseSerializer(serializers.ModelSerializer):
    audio_title = serializers.CharField(source='audio.title', read_only=True)
    questionnaire_name = serializers.CharField(source='questionnaire.name', read_only=True)
    user_email = serializers.CharField(source='user.email', read_only=True)
    answers = QuestionnaireAnswerReadSerializer(many=True, read_only=True)

    class Meta:
        model = QuestionnaireResponse
        fields = [
            'id', 'audio', 'audio_title', 'questionnaire', 'questionnaire_name',
            'user', 'user_email', 'status', 'created_at', 'updated_at',
            'submitted_at', 'answers'
        ]
