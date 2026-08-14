from rest_framework import serializers
from .models import AudioFile


class AudioFileSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.CharField(source='uploaded_by.get_full_name', read_only=True)
    file_url = serializers.SerializerMethodField()
    annotation_count = serializers.IntegerField(read_only=True)
    file_size_mb = serializers.SerializerMethodField()

    class Meta:
        model = AudioFile
        fields = [
            'id', 'title', 'audio_file', 'file_url', 'description',
            'uploaded_by', 'uploaded_by_name', 'duration', 'file_size',
            'file_size_mb', 'file_format', 'sample_rate', 'is_processed',
            'annotation_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'uploaded_by', 'duration', 'file_size',
                            'file_format', 'sample_rate', 'is_processed', 'created_at', 'updated_at']

    def get_file_url(self, obj):
        request = self.context.get('request')
        if obj.audio_file and request:
            return request.build_absolute_uri(obj.audio_file.url)
        return obj.file_url

    def get_file_size_mb(self, obj):
        if obj.file_size:
            return round(obj.file_size / (1024 * 1024), 2)
        return None


class AudioFileCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = AudioFile
        fields = ['title', 'audio_file', 'description']

    def validate_audio_file(self, value):
        allowed_types = ['audio/mpeg', 'audio/wav', 'audio/mp3', 'audio/x-wav']
        if hasattr(value, 'content_type') and value.content_type not in allowed_types:
            # Also check by extension
            name = value.name.lower()
            if not (name.endswith('.mp3') or name.endswith('.wav')):
                raise serializers.ValidationError('Only .mp3 and .wav files are allowed.')
        max_size = 100 * 1024 * 1024  # 100MB
        if value.size > max_size:
            raise serializers.ValidationError('File size must be under 100MB.')
        return value

    def create(self, validated_data):
        audio_file = validated_data.get('audio_file')
        # Extract metadata
        instance = AudioFile(**validated_data)
        instance.file_size = audio_file.size
        name = audio_file.name.lower()
        if name.endswith('.mp3'):
            instance.file_format = 'mp3'
        elif name.endswith('.wav'):
            instance.file_format = 'wav'
        try:
            from mutagen import File as MutagenFile
            mf = MutagenFile(audio_file)
            if mf and mf.info:
                instance.duration = mf.info.length
                if hasattr(mf.info, 'sample_rate'):
                    instance.sample_rate = mf.info.sample_rate
            audio_file.seek(0)
        except Exception:
            pass
        instance.save()
        return instance
