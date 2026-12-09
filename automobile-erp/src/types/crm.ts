export type CustomerStatus = 'Active' | 'VIP' | 'Inactive'

export type CustomerGender = 'Male' | 'Female' | 'Other'

export interface CustomerFormValues {
  name: string
  status: CustomerStatus
  mobile: string
  alternateMobile: string
  email: string
  gstin?: string
  gender: CustomerGender | ''
  address: string
  city: string
  country: string
  pincode: string
  billingAddress: string
  billingCity: string
  billingCountry: string
  billingPincode: string
}

export interface CustomerRecord extends Omit<CustomerFormValues, 'gender'> {
  id: string
  gender: CustomerGender
  vehiclesCount: number
  lastVisit: string
}
