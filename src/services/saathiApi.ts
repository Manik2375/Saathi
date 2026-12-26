// BACKEND URL — change based on where you're running:
// Android emulator  → 'http://10.0.2.2:3000'
// iOS simulator     → 'http://localhost:3000'
// Physical device   → 'http://YOUR_COMPUTER_LOCAL_IP:3000'  e.g. http://192.168.1.5:3000
const BACKEND_URL = 'http://10.0.2.2:3000'

export async function sendVoiceToBackend(audioUri: string): Promise<{ transcript: string; answer: string }> {
  const formData = new FormData()
  formData.append('audio', {
    uri: audioUri,
    name: 'audio.m4a',
    type: 'audio/m4a',
  } as unknown as Blob)

  const response = await fetch(`${BACKEND_URL}/api/voice`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({})) as { error?: string }
    throw new Error(err.error ?? `Backend error ${response.status}`)
  }

  return response.json() as Promise<{ transcript: string; answer: string }>
}
