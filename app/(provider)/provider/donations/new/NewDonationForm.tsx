'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Info, ShieldAlert, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createDonation } from './actions'
import { LocationPicker } from './LocationPicker'

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function NewDonationForm({
  categories,
}: {
  categories: Array<{ id: string; name: string }>
}) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [preparedDefault, setPreparedDefault] = useState('')
  const [consumeDefault, setConsumeDefault] = useState('')
  const [tzOffset, setTzOffset] = useState('0')

  useEffect(() => {
    const now = new Date()
    const fourHoursLater = new Date(now.getTime() + 4 * 60 * 60 * 1000)
    setPreparedDefault(toLocalDateTimeInput(now))
    setConsumeDefault(toLocalDateTimeInput(fourHoursLater))
    setTzOffset(String(now.getTimezoneOffset()))
  }, [])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitting(true)
    setErrorMsg(null)

    const formData = new FormData(e.currentTarget)
    const res = await createDonation(formData)

    if (res?.error) {
      setErrorMsg(res.error)
      toast.error(res.error)
      setSubmitting(false)
      return
    }

    toast.success('Donation published and matched with nearby verified NGOs!')
    router.push(res?.redirectTo || '/provider/donations')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="bg-card shadow-sm border border-border rounded-lg p-6 space-y-8">
      <input type="hidden" name="tzOffsetMinutes" value={tzOffset} />

      {errorMsg && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Basic Details */}
      <div>
        <h3 className="text-lg font-medium leading-6 text-foreground border-b border-border pb-2">Food Details</h3>
        <div className="mt-4 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="foodName" className="block text-sm font-medium text-foreground">Food Name/Title</label>
            <input type="text" name="foodName" id="foodName" required className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background" placeholder="e.g. New Year Special Dinner (Veg Pulao & Paneer)" />
          </div>

          <div>
            <label htmlFor="categoryId" className="block text-sm font-medium text-foreground">Category</label>
            <select id="categoryId" name="categoryId" required className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background">
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="foodType" className="block text-sm font-medium text-foreground">Food Type</label>
            <select id="foodType" name="foodType" required className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background">
              <option value="VEG">Vegetarian</option>
              <option value="NON_VEG">Non-Vegetarian</option>
              <option value="VEGAN">Vegan</option>
              <option value="MIXED">Mixed</option>
            </select>
          </div>

          <div>
            <label htmlFor="quantity" className="block text-sm font-medium text-foreground">Quantity</label>
            <div className="mt-1 flex rounded-md shadow-sm">
              <input type="number" name="quantity" id="quantity" step="0.1" min="0.1" required className="block w-full rounded-none rounded-l-md border-input focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background" placeholder="e.g. 25" />
              <input type="text" name="quantityUnit" defaultValue="kg" required placeholder="Unit (e.g. kg)" className="inline-flex items-center rounded-r-md border border-l-0 border-input bg-muted px-3 text-muted-foreground sm:text-sm w-32" />
            </div>
          </div>

          <div>
            <label htmlFor="mealsEstimate" className="block text-sm font-medium text-foreground">Meals Estimate</label>
            <input type="number" name="mealsEstimate" id="mealsEstimate" min="1" required className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background" placeholder="e.g. 100" />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-sm font-medium text-foreground">Description / Notes</label>
            <textarea id="description" name="description" rows={3} className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background"></textarea>
          </div>
        </div>
      </div>

      {/* Timings */}
      <div>
        <h3 className="text-lg font-medium leading-6 text-foreground border-b border-border pb-2">Timings &amp; Location</h3>
        <div className="mt-4 grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-2">
          <div>
            <label htmlFor="preparedAt" className="block text-sm font-medium text-foreground">Prepared At</label>
            <input
              type="datetime-local"
              name="preparedAt"
              id="preparedAt"
              defaultValue={preparedDefault}
              required
              className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background"
            />
          </div>
          <div>
            <label htmlFor="consumeBefore" className="block text-sm font-medium text-foreground">Consume Before (Expiry)</label>
            <input
              type="datetime-local"
              name="consumeBefore"
              id="consumeBefore"
              defaultValue={consumeDefault}
              required
              className="mt-1 block w-full rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-sm border p-2 bg-background"
            />
          </div>
          <div className="sm:col-span-2">
            <LocationPicker />
            <p className="mt-1 text-xs text-muted-foreground">
              <Info className="inline h-3 w-3 mr-1" />
              This will be shared with the matched NGO for navigation.
            </p>
          </div>
        </div>
      </div>

      {/* Safety & Allergens */}
      <div className="urgency-medium p-6 rounded-lg">
        <h3 className="text-lg font-medium leading-6 flex items-center mb-4">
          <ShieldAlert className="h-5 w-5 mr-2" />
          Mandatory Safety Checklist
        </h3>

        <div className="space-y-4">
          <div className="flex items-start">
            <div className="flex h-5 items-center">
              <input id="properStorage" name="properStorage" type="checkbox" required className="h-4 w-4 rounded border-input text-primary focus:ring-primary" />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="properStorage" className="font-medium text-foreground">Proper Storage Maintained</label>
              <p className="text-muted-foreground">Food has been kept in hygienic conditions since preparation.</p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="flex h-5 items-center">
              <input id="safePackaging" name="safePackaging" type="checkbox" required className="h-4 w-4 rounded border-input text-primary focus:ring-primary" />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="safePackaging" className="font-medium text-foreground">Safe Packaging Used</label>
              <p className="text-muted-foreground">Food is packed in food-grade, leak-proof containers.</p>
            </div>
          </div>
          <div className="flex items-start">
            <div className="flex h-5 items-center">
              <input id="tempControlled" name="tempControlled" type="checkbox" required className="h-4 w-4 rounded border-input text-primary focus:ring-primary" />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="tempControlled" className="font-medium text-foreground">Temperature Requirements Met</label>
              <p className="text-muted-foreground">Perishable food has been kept at safe temperatures.</p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-accent/20">
          <label className="block text-sm font-medium mb-2">Declare Allergens (if any)</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {['Milk', 'Peanuts', 'Gluten', 'Soy', 'Eggs', 'Nuts', 'Shellfish'].map((allergen) => (
              <div key={allergen} className="flex items-center">
                <input id={`allergen-${allergen}`} name="allergens" value={allergen} type="checkbox" className="h-4 w-4 rounded border-input text-accent focus:ring-accent" />
                <label htmlFor={`allergen-${allergen}`} className="ml-2 text-sm text-foreground">{allergen}</label>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recurring Option */}
      <div className="bg-muted/40 p-5 rounded-lg border border-border">
        <div className="flex items-start">
          <div className="flex h-5 items-center">
            <input id="isRecurring" name="isRecurring" type="checkbox" className="h-4 w-4 rounded border-input text-primary focus:ring-primary" />
          </div>
          <div className="ml-3 text-sm flex-1">
            <label htmlFor="isRecurring" className="font-semibold text-foreground">Make this a Recurring Donation</label>
            <p className="text-muted-foreground text-xs mt-0.5">Automatically recreate this listing on a regular schedule.</p>
            <div className="mt-3">
              <label htmlFor="recurringSchedule" className="block text-xs font-medium text-foreground mb-1">Schedule Frequency</label>
              <select id="recurringSchedule" name="recurringSchedule" className="block w-full sm:w-64 rounded-md border-input shadow-sm focus:border-primary focus:ring-primary sm:text-xs border p-2 bg-background">
                <option value="0 20 * * *">Daily at 8:00 PM</option>
                <option value="0 14 * * *">Daily at 2:00 PM</option>
                <option value="0 20 * * 5">Weekly (Fridays at 8:00 PM)</option>
                <option value="0 20 * * 0">Weekly (Sundays at 8:00 PM)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Publishing & Matching...' : 'Publish Donation'}
        </button>
      </div>
    </form>
  )
}

