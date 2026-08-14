from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Review
from .serializers import ReviewSerializer, ReviewCreateSerializer
from apps.users.permissions import IsReviewerOrAdmin


class ReviewViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsReviewerOrAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['final_status', 'reviewer', 'annotation']
    search_fields = ['comments', 'annotation__question']
    ordering_fields = ['created_at', 'final_status']

    def get_queryset(self):
        user = self.request.user
        qs = Review.objects.select_related('annotation', 'reviewer').all()
        if user.role == 'reviewer':
            return qs.filter(reviewer=user)
        return qs

    def get_serializer_class(self):
        if self.action == 'create':
            return ReviewCreateSerializer
        return ReviewSerializer

    def perform_create(self, serializer):
        serializer.save(reviewer=self.request.user)

    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        if instance.reviewer != request.user and request.user.role != 'admin':
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        return super().update(request, *args, **kwargs)

    @action(detail=False, methods=['get'])
    def my_reviews(self, request):
        qs = Review.objects.filter(reviewer=request.user).order_by('-created_at')
        page = self.paginate_queryset(qs)
        if page is not None:
            return self.get_paginated_response(ReviewSerializer(page, many=True).data)
        return Response(ReviewSerializer(qs, many=True).data)
