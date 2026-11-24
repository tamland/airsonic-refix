const barCount = 256
const maxAudioBytes = 32 * 1024 * 1024

export async function loadWaveform(url: string, signal: AbortSignal): Promise<number[]> {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body || Number(response.headers.get('Content-Length')) > maxAudioBytes) {
    await response.body?.cancel()
    return []
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxAudioBytes) {
        await reader.cancel()
        return []
      }
      chunks.push(value)
    }
  } finally {
    reader.releaseLock()
  }

  signal.throwIfAborted()
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const chunk of chunks) {
    bytes.set(chunk, offset)
    offset += chunk.byteLength
  }

  const decoder = new OfflineAudioContext(1, 1, 8000)
  const audio = await decoder.decodeAudioData(bytes.buffer)
  signal.throwIfAborted()

  const meanSquares = Array<number>(barCount).fill(0)
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const samples = audio.getChannelData(channel)
    for (let bar = 0; bar < barCount; bar++) {
      const start = Math.floor(bar * samples.length / barCount)
      const end = Math.floor((bar + 1) * samples.length / barCount)
      if (start === end) continue

      let sumSquares = 0
      for (let index = start; index < end; index++) {
        sumSquares += samples[index] ** 2
      }
      meanSquares[bar] += sumSquares / (end - start)
    }
  }

  const loudest = Math.max(...meanSquares) || 1
  return meanSquares.map(level => {
    const relativeRms = Math.sqrt(level / loudest)
    return Math.max(0.05, relativeRms ** 1.5)
  })
}
