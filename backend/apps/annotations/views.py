from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Annotation, AnnotationHistory

from .serializers import (
    AnnotationListSerializer,
    AnnotationDetailSerializer,
    AnnotationCreateSerializer,
    AnnotationUpdateSerializer,
    AnnotationHistorySerializer
)

from apps.users.permissions import (
    IsAdminRole,
    IsReviewerOrAdmin,
    IsOwnerOrAdminOrReviewer
)


class AnnotationViewSet(viewsets.ModelViewSet):

    permission_classes = [IsAuthenticated]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter
    ]

    filterset_fields = [
        'status',
        'modality',
        'language',
        'category',
        'created_by',
        'audio'
    ]

    search_fields = [
        'question',
        'category',
        'sub_category',
        'reasoning_chain'
    ]

    ordering_fields = [
        'created_at',
        'updated_at',
        'status'
    ]

    # =====================================
    # QUERYSET
    # =====================================

    def get_queryset(self):

        user = self.request.user

        qs = Annotation.objects.select_related(
            'audio',
            'created_by',
            'reviewed_by'
        ).prefetch_related(
            'history',
            'reviews'
        )

        if user.role == 'annotator':
            return qs.filter(created_by=user)

        return qs

    # =====================================
    # SERIALIZER
    # =====================================

    def get_serializer_class(self):

        if self.action == 'create':
            return AnnotationCreateSerializer

        if self.action in ['update', 'partial_update']:
            return AnnotationUpdateSerializer

        if self.action == 'retrieve':
            return AnnotationDetailSerializer

        return AnnotationListSerializer

    # =====================================
    # CREATE
    # =====================================

    def perform_create(self, serializer):

        serializer.save(
            created_by=self.request.user
        )

    # =====================================
    # UPDATE
    # =====================================

    def update(self, request, *args, **kwargs):

        instance = self.get_object()

        if (
            request.user.role == 'annotator'
            and instance.created_by != request.user
        ):

            return Response(
                {'error': 'Permission denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if instance.status == 'approved':

            return Response(
                {'error': 'Cannot edit approved annotations.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        return super().update(request, *args, **kwargs)

    # =====================================
    # SUBMIT
    # =====================================

    @action(detail=True, methods=['post'])
    def submit(self, request, pk=None):

        annotation = self.get_object()

        if (
            annotation.created_by != request.user
            and request.user.role != 'admin'
        ):

            return Response(
                {'error': 'Permission denied.'},
                status=status.HTTP_403_FORBIDDEN
            )

        if annotation.status != 'draft':

            return Response(
                {'error': 'Only draft annotations can be submitted.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        annotation.status = 'submitted'
        annotation.save()

        AnnotationHistory.objects.create(
            annotation=annotation,
            changed_by=request.user,
            changes={'action': 'submitted'},
            version=annotation.version
        )

        return Response(
            AnnotationDetailSerializer(
                annotation,
                context={'request': request}
            ).data
        )

    # =====================================
    # START REVIEW
    # =====================================

    @action(
        detail=True,
        methods=['post'],
        permission_classes=[
            IsAuthenticated,
            IsReviewerOrAdmin
        ]
    )
    def start_review(self, request, pk=None):

        annotation = self.get_object()

        if annotation.status != 'submitted':

            return Response(
                {
                    'error':
                    'Annotation must be submitted to start review.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        annotation.status = 'under_review'
        annotation.reviewed_by = request.user
        annotation.save()

        return Response(
            AnnotationDetailSerializer(
                annotation,
                context={'request': request}
            ).data
        )

    # =====================================
    # HISTORY
    # =====================================

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):

        annotation = self.get_object()

        history = annotation.history.all()

        return Response(
            AnnotationHistorySerializer(
                history,
                many=True
            ).data
        )

    # =====================================
    # MY ANNOTATIONS
    # =====================================

    @action(detail=False, methods=['get'])
    def my_annotations(self, request):

        qs = Annotation.objects.filter(
            created_by=request.user
        ).order_by('-created_at')

        page = self.paginate_queryset(qs)

        if page is not None:

            return self.get_paginated_response(
                AnnotationListSerializer(
                    page,
                    many=True
                ).data
            )

        return Response(
            AnnotationListSerializer(
                qs,
                many=True
            ).data
        )

    # =====================================
    # PENDING REVIEW
    # =====================================

    @action(
        detail=False,
        methods=['get'],
        permission_classes=[
            IsAuthenticated,
            IsReviewerOrAdmin
        ]
    )
    def pending_review(self, request):

        qs = Annotation.objects.filter(
            status='submitted'
        ).order_by('-created_at')

        page = self.paginate_queryset(qs)

        if page is not None:

            return self.get_paginated_response(
                AnnotationListSerializer(
                    page,
                    many=True
                ).data
            )

        return Response(
            AnnotationListSerializer(
                qs,
                many=True
            ).data
        )

    # =====================================
    # AI QUESTION SUGGESTION FEATURE
    # =====================================

    @action(
        detail=False,
        methods=['post'],
        permission_classes=[IsAuthenticated]
    )
    def suggest_questions(self, request):

        filename = request.data.get(
            'filename',
            ''
        )

        modality = request.data.get(
            'modality',
            'speech'
        )

        suggestions = []

        # MUSIC
        if modality == 'music':

            suggestions = [
                f"What emotion does the music in '{filename}' convey?",
                f"What genre best describes this audio clip?",
                f"Which musical instrument is most dominant?",
                f"What is the tempo of the music?",
                f"Is the music calm, energetic, or sad?"
            ]

        # SPEECH
        elif modality == 'speech':

            suggestions = [
                f"What is the speaker talking about in '{filename}'?",
                f"What emotion is present in the speech?",
                f"What language is being spoken?",
                f"Is the speech formal or informal?",
                f"Is the speaker male or female?"
            ]

        # SOUND
        elif modality == 'sound':

            suggestions = [
                f"What environmental sound is heard in '{filename}'?",
                f"Is the sound indoor or outdoor?",
                f"What object is producing the sound?",
                f"Is the environment noisy or quiet?",
                f"What is the primary sound event?"
            ]

        # MIXED / OTHER
        else:

            suggestions = [
                f"What is happening in '{filename}'?",
                f"Describe the overall audio scene.",
                f"What is the main focus of this clip?",
                f"What important sounds can be identified?",
                f"What mood does this audio create?"
            ]

        return Response({
            "success": True,
            "suggestions": suggestions
        })