import { useEffect, useState, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { annotationsAPI, audioAPI } from '../services/api'
import AudioPlayer from '../components/audio/AudioPlayer'
import toast from 'react-hot-toast'

const CATEGORIES = [
  'Acoustic Scene',
  'Music Genre',
  'Speech Content',
  'Emotion',
  'Sound Event',
  'Language ID',
  'Speaker Characteristics',
  'Other'
]

const MODALITIES = ['speech', 'music', 'sound', 'mixed']

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'zh', label: 'Mandarin' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'ar', label: 'Arabic' },
  { value: 'other', label: 'Other' }
]

const defaultForm = {
  audio: '',
  question: '',
  choice_a: '',
  choice_b: '',
  choice_c: '',
  choice_d: '',
  correct_answer: 'A',
  reasoning_chain: '',
  cue: '',
  category: '',
  sub_category: '',
  modality: 'speech',
  language: 'en',
  status: 'draft'
}

function Field({
  label,
  value,
  placeholder,
  onChange
}) {

  return (
    <div className="field-group">

      <label className="label">
        {label}
      </label>

      <input
        className="input"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />

    </div>
  )
}

function TextArea({
  label,
  value,
  rows,
  placeholder,
  onChange
}) {

  return (
    <div className="field-group">

      <label className="label">
        {label}
      </label>

      <textarea
        rows={rows}
        className="input resize-none"
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />

    </div>
  )
}

