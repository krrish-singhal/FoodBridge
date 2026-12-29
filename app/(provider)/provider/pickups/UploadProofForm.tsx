'use client'

import { useState } from 'react'
import { Loader2, Upload, FileImage } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { uploadPickupProof } from '@/app/actions/pickups'
import { toast } from 'sonner'

export function UploadProofForm({ pickupId }: { pickupId: string }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploaded, setUploaded] = useState(false)
  const router = useRouter()

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setLoading(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('pickupId', pickupId)
      formData.append('file', file)

      const res = await uploadPickupProof(formData)
      if (res?.error) {
        setError(res.error)
        toast.error(res.error)
        return
      }

      setUploaded(true)
      toast.success('Pickup proof uploaded successfully!')
      router.refresh()
    } catch (err: any) {
      const msg = err?.message || 'Failed to upload proof'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  if (uploaded) {
    return <span className="text-xs text-green-600 flex items-center mt-2"><FileImage className="w-3 h-3 mr-1"/> Proof Uploaded</span>
  }

  return (
    <div className="mt-2 relative">
      <label className="flex items-center space-x-2 text-xs font-medium text-blue-600 hover:text-blue-500 cursor-pointer">
        {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
        <span>Upload Pickup Proof (Photo)</span>
        <input 
          type="file" 
          accept="image/*" 
          onChange={handleFileChange} 
          className="hidden" 
          disabled={loading}
        />
      </label>
      {error && <span className="text-xs text-red-500 block mt-1">{error}</span>}
    </div>
  )
}
