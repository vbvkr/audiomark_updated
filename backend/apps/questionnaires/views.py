from django.utils import timezone
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.audio.models import AudioFile
from .models import (
    AudioQuestionnaire,
    Question,
    QuestionOption,
    QuestionnaireResponse,
    QuestionnaireAnswer,
)
from .serializers import (
    AudioListItemSerializer,
    AudioQuestionnaireDetailSerializer,
    QuestionnaireSubmitSerializer,
    QuestionnaireResponseSerializer,
)


# ---------------------------------------------------------------------------
# GET /api/questionnaires/audios/
# Returns all audio files the current user has access to,
# with a flag indicating whether a questionnaire has been configured.
# ---------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def audio_list(request):
    """
    List audio files available for questionnaire.
    Admins see all audio. Annotators/reviewers see their uploaded files.
    """
    user = request.user
    search = request.query_params.get('search', '').strip()

    if user.role == 'admin':
        qs = AudioFile.objects.select_related('uploaded_by').prefetch_related('questionnaire_links').all()
    else:
        qs = AudioFile.objects.select_related('uploaded_by').prefetch_related('questionnaire_links').filter(uploaded_by=user)

    if search:
        qs = qs.filter(title__icontains=search)

    qs = qs.order_by('-created_at')

    serializer = AudioListItemSerializer(qs, many=True, context={'request': request})
    return Response(serializer.data)


