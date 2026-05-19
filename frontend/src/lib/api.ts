import axios from 'axios'
import type { AnalyseResult } from '../types'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 60000,
})

export async function analyzeClam(claim: string): Promise<AnalyseResult> {
  const { data } = await api.post<AnalyseResult>('/analyze', { claim })
  return data
}

export async function extractOCR(file: File): Promise<{ extracted_text: string }> {
  const form = new FormData()
  form.append('file', file)
  const { data } = await api.post('/ocr', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function checkHealth(): Promise<{ status: string }> {
  const { data } = await api.get('/health')
  return data
}
