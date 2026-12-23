import { useCallback, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import cinematicMusic from '../assets/audio/music/Cinematic Epic Dramatic Trailer by Infraction [Copyright Free Music] _ Cold Island - Infraction - No Copyright Music.mp3'
import homeMusic from '../assets/audio/music/home-music.mp3'
import lobbyMusic from '../assets/audio/music/medieval-fantasy-ambient.m4a'
import { readSoundSettings } from '../utils/soundSettings'

const DUEL_FLOW_MUSIC_ROUTES = [
  '/local/pvp/deck-confirmed',
  '/local/ai/deck-confirmed',
  '/local/selection',
  '/local/game',
  '/tutorial',
]

const ROUTE_MUSIC: Record<string, string> = {
  '/': homeMusic,
  '/home': homeMusic,
  ...Object.fromEntries(DUEL_FLOW_MUSIC_ROUTES.map((route) => [route, cinematicMusic])),
}

const ROUTE_MUSIC_LEVEL: Record<string, number> = {
  '/': 0.4,
  '/home': 0.4,
  '/local/game': 0.35,
  '/tutorial': 0.35,
}

export function RouteMusic() {
  const { pathname } = useLocation()
  const musicSrc = ROUTE_MUSIC[pathname] ?? lobbyMusic
  const musicLevel = ROUTE_MUSIC_LEVEL[pathname] ?? 1
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const levelRef = useRef(musicLevel)

  const applySettings = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    const settings = readSoundSettings()
    audio.volume = (settings.musicVolume / 100) * levelRef.current
    audio.muted = settings.musicMuted
  }, [])

  useEffect(() => {
    const audio = new Audio(musicSrc)
    audio.loop = true
    audio.preload = 'auto'
    audioRef.current = audio

    const tryPlay = () => {
      if (!audio.paused) return
      void audio.play().then(() => {
        window.removeEventListener('pointerdown', resumeOnInteraction)
        window.removeEventListener('keydown', resumeOnInteraction)
      }).catch(() => {
        // Autoplay blocked until user interaction.
      })
    }

    const resumeOnInteraction = () => {
      applySettings()
      tryPlay()
    }

    applySettings()
    tryPlay()

    window.addEventListener('pointerdown', resumeOnInteraction)
    window.addEventListener('keydown', resumeOnInteraction)
    window.addEventListener('storage', applySettings)

    return () => {
      window.removeEventListener('pointerdown', resumeOnInteraction)
      window.removeEventListener('keydown', resumeOnInteraction)
      window.removeEventListener('storage', applySettings)
      audio.pause()
      audio.src = ''
      audioRef.current = null
    }
  }, [musicSrc, applySettings])

  useEffect(() => {
    levelRef.current = musicLevel
    applySettings()
  }, [pathname, musicLevel, applySettings])

  return null
}