# ---------------------------------------------------------------------------
# GET /api/questionnaires/audio/<audio_id>/
# Returns the audio file + its active questionnaire + questions + options.
# ---------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def audio_questionnaire_detail(request, audio_id):
    """
    Retrieve the active questionnaire configured for the given audio file.
    Also returns whether the current user has already submitted a response.
    """
    try:
        audio = AudioFile.objects.get(pk=audio_id)
    except AudioFile.DoesNotExist:
        return Response(
            {'error': 'Audio file not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    try:
        link = (
            AudioQuestionnaire.objects
            .select_related('audio', 'questionnaire')
            .prefetch_related('questionnaire__questions__options')
            .get(audio=audio, is_active=True)
        )
    except AudioQuestionnaire.DoesNotExist:
        return Response(
            {'error': 'No active questionnaire configured for this audio.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # Check if user already submitted
    existing_response = QuestionnaireResponse.objects.filter(
        audio=audio,
        questionnaire=link.questionnaire,
        user=request.user
    ).first()

    data = AudioQuestionnaireDetailSerializer(link, context={'request': request}).data
    data['already_submitted'] = (
        existing_response is not None and
        existing_response.status == QuestionnaireResponse.STATUS_SUBMITTED
    )
    if existing_response:
        data['response_id'] = existing_response.id
        data['response_status'] = existing_response.status

    return Response(data)


# ---------------------------------------------------------------------------
# POST /api/questionnaires/audio/<audio_id>/submit/
# Validates and saves the questionnaire response.
# ---------------------------------------------------------------------------

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_questionnaire(request, audio_id):
    """
    Submit questionnaire answers for a specific audio.

    Expected body:
    {
        "answers": [
            {"question_id": "ques_1", "selected_option": "other", "tag": "Regional folk"},
            {"question_id": "ques_2", "selected_option": "hindi", "tag": ""}
        ]
    }

    Backend validation:
    1. Audio exists
    2. Questionnaire exists for audio
    3. No duplicate submission
    4. All required questions answered
    5. Selected option belongs to the question
    6. tag_required is satisfied (using DB values, not frontend values)
    7. tag_allowed is respected (tag cleared if not allowed)
    """
    # -- 1. Validate audio exists --
    try:
        audio = AudioFile.objects.get(pk=audio_id)
    except AudioFile.DoesNotExist:
        return Response(
            {'error': 'Audio file not found.'},
            status=status.HTTP_404_NOT_FOUND
        )

    # -- 2. Validate questionnaire exists --
    try:
        link = AudioQuestionnaire.objects.select_related('questionnaire').get(
            audio=audio, is_active=True
        )
    except AudioQuestionnaire.DoesNotExist:
        return Response(
            {'error': 'No active questionnaire configured for this audio.'},
            status=status.HTTP_404_NOT_FOUND
        )

    questionnaire = link.questionnaire

    # -- 3. Check for duplicate submission --
    existing = QuestionnaireResponse.objects.filter(
        audio=audio,
        questionnaire=questionnaire,
        user=request.user,
        status=QuestionnaireResponse.STATUS_SUBMITTED
    ).first()

    if existing:
        return Response(
            {'error': 'You have already submitted a response for this audio questionnaire.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    # -- 4. Validate serializer structure --
    submit_serializer = QuestionnaireSubmitSerializer(data=request.data)
    if not submit_serializer.is_valid():
        return Response(submit_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    answers_data = submit_serializer.validated_data['answers']

    # Build answer map: question_id → {selected_option, tag}
    answer_map = {a['question_id']: a for a in answers_data}

    # -- 5. Load all questions for this questionnaire --
    questions = list(
        Question.objects.filter(questionnaire=questionnaire)
        .prefetch_related('options')
        .order_by('order')
    )

    field_errors = {}
    validated_answers = []  # list of (question, option, tag)

    for question in questions:
        q_id = question.question_id
        answer = answer_map.get(q_id)

        # Check required questions have an answer
        if question.required and not answer:
            field_errors[q_id] = 'This question is required.'
            continue

        if not answer:
            # Optional question not answered — skip
            continue

        selected_option_value = answer.get('selected_option', '')
        tag_value = answer.get('tag', '') or ''

        # Validate selected option exists and belongs to this question
        try:
            option = question.options.get(value=selected_option_value)
        except QuestionOption.DoesNotExist:
            field_errors[q_id] = f'Invalid option "{selected_option_value}" for this question.'
            continue

        # -- 6. Validate tag_required (using DB values) --
        if option.tag_required and not tag_value.strip():
            field_errors[q_id] = 'A tag is required for the selected option.'
            continue

        # -- 7. Respect tag_allowed (clear tag if not allowed) --
        if not option.tag_allowed:
            tag_value = ''

        validated_answers.append((question, option, tag_value))

    if field_errors:
        return Response(
            {'errors': field_errors},
            status=status.HTTP_400_BAD_REQUEST
        )

    # -- Save response and answers --
    # Use get_or_create so a partial draft can be upgraded to submitted
    response_obj, _ = QuestionnaireResponse.objects.get_or_create(
        audio=audio,
        questionnaire=questionnaire,
        user=request.user,
        defaults={'status': QuestionnaireResponse.STATUS_DRAFT}
    )

    # Clear any previously saved answers (in case of re-submission of a draft)
    response_obj.answers.all().delete()

    # Create answers
    answer_objects = []
    for question, option, tag_value in validated_answers:
        answer_objects.append(
            QuestionnaireAnswer(
                response=response_obj,
                question=question,
                selected_option=option,
                tag=tag_value,
            )
        )
    QuestionnaireAnswer.objects.bulk_create(answer_objects)

    # Mark response as submitted
    response_obj.status = QuestionnaireResponse.STATUS_SUBMITTED
    response_obj.submitted_at = timezone.now()
    response_obj.save()

    return Response(
        {
            'success': True,
            'message': 'Questionnaire submitted successfully.',
            'response_id': response_obj.id,
            'submitted_at': response_obj.submitted_at,
        },
        status=status.HTTP_201_CREATED
    )


# ---------------------------------------------------------------------------
# GET /api/questionnaires/responses/
# Lists the current user's submitted responses. Admins see all.
# ---------------------------------------------------------------------------

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def response_list(request):
    """
    List questionnaire responses.
    Regular users see only their own. Admins see all.
    """
    user = request.user

    if user.role == 'admin':
        qs = (
            QuestionnaireResponse.objects
            .select_related('audio', 'questionnaire', 'user')
            .prefetch_related('answers__question', 'answers__selected_option')
            .all()
        )
    else:
        qs = (
            QuestionnaireResponse.objects
            .select_related('audio', 'questionnaire', 'user')
            .prefetch_related('answers__question', 'answers__selected_option')
            .filter(user=user)
        )

    qs = qs.order_by('-created_at')

    serializer = QuestionnaireResponseSerializer(qs, many=True)
    return Response(serializer.data)
