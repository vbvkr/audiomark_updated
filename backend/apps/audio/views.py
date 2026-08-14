from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import AudioFile
from .serializers import AudioFileSerializer, AudioFileCreateSerializer
from apps.users.permissions import IsAdminRole


class AudioFileViewSet(viewsets.ModelViewSet):
    queryset = AudioFile.objects.select_related('uploaded_by').all()
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['file_format', 'is_processed', 'uploaded_by']
    search_fields = ['title', 'description']
    ordering_fields = ['created_at', 'duration', 'file_size', 'title']

    def get_serializer_class(self):
        if self.action == 'create':
            return AudioFileCreateSerializer
        return AudioFileSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return AudioFile.objects.select_related('uploaded_by').all()
        return AudioFile.objects.select_related('uploaded_by').filter(uploaded_by=user)

    def perform_create(self, serializer):
        serializer.save(uploaded_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        if request.user.role != 'admin' and instance.uploaded_by != request.user:
            return Response({'error': 'Permission denied.'}, status=status.HTTP_403_FORBIDDEN)
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=False, methods=['get'])
    def my_uploads(self, request):
        queryset = AudioFile.objects.filter(uploaded_by=request.user).order_by('-created_at')
        serializer = AudioFileSerializer(queryset, many=True, context={'request': request})
        return Response(serializer.data)
