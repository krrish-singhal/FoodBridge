'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

export async function uploadProofRecord(pickupId: string, publicUrl: string) {
  const adminClient = createAdminClient()
  const { error } = await adminClient.from('pickup_proof').insert({
    pickup_id: pickupId,
    proof_url: publicUrl,
    notes: 'Uploaded via Provider Dashboard'
  } as any)

  if (error) throw new Error(error.message)
}

export async function uploadPickupProof(formData: FormData) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return { error: 'Unauthorized. Please sign in again.' }
    }

    const pickupId = formData.get('pickupId') as string | null
    const file = formData.get('file') as File | null

    if (!pickupId || !file || file.size === 0) {
      return { error: 'Please select a valid image file.' }
    }

    const adminClient = createAdminClient()

    // Ensure the 'images' storage bucket exists and is public
    const { error: bucketError } = await adminClient.storage.getBucket('images')
    if (bucketError) {
      const { error: createErr } = await adminClient.storage.createBucket('images', {
        public: true,
      })
      if (createErr && !createErr.message.toLowerCase().includes('already exists')) {
        return { error: createErr.message }
      }
    }

    const safeExt = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '')
    const fileName = `${pickupId}_${Date.now()}.${safeExt}`
    const filePath = `pickup_proofs/${fileName}`
    const fileBuffer = Buffer.from(await file.arrayBuffer())

    const { error: uploadError } = await adminClient.storage
      .from('images')
      .upload(filePath, fileBuffer, {
        contentType: file.type || 'image/jpeg',
        upsert: false,
      })

    if (uploadError) {
      return { error: uploadError.message }
    }

    const { data: { publicUrl } } = adminClient.storage
      .from('images')
      .getPublicUrl(filePath)

    const { error: insertError } = await adminClient.from('pickup_proof').insert({
      pickup_id: pickupId,
      proof_url: publicUrl,
      notes: 'Uploaded via Provider Dashboard',
    } as any)

    if (insertError) {
      return { error: insertError.message }
    }

    revalidatePath('/provider/pickups')
    return { success: true, publicUrl }
  } catch (err: any) {
    return { error: err?.message || 'Failed to upload proof' }
  }
}
