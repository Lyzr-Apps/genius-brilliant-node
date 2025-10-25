'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { Moon, Sun, Copy, Share2, Loader2 } from 'lucide-react'
import parseLLMJson from '@/utils/jsonParser'

interface PoemResponse {
  poem: string
  title: string
  style: string
  mood: string
  line_count: number
  metadata: {
    topic: string
    generation_time: string
    confidence: number
  }
}

interface CopyStatus {
  visible: boolean
  position: { x: number; y: number }
}

export default function HomePage() {
  const [darkMode, setDarkMode] = useState(true)
  const [topic, setTopic] = useState('')
  const [style, setStyle] = useState('')
  const [length, setLength] = useState('')
  const [poem, setPoem] = useState<PoemResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [copyStatus, setCopyStatus] = useState<CopyStatus>({ visible: false, position: { x: 0, y: 0 } })
  const [error, setError] = useState('')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  async function generatePoem(e: React.FormEvent) {
    e.preventDefault()
    if (!topic.trim()) return

    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Generate a poem with the following preferences: topic: ${topic}${style ? `, style: ${style}` : ''}${length ? `, length: ${length}` : ''}`,
          agent_id: '68fca54abe2defc486f453f4',
          user_id: 'user_' + Math.random().toString(36).substr(2, 9),
          session_id: 'session_' + Math.random().toString(36).substr(2, 9)
        })
      })

      const result = await response.json()

      if (result.success && result.response) {
        const poemData = parseLLMJson(result.response, null)

        if (poemData && typeof poemData === 'object') {
          const validPoem: PoemResponse = {
            poem: poemData.poem || '',
            title: poemData.title || 'Untitled',
            style: poemData.style || style || 'Free Verse',
            mood: poemData.mood || topic,
            line_count: poemData.line_count || 0,
            metadata: {
              topic: poemData.metadata?.topic || topic,
              generation_time: poemData.metadata?.generation_time || new Date().toISOString(),
              confidence: poemData.metadata?.confidence ?? 0.85
            }
          }
          setPoem(validPoem)
        } else {
          setError('Failed to parse poem response')
        }
      } else {
        setError('Failed to generate poem. Please try again.')
      }
    } catch (err) {
      setError('Error connecting to the agent. Please try again.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  function handleCopy(e: React.MouseEvent<HTMLButtonElement>) {
    if (!poem) return

    const text = `${poem.title}\n\n${poem.poem}\n\n— Generated Poem`
    navigator.clipboard.writeText(text)

    const rect = e.currentTarget.getBoundingClientRect()
    setCopyStatus({
      visible: true,
      position: { x: rect.left, y: rect.top }
    })

    setTimeout(() => {
      setCopyStatus({ visible: false, position: { x: 0, y: 0 } })
    }, 2000)
  }

  function handleShare() {
    if (!poem) return

    const text = `${poem.title}\n\n${poem.poem}`
    if (navigator.share) {
      navigator.share({
        title: poem.title,
        text: text
      })
    } else {
      // Fallback: copy to clipboard
      navigator.clipboard.writeText(text)
      setCopyStatus({
        visible: true,
        position: { x: window.innerWidth - 100, y: 100 }
      })
      setTimeout(() => {
        setCopyStatus({ visible: false, position: { x: 0, y: 0 } })
      }, 2000)
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      darkMode
        ? 'bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950'
        : 'bg-gradient-to-br from-gray-50 via-white to-gray-50'
    }`}>
      {/* Header with theme toggle */}
      <div className="fixed top-0 right-0 p-6 flex items-center gap-4">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className={`p-2 rounded-lg transition-all duration-300 ${
            darkMode
              ? 'bg-gray-800 text-yellow-400 hover:bg-gray-700'
              : 'bg-gray-200 text-gray-800 hover:bg-gray-300'
          }`}
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      {/* Main content */}
      <div className="min-h-screen flex flex-col items-center justify-center p-4 pt-20">
        <div className="w-full max-w-2xl space-y-8">
          {/* Title */}
          <div className="text-center space-y-2 mb-8">
            <h1 className={`text-5xl font-light tracking-tight transition-colors duration-300 ${
              darkMode ? 'text-white' : 'text-gray-900'
            }`}>
              Poem Generator
            </h1>
            <p className={`text-lg transition-colors duration-300 ${
              darkMode ? 'text-gray-400' : 'text-gray-600'
            }`}>
              Create beautiful poems with AI
            </p>
          </div>

          {/* Input section */}
          <Card className={`p-6 transition-all duration-300 ${
            darkMode
              ? 'bg-gray-800 border-gray-700'
              : 'bg-white border-gray-200'
          }`}>
            <form onSubmit={generatePoem} className="space-y-4">
              {/* Topic input */}
              <div>
                <label className={`text-sm font-medium block mb-2 transition-colors duration-300 ${
                  darkMode ? 'text-gray-300' : 'text-gray-700'
                }`}>
                  Topic or Mood
                </label>
                <Input
                  type="text"
                  placeholder="Enter a topic or mood..."
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className={`transition-all duration-300 ${
                    darkMode
                      ? 'bg-gray-700 border-gray-600 text-white placeholder:text-gray-500'
                      : 'bg-gray-50 border-gray-300 text-gray-900 placeholder:text-gray-500'
                  }`}
                />
              </div>

              {/* Style and Length selects */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={`text-sm font-medium block mb-2 transition-colors duration-300 ${
                    darkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Style (Optional)
                  </label>
                  <Select value={style} onValueChange={setStyle}>
                    <SelectTrigger className={`transition-all duration-300 ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-gray-50 border-gray-300 text-gray-900'
                    }`}>
                      <SelectValue placeholder="Select style" />
                    </SelectTrigger>
                    <SelectContent className={darkMode ? 'bg-gray-700 border-gray-600' : ''}>
                      <SelectItem value="haiku">Haiku</SelectItem>
                      <SelectItem value="free_verse">Free Verse</SelectItem>
                      <SelectItem value="sonnet">Sonnet</SelectItem>
                      <SelectItem value="limerick">Limerick</SelectItem>
                      <SelectItem value="acrostic">Acrostic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className={`text-sm font-medium block mb-2 transition-colors duration-300 ${
                    darkMode ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    Length (Optional)
                  </label>
                  <Select value={length} onValueChange={setLength}>
                    <SelectTrigger className={`transition-all duration-300 ${
                      darkMode
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-gray-50 border-gray-300 text-gray-900'
                    }`}>
                      <SelectValue placeholder="Select length" />
                    </SelectTrigger>
                    <SelectContent className={darkMode ? 'bg-gray-700 border-gray-600' : ''}>
                      <SelectItem value="short">Short</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="long">Long</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Generate button */}
              {topic.trim() && (
                <Button
                  type="submit"
                  disabled={loading}
                  className={`w-full transition-all duration-300 ${
                    darkMode
                      ? 'bg-white text-gray-900 hover:bg-gray-100'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    'Generate Poem'
                  )}
                </Button>
              )}
            </form>
          </Card>

          {/* Error message */}
          {error && (
            <div className={`p-4 rounded-lg transition-all duration-300 ${
              darkMode
                ? 'bg-red-900 border border-red-700 text-red-100'
                : 'bg-red-50 border border-red-200 text-red-800'
            }`}>
              {error}
            </div>
          )}

          {/* Poem display */}
          {poem && (
            <div className="space-y-4 animate-in fade-in duration-500">
              <Card className={`p-8 transition-all duration-300 ${
                darkMode
                  ? 'bg-gray-800 border-gray-700'
                  : 'bg-white border-gray-200'
              }`}>
                {/* Title and metadata */}
                <div className="mb-6 pb-6 border-b" style={{
                  borderColor: darkMode ? '#374151' : '#e5e7eb'
                }}>
                  <h2 className={`text-3xl font-light mb-2 transition-colors duration-300 ${
                    darkMode ? 'text-white' : 'text-gray-900'
                  }`}>
                    {poem.title}
                  </h2>
                  <div className="flex flex-wrap gap-3 text-sm">
                    <span className={`px-3 py-1 rounded-full transition-colors duration-300 ${
                      darkMode
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {poem.style}
                    </span>
                    <span className={`px-3 py-1 rounded-full transition-colors duration-300 ${
                      darkMode
                        ? 'bg-gray-700 text-gray-300'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {poem.line_count} lines
                    </span>
                  </div>
                </div>

                {/* Poem content */}
                <div className={`whitespace-pre-line text-lg leading-relaxed transition-colors duration-300 ${
                  darkMode ? 'text-gray-100' : 'text-gray-800'
                }`}>
                  {poem.poem}
                </div>
              </Card>

              {/* Action buttons */}
              <div className="flex justify-center gap-3">
                <Button
                  onClick={handleCopy}
                  variant="outline"
                  className={`transition-all duration-300 ${
                    darkMode
                      ? 'border-gray-600 text-gray-300 hover:bg-gray-800'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Copy size={18} className="mr-2" />
                  Copy
                </Button>
                <Button
                  onClick={handleShare}
                  variant="outline"
                  className={`transition-all duration-300 ${
                    darkMode
                      ? 'border-gray-600 text-gray-300 hover:bg-gray-800'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Share2 size={18} className="mr-2" />
                  Share
                </Button>
              </div>

              {/* Copy feedback */}
              {copyStatus.visible && (
                <div className={`text-center text-sm transition-all duration-300 ${
                  darkMode ? 'text-green-400' : 'text-green-600'
                }`}>
                  Copied to clipboard!
                </div>
              )}
            </div>
          )}

          {/* Empty state hint */}
          {!poem && !loading && (
            <div className={`text-center text-sm transition-colors duration-300 ${
              darkMode ? 'text-gray-500' : 'text-gray-500'
            }`}>
              Enter a topic above to generate your poem
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
