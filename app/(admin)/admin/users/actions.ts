'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'
import { logActivity } from '@/lib/audit/activity.service'

export async function createUserByAdmin(formData: FormData) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user || user.user_metadata?.role !== 'ADMIN') {
      return { error: 'Unauthorized: Only platform administrators can create accounts.' }
    }

    const role = (formData.get('role') as string)?.trim()
    const fullName = (formData.get('fullName') as string)?.trim()
    const email = (formData.get('email') as string)?.toLowerCase().trim()
    const password = (formData.get('password') as string) || ''
    const phone = (formData.get('phone') as string)?.trim() || null

    if (role !== 'ADMIN' && role !== 'NGO') {
      return { error: 'Invalid role selected. Only ADMIN and NGO accounts can be created here.' }
    }

    if (!fullName || !email || password.length < 6) {
      return { error: 'Name, email, and a password of at least 6 characters are required.' }
    }

    const orgName = (formData.get('orgName') as string)?.trim()
    const city = (formData.get('city') as string)?.trim()
    const address = (formData.get('address') as string)?.trim() || city || 'Address on file'
    const capacityMeals = parseInt((formData.get('capacityMeals') as string) || '200', 10) || 200
    const operatingRadiusKm = parseInt((formData.get('operatingRadiusKm') as string) || '25', 10) || 25

    if (role === 'NGO' && (!orgName || !city)) {
      return { error: 'Organization Name and City are required when creating an NGO account.' }
    }

    const adminClient = createAdminClient()

    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()

    if (existingProfile) {
      return { error: 'A user with this email address already exists.' }
    }

    // 1. Create Supabase Auth user
    const { data: createdAuth, error: createError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role },
      user_metadata: {
        role,
        full_name: fullName,
      },
    })

    if (createError || !createdAuth?.user) {
      return { error: createError?.message || 'Failed to create auth user.' }
    }

    const newUserId = createdAuth.user.id

    // 2. Upsert into profiles table
    const { error: profileError } = await adminClient.from('profiles').upsert({
      id: newUserId,
      email,
      full_name: fullName,
      phone,
      role,
    } as any)

    if (profileError) {
      return { error: profileError.message || 'Failed to create user profile.' }
    }

    // 3. If NGO, create verified organization + membership + verification record
    if (role === 'NGO' && orgName && city) {
      const refCode = `FB-NGO-${Math.floor(100000 + Math.random() * 900000)}`
      const { data: newOrg, error: orgError } = (await adminClient
        .from('organizations')
        .insert({
          name: orgName,
          type: 'NGO',
          address,
          city,
          country: 'India',
          contact_person: fullName,
          phone: phone || 'N/A',
          email,
          location: 'POINT(77.2090 28.6139)',
          capacity_meals: capacityMeals,
          operating_radius_km: operatingRadiusKm,
          verification_status: 'VERIFIED',
          public_id: refCode,
        } as any)
        .select('id')
        .single()) as any

      if (orgError || !newOrg) {
        return { error: orgError?.message || 'User created, but failed to create NGO organization.' }
      }

      await adminClient.from('organization_members').insert({
        organization_id: newOrg.id,
        user_id: newUserId,
        member_role: 'OWNER',
      } as any)

      await adminClient.from('organization_verification').insert({
        organization_id: newOrg.id,
        status: 'VERIFIED',
        reviewer_id: user.id,
        updated_at: new Date().toISOString(),
      } as any)
    }

    await logActivity({
      actor_id: user.id,
      actor_role: 'ADMIN',
      event_type: 'USER_CREATED',
      entity_type: 'profiles',
      entity_id: newUserId,
      description: `Admin created ${role} account for ${fullName} (${email})${orgName ? ` - ${orgName}` : ''}`,
      severity: 'INFO',
    })

    revalidatePath('/admin/users')
    revalidatePath('/admin/organizations')
    revalidatePath('/admin/verifications')

    return {
      success: true,
      created: {
        fullName,
        email,
        password,
        role,
        orgName: orgName || null,
      },
    }
  } catch (err: any) {
    return { error: err?.message || 'Failed to create account.' }
  }
}
