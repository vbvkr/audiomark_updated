"""
Tests for the questionnaire feature.

Run with:
    cd backend
    python manage.py test apps.questionnaires
"""
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from apps.users.models import User
from apps.audio.models import AudioFile
from .models import (
    Questionnaire,
    Question,
    QuestionOption,
    AudioQuestionnaire,
    QuestionnaireResponse,
    QuestionnaireAnswer,
)


def make_user(email, role='annotator'):
    return User.objects.create_user(
        username=email.split('@')[0],
        email=email,
        password='testpass123',
        role=role,
    )


def make_audio(user, title='Test Audio'):
    return AudioFile.objects.create(
        title=title,
        audio_file='audio/test.wav',
        uploaded_by=user,
    )


def make_questionnaire(name='Test Q'):
    q = Questionnaire.objects.create(name=name, is_active=True)

    q1 = Question.objects.create(
        questionnaire=q,
        question_id='ques_1',
        question_text='What type of audio is this?',
        order=1,
        required=True,
    )
    QuestionOption.objects.create(question=q1, value='folk', label='Folk', order=1)
    QuestionOption.objects.create(question=q1, value='classical', label='Classical', order=2)
    QuestionOption.objects.create(
        question=q1, value='other', label='Other', order=3,
        tag_allowed=True, tag_required=True
    )

    q2 = Question.objects.create(
        questionnaire=q,
        question_id='ques_2',
        question_text='What is the primary language?',
        order=2,
        required=True,
    )
    QuestionOption.objects.create(question=q2, value='hindi', label='Hindi', order=1)
    QuestionOption.objects.create(question=q2, value='bengali', label='Bengali', order=2)
    QuestionOption.objects.create(
        question=q2, value='other', label='Other', order=3,
        tag_allowed=True, tag_required=False
    )

    return q


class AudioListViewTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user('annotator@example.com')
        self.audio = make_audio(self.user)
        self.client.force_authenticate(user=self.user)

    def test_returns_user_audio(self):
        response = self.client.get('/api/questionnaires/audios/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], self.audio.id)

    def test_unauthenticated_blocked(self):
        self.client.logout()
        response = self.client.get('/api/questionnaires/audios/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_search_filter(self):
        make_audio(self.user, title='Other Audio')
        response = self.client.get('/api/questionnaires/audios/?search=Test')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        titles = [a['title'] for a in response.data]
        self.assertIn('Test Audio', titles)
        self.assertNotIn('Other Audio', titles)


class AudioQuestionnaireDetailTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user('user@example.com')
        self.audio = make_audio(self.user)
        self.questionnaire = make_questionnaire()
        self.link = AudioQuestionnaire.objects.create(
            audio=self.audio,
            questionnaire=self.questionnaire,
            is_active=True,
        )
        self.client.force_authenticate(user=self.user)

    def test_returns_questionnaire(self):
        response = self.client.get(f'/api/questionnaires/audio/{self.audio.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('questionnaire', response.data)
        self.assertIn('questions', response.data)
        self.assertEqual(len(response.data['questions']), 2)

    def test_invalid_audio(self):
        response = self.client.get('/api/questionnaires/audio/99999/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_audio_without_questionnaire(self):
        audio2 = make_audio(self.user, 'No Q Audio')
        response = self.client.get(f'/api/questionnaires/audio/{audio2.id}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class SubmitQuestionnaireTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user('submitter@example.com')
        self.audio = make_audio(self.user)
        self.questionnaire = make_questionnaire()
        AudioQuestionnaire.objects.create(
            audio=self.audio,
            questionnaire=self.questionnaire,
            is_active=True,
        )
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/questionnaires/audio/{self.audio.id}/submit/'

    def _valid_payload(self, tag1='', tag2=''):
        return {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'folk', 'tag': tag1},
                {'question_id': 'ques_2', 'selected_option': 'hindi', 'tag': tag2},
            ]
        }

    def test_valid_submission(self):
        response = self.client.post(self.url, self._valid_payload(), format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data['success'])
        self.assertEqual(QuestionnaireResponse.objects.count(), 1)
        self.assertEqual(QuestionnaireAnswer.objects.count(), 2)

    def test_prevents_duplicate_submission(self):
        self.client.post(self.url, self._valid_payload(), format='json')
        response = self.client.post(self.url, self._valid_payload(), format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('already submitted', response.data['error'])

    def test_missing_required_question(self):
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'folk'},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('ques_2', response.data.get('errors', {}))

    def test_invalid_option(self):
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'nonexistent'},
                {'question_id': 'ques_2', 'selected_option': 'hindi'},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('ques_1', response.data.get('errors', {}))

    def test_required_tag_missing(self):
        """When 'other' is selected for ques_1, tag is required."""
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'other', 'tag': ''},
                {'question_id': 'ques_2', 'selected_option': 'hindi'},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('ques_1', response.data.get('errors', {}))
        self.assertIn('tag is required', response.data['errors']['ques_1'])

    def test_required_tag_provided(self):
        """When 'other' is selected and tag provided, submission succeeds."""
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'other', 'tag': 'Regional folk'},
                {'question_id': 'ques_2', 'selected_option': 'hindi'},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        answer = QuestionnaireAnswer.objects.get(
            response__user=self.user,
            question__question_id='ques_1'
        )
        self.assertEqual(answer.tag, 'Regional folk')

    def test_optional_tag_ques_2_other(self):
        """ques_2 'other' has tag_allowed but not tag_required — tag is optional."""
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'folk'},
                {'question_id': 'ques_2', 'selected_option': 'other', 'tag': ''},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_tag_cleared_when_not_allowed(self):
        """Even if frontend sends a tag for an option with tag_allowed=False, backend clears it."""
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'folk', 'tag': 'should be cleared'},
                {'question_id': 'ques_2', 'selected_option': 'hindi'},
            ]
        }
        response = self.client.post(self.url, payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        answer = QuestionnaireAnswer.objects.get(
            response__user=self.user,
            question__question_id='ques_1'
        )
        self.assertEqual(answer.tag, '')

    def test_unauthenticated_blocked(self):
        self.client.logout()
        response = self.client.post(self.url, self._valid_payload(), format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_audio(self):
        response = self.client.post(
            '/api/questionnaires/audio/99999/submit/',
            self._valid_payload(),
            format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class ResponseListTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = make_user('resp@example.com')
        self.admin = make_user('admin@example.com', role='admin')
        self.audio = make_audio(self.user)
        self.questionnaire = make_questionnaire()
        AudioQuestionnaire.objects.create(
            audio=self.audio, questionnaire=self.questionnaire, is_active=True
        )

    def _submit(self, user):
        client = APIClient()
        client.force_authenticate(user=user)
        payload = {
            'answers': [
                {'question_id': 'ques_1', 'selected_option': 'folk'},
                {'question_id': 'ques_2', 'selected_option': 'hindi'},
            ]
        }
        client.post(f'/api/questionnaires/audio/{self.audio.id}/submit/', payload, format='json')

    def test_user_sees_only_own_responses(self):
        self._submit(self.user)
        other_user = make_user('other@example.com')
        audio2 = make_audio(other_user, 'Other')
        AudioQuestionnaire.objects.create(
            audio=audio2, questionnaire=self.questionnaire, is_active=True
        )
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/questionnaires/responses/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        for r in response.data:
            self.assertEqual(r['user'], self.user.id)

    def test_admin_sees_all_responses(self):
        self._submit(self.user)
        self.client.force_authenticate(user=self.admin)
        response = self.client.get('/api/questionnaires/responses/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
