from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model

from apps.annotations.models import Annotation
from apps.audio.models import AudioFile
from apps.reviews.models import Review
from apps.users.permissions import IsAdminRole

User = get_user_model()


class DashboardStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        now = timezone.now()
        thirty_days_ago = now - timedelta(days=30)
        seven_days_ago = now - timedelta(days=7)

        if user.role == 'annotator':
            return self._annotator_stats(user, now, seven_days_ago)
        elif user.role == 'reviewer':
            return self._reviewer_stats(user, now, seven_days_ago)
        else:
            return self._admin_stats(now, thirty_days_ago, seven_days_ago)

    def _annotator_stats(self, user, now, week_ago):
        annotations = Annotation.objects.filter(created_by=user)
        return Response({
            'total_annotations': annotations.count(),
            'draft': annotations.filter(status='draft').count(),
            'submitted': annotations.filter(status='submitted').count(),
            'under_review': annotations.filter(status='under_review').count(),
            'approved': annotations.filter(status='approved').count(),
            'rejected': annotations.filter(status='rejected').count(),
            'this_week': annotations.filter(created_at__gte=week_ago).count(),
            'audio_uploaded': AudioFile.objects.filter(uploaded_by=user).count(),
            'recent_annotations': self._recent_annotations(annotations),
        })

    def _reviewer_stats(self, user, now, week_ago):
        reviews = Review.objects.filter(reviewer=user)
        pending = Annotation.objects.filter(status='submitted').count()
        return Response({
            'total_reviews': reviews.count(),
            'approved': reviews.filter(final_status='approved').count(),
            'rejected': reviews.filter(final_status='rejected').count(),
            'revision_required': reviews.filter(final_status='revision_required').count(),
            'pending_review': pending,
            'this_week': reviews.filter(created_at__gte=week_ago).count(),
        })

    def _admin_stats(self, now, month_ago, week_ago):
        annotations = Annotation.objects.all()
        status_dist = annotations.values('status').annotate(count=Count('id'))

        # Weekly trend (last 7 days by day)
        weekly_data = []
        for i in range(7):
            day = now - timedelta(days=i)
            day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
            day_end = day_start + timedelta(days=1)
            count = annotations.filter(created_at__range=(day_start, day_end)).count()
            weekly_data.append({
                'date': day_start.strftime('%Y-%m-%d'),
                'count': count
            })

        top_annotators = User.objects.filter(role='annotator').annotate(
            annotation_count=Count('annotations')
        ).order_by('-annotation_count')[:5]

        return Response({
            'total_annotations': annotations.count(),
            'total_audio': AudioFile.objects.count(),
            'total_users': User.objects.count(),
            'total_annotators': User.objects.filter(role='annotator').count(),
            'total_reviewers': User.objects.filter(role='reviewer').count(),
            'pending_review': annotations.filter(status='submitted').count(),
            'approved': annotations.filter(status='approved').count(),
            'rejected': annotations.filter(status='rejected').count(),
            'under_review': annotations.filter(status='under_review').count(),
            'draft': annotations.filter(status='draft').count(),
            'this_month': annotations.filter(created_at__gte=month_ago).count(),
            'this_week': annotations.filter(created_at__gte=week_ago).count(),
            'status_distribution': list(status_dist),
            'weekly_trend': list(reversed(weekly_data)),
            'top_annotators': [
                {
                    'name': u.get_full_name() or u.username,
                    'email': u.email,
                    'count': u.annotation_count
                } for u in top_annotators
            ],
            'modality_distribution': list(
                annotations.values('modality').annotate(count=Count('id'))
            ),
        })

    def _recent_annotations(self, qs, limit=5):
        from apps.annotations.serializers import AnnotationListSerializer
        return AnnotationListSerializer(qs.order_by('-created_at')[:limit], many=True).data


class AdminStatsView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get(self, request):
        return Response({
            'users_by_role': list(User.objects.values('role').annotate(count=Count('id'))),
            'annotations_by_category': list(
                Annotation.objects.values('category').annotate(count=Count('id')).order_by('-count')[:10]
            ),
            'annotations_by_language': list(
                Annotation.objects.values('language').annotate(count=Count('id'))
            ),
        })
