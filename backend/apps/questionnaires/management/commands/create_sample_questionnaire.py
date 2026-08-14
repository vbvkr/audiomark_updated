"""
Management command to create a sample questionnaire for development/testing.

Usage:
    python manage.py create_sample_questionnaire
    python manage.py create_sample_questionnaire --audio-id 1
"""
from django.core.management.base import BaseCommand
from apps.questionnaires.models import (
    Questionnaire, Question, QuestionOption, AudioQuestionnaire
)
from apps.audio.models import AudioFile


SAMPLE_QUESTIONS = [
    {
        'question_id': 'ques_1',
        'question_text': 'What type of audio is this?',
        'order': 1,
        'required': True,
        'options': [
            {'value': 'folk', 'label': 'Folk', 'order': 1, 'tag_allowed': False, 'tag_required': False},
            {'value': 'classical', 'label': 'Classical', 'order': 2, 'tag_allowed': False, 'tag_required': False},
            {'value': 'devotional', 'label': 'Devotional', 'order': 3, 'tag_allowed': False, 'tag_required': False},
            {'value': 'other', 'label': 'Other', 'order': 4, 'tag_allowed': True, 'tag_required': True},
        ]
    },
    {
        'question_id': 'ques_2',
        'question_text': 'What is the primary language?',
        'order': 2,
        'required': True,
        'options': [
            {'value': 'hindi', 'label': 'Hindi', 'order': 1, 'tag_allowed': False, 'tag_required': False},
            {'value': 'bengali', 'label': 'Bengali', 'order': 2, 'tag_allowed': False, 'tag_required': False},
            {'value': 'english', 'label': 'English', 'order': 3, 'tag_allowed': False, 'tag_required': False},
            {'value': 'other', 'label': 'Other', 'order': 4, 'tag_allowed': True, 'tag_required': False},
        ]
    },
    {
        'question_id': 'ques_3',
        'question_text': 'What is the audio quality?',
        'order': 3,
        'required': True,
        'options': [
            {'value': 'excellent', 'label': 'Excellent', 'order': 1, 'tag_allowed': False, 'tag_required': False},
            {'value': 'good', 'label': 'Good', 'order': 2, 'tag_allowed': False, 'tag_required': False},
            {'value': 'fair', 'label': 'Fair', 'order': 3, 'tag_allowed': False, 'tag_required': False},
            {'value': 'poor', 'label': 'Poor', 'order': 4, 'tag_allowed': True, 'tag_required': False},
        ]
    },
]


class Command(BaseCommand):
    help = 'Create a sample questionnaire for development and testing.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--audio-id',
            type=int,
            default=None,
            help='Link the questionnaire to this audio ID (optional)',
        )

    def handle(self, *args, **options):
        # Create or update the questionnaire
        questionnaire, created = Questionnaire.objects.get_or_create(
            name='Audio Characteristics Survey',
            defaults={
                'description': 'A sample questionnaire for characterising audio files.',
                'version': 1,
                'is_active': True,
            }
        )

        if created:
            self.stdout.write(self.style.SUCCESS(f'Created questionnaire: {questionnaire.name}'))
        else:
            self.stdout.write(f'Questionnaire already exists: {questionnaire.name}')

        # Create questions and options
        for q_data in SAMPLE_QUESTIONS:
            question, q_created = Question.objects.get_or_create(
                questionnaire=questionnaire,
                question_id=q_data['question_id'],
                defaults={
                    'question_text': q_data['question_text'],
                    'question_type': 'mcq',
                    'order': q_data['order'],
                    'required': q_data['required'],
                }
            )

            if q_created:
                self.stdout.write(f'  Created question: {question.question_id}')

            for opt_data in q_data['options']:
                opt, opt_created = QuestionOption.objects.get_or_create(
                    question=question,
                    value=opt_data['value'],
                    defaults={
                        'label': opt_data['label'],
                        'order': opt_data['order'],
                        'tag_allowed': opt_data['tag_allowed'],
                        'tag_required': opt_data['tag_required'],
                    }
                )
                if opt_created:
                    self.stdout.write(f'    Created option: {opt.value}')

        # Link to audio if requested
        audio_id = options.get('audio_id')
        if audio_id:
            try:
                audio = AudioFile.objects.get(pk=audio_id)
                link, link_created = AudioQuestionnaire.objects.get_or_create(
                    audio=audio,
                    questionnaire=questionnaire,
                    defaults={'is_active': True}
                )
                if link_created:
                    self.stdout.write(self.style.SUCCESS(
                        f'Linked questionnaire to audio: {audio.title}'
                    ))
                else:
                    self.stdout.write(f'Link already exists for audio: {audio.title}')
            except AudioFile.DoesNotExist:
                self.stdout.write(self.style.WARNING(f'Audio ID {audio_id} not found.'))
        else:
            # Link to all available audio files that don't already have a link
            all_audio = AudioFile.objects.all()
            linked = 0
            for audio in all_audio:
                link, link_created = AudioQuestionnaire.objects.get_or_create(
                    audio=audio,
                    questionnaire=questionnaire,
                    defaults={'is_active': True}
                )
                if link_created:
                    linked += 1

            if linked:
                self.stdout.write(self.style.SUCCESS(
                    f'Linked questionnaire to {linked} audio file(s).'
                ))

        self.stdout.write(self.style.SUCCESS('Sample questionnaire setup complete!'))