export default function AnnotationCreatePage() {

  const [form, setForm] = useState(defaultForm)

  const [audioList, setAudioList] = useState([])

  const [selectedAudio, setSelectedAudio] = useState(null)

  const [saving, setSaving] = useState(false)

  const [lastSaved, setLastSaved] = useState(null)

  const [suggestedQuestions, setSuggestedQuestions] = useState([])

  const [loadingSuggestions, setLoadingSuggestions] = useState(false)

  const navigate = useNavigate()

  const [searchParams] = useSearchParams()

  const autoSaveRef = useRef(null)

  const set = (key, value) => {

    setForm(prev => ({
      ...prev,
      [key]: value
    }))
  }

  useEffect(() => {

    const loadAudio = async () => {

      try {

        const { data } = await audioAPI.list()

        const list = data.results || data

        setAudioList(list)

        const audioId = searchParams.get('audio')

        if (audioId) {

          const found = list.find(
            a => String(a.id) === audioId
          )

          if (found) {

            setSelectedAudio(found)

            setForm(prev => ({
              ...prev,
              audio: found.id
            }))

            fetchSuggestions(
              found.title,
              form.modality
            )
          }
        }

      } catch (error) {

        console.error(error)
      }
    }

    loadAudio()

  }, [])

  useEffect(() => {

    autoSaveRef.current = setInterval(() => {

      if (
        form.question &&
        form.audio &&
        form.status === 'draft'
      ) {

        handleSave('draft', true)
      }

    }, 30000)

    return () =>
      clearInterval(autoSaveRef.current)

  }, [form])

  const fetchSuggestions = async (audioName, modality) => {
    try {
      setLoadingSuggestions(true);

      const { data } = await annotationsAPI.suggestQuestions({
        filename: audioName,
        modality,
      });

      if (data.success) {
        setSuggestedQuestions(data.suggestions || []);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load suggestions');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleAudioChange = async (e) => {

    const id = e.target.value

    set('audio', id)

    const audio = audioList.find(
      a => String(a.id) === id
    ) || null

    setSelectedAudio(audio)

    if (audio) {

      fetchSuggestions(
        audio.title,
        form.modality
      )
    }
  }

  const handleSave = async (
    status = 'draft',
    silent = false
  ) => {

    try {

      setSaving(true)

      await annotationsAPI.create({
        ...form,
        status
      })

      setLastSaved(new Date())

      if (!silent) {

        toast.success(
          status === 'submitted'
            ? 'Annotation submitted!'
            : 'Draft saved!'
        )

        navigate('/annotations')
      }

    } catch (error) {

      console.error(error)

      if (!silent) {
        toast.error('Failed to save')
      }

    } finally {

      setSaving(false)
    }
  }

  return (

    <div className="fade-in">

      <div className="flex items-center justify-between mb-6">

        <div>

          <h2 className="text-xl font-semibold text-white">
            New Annotation
          </h2>

          <p className="text-gray-400 text-sm mt-1">

            {lastSaved
              ? `Autosaved at ${lastSaved.toLocaleTimeString()}`
              : 'Fill all fields and save'}

          </p>

        </div>

      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        <div className="space-y-5">

          <div className="card p-5 space-y-4">

            <h3 className="text-sm font-semibold text-gray-300">
              Audio File
            </h3>

            <select
              className="select"
              value={form.audio}
              onChange={handleAudioChange}
            >

              <option value="">
                Select Audio
              </option>

              {audioList.map(a => (

                <option
                  key={a.id}
                  value={a.id}
                >
                  {a.title}
                </option>

              ))}

            </select>

            {selectedAudio && (

              <AudioPlayer
                url={selectedAudio.file_url}
                title={selectedAudio.title}
              />

            )}

          </div>

          <div className="card p-5 space-y-4">

            <TextArea
              label="Question"
              rows={3}
              placeholder="Type question..."
              value={form.question}
              onChange={(e) =>
                set('question', e.target.value)
              }
            />

            {loadingSuggestions && (

              <div className="text-sm text-gray-400">
                Generating AI suggestions...
              </div>

            )}

            {suggestedQuestions.length > 0 && (

              <div className="space-y-2">

                <h3 className="text-sm font-semibold text-violet-400">
                  AI Suggested Questions
                </h3>

                {suggestedQuestions.map((q, index) => (

                  <button
                    key={index}
                    type="button"
                    onClick={() =>
                      set('question', q)
                    }
                    className="w-full text-left p-3 rounded-lg bg-surface-700 hover:bg-surface-600 border border-surface-500 text-gray-300 transition-all"
                  >
                    {q}
                  </button>

                ))}

              </div>

            )}

          </div>

          <div className="card p-5 space-y-4">

            <h3 className="text-sm font-semibold text-gray-300">
              Multiple Choice Options
            </h3>

            <Field
              label="Choice A"
              placeholder="Option A"
              value={form.choice_a}
              onChange={(e) =>
                set('choice_a', e.target.value)
              }
            />

            <Field
              label="Choice B"
              placeholder="Option B"
              value={form.choice_b}
              onChange={(e) =>
                set('choice_b', e.target.value)
              }
            />

            <Field
              label="Choice C"
              placeholder="Option C"
              value={form.choice_c}
              onChange={(e) =>
                set('choice_c', e.target.value)
              }
            />

            <Field
              label="Choice D"
              placeholder="Option D"
              value={form.choice_d}
              onChange={(e) =>
                set('choice_d', e.target.value)
              }
            />

            <div className="field-group">

              <label className="label">
                Correct Answer
              </label>

              <select
                className="select"
                value={form.correct_answer}
                onChange={(e) =>
                  set(
                    'correct_answer',
                    e.target.value
                  )
                }
              >

                <option value="A">
                  Choice A
                </option>

                <option value="B">
                  Choice B
                </option>

                <option value="C">
                  Choice C
                </option>

                <option value="D">
                  Choice D
                </option>

              </select>

            </div>

          </div>

        </div>

        <div className="space-y-5">

          <div className="card p-5 space-y-4">

            <TextArea
              label="Reasoning Chain"
              rows={5}
              placeholder="Explain reasoning..."
              value={form.reasoning_chain}
              onChange={(e) =>
                set(
                  'reasoning_chain',
                  e.target.value
                )
              }
            />

            <TextArea
              label="Cue"
              rows={3}
              placeholder="Important audio cues..."
              value={form.cue}
              onChange={(e) =>
                set('cue', e.target.value)
              }
            />

          </div>

          <div className="card p-5 space-y-4">

            <div className="grid grid-cols-2 gap-4">

              <div>

                <label className="label">
                  Category
                </label>

                <select
                  className="select"
                  value={form.category}
                  onChange={(e) =>
                    set(
                      'category',
                      e.target.value
                    )
                  }
                >

                  <option value="">
                    Select Category
                  </option>

                  {CATEGORIES.map(c => (

                    <option
                      key={c}
                      value={c}
                    >
                      {c}
                    </option>

                  ))}

                </select>

              </div>

              <div>

                <label className="label">
                  Modality
                </label>

                <select
                  className="select"
                  value={form.modality}
                  onChange={(e) =>
                    set(
                      'modality',
                      e.target.value
                    )
                  }
                >

                  {MODALITIES.map(m => (

                    <option
                      key={m}
                      value={m}
                    >
                      {m}
                    </option>

                  ))}

                </select>

              </div>

            </div>

            <div>

              <label className="label">
                Language
              </label>

              <select
                className="select"
                value={form.language}
                onChange={(e) =>
                  set(
                    'language',
                    e.target.value
                  )
                }
              >

                {LANGUAGES.map(l => (

                  <option
                    key={l.value}
                    value={l.value}
                  >
                    {l.label}
                  </option>

                ))}

              </select>

            </div>

          </div>

          <div className="flex gap-4">

            <button
              onClick={() =>
                handleSave('draft')
              }
              disabled={saving}
              className="btn-secondary"
            >
              Save Draft
            </button>

            <button
              onClick={() =>
                handleSave('submitted')
              }
              disabled={saving}
              className="btn-primary"
            >
              Submit
            </button>

          </div>

        </div>

      </div>

    </div>
  )
}